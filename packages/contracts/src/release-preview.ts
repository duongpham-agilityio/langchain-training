import { z } from "zod";
import {
  PROJECT_REQUIRED_MESSAGE,
  RELEASE_DATE_PATTERN,
  RELEASE_FORMAT_ALIASES,
  RELEASE_FORMATS,
  type ReleaseFormat,
} from "./constants";
import { formatReleaseDate } from "./format-release-date";
import { hashRelease } from "./hash-release";
import { joinLines } from "./join-lines";
import { ChangeSchema, ReleaseSchema, type Release } from "./release";
import { renderRelease } from "./render-release";
import { renderReleaseEmail } from "./render-release-email";

/**
 * What the model sees of the preview tool. The tool runs in the browser (`useFrontendTool`), so this text and the
 * input schema below travel from the client's tool definition to the model, not from a server tool.
 */
export const RELEASE_NOTES_PREVIEW_DESCRIPTION =
  "Render the release notes in one supported format (markdown, slack, app-store, google-play, json, html-email). Call it once, only after the counts were given and a format was named, with the opening line and the typed changes. Code fills in the date (today when omitted) and writes the text; never write per-destination text yourself. Returns JSON: on success { ok: true, release, format, text, hash, subject? }; for an unsupported format { ok: false, error, supportedFormats }; for an over-limit result { ok: false, error, release, hash } with no text.";

/**
 * Input of the preview tool. No `.nullable()` / `.nullish()` on purpose: the stock `@ag-ui/langchain` bridge
 * rebuilds the JSON schema with its own converter, which throws on anything but object, string, number,
 * boolean and array.
 */
export const ReleaseNotesPreviewInputSchema = z.object({
  format: z
    .string()
    .min(1)
    .describe(
      joinLines(
        "The output format the user asked for, copied from their words",
        '(e.g. "slack", "markdown", "app-store", "google-play", "json", "html-email").',
        "Never guess it and never default to a common one: when the user named",
        "none, do not call this tool, ask which format they want. An unsupported",
        "name is refused by the tool with the supported list. Common names",
        '("GitHub", "App Store", "google play", "email") are mapped by the tool,',
        "so pass the user's words as they said them.",
      ),
    ),
  openingLine: z
    .string()
    .trim()
    .min(1)
    .describe("One opening line summarising the release, in plain language."),
  changes: z
    .array(ChangeSchema)
    .describe(
      joinLines(
        "Every classified change of the release, typed, one sentence each.",
        "When re-rendering the same release in another format, copy the",
        "`changes` of the `release` from the previous tool result unchanged.",
      ),
    ),
  date: z
    .string()
    .regex(RELEASE_DATE_PATTERN)
    .optional()
    .describe(
      joinLines(
        "Release date as yyyymmdd (e.g. 20260901). Set it ONLY when the user",
        "named a date, or when re-rendering: copy `release.date` from the",
        "previous result. Omit it otherwise: the app fills in today's date.",
      ),
    ),
});

export type ReleaseNotesPreviewInput = z.infer<typeof ReleaseNotesPreviewInputSchema>;

/** The JSON object the preview tool returns; the web parses it with `parseReleasePreviewResult`. */
export type ReleasePreviewResult =
  | { ok: true; release: Release; format: ReleaseFormat; text: string; hash: string; subject?: string }
  | { ok: false; error: string; supportedFormats: readonly ReleaseFormat[] }
  | { ok: false; error: string; release: Release; hash: string }
  | { ok: false; error: string };

export const isReleaseFormat = (format: string): format is ReleaseFormat =>
  (RELEASE_FORMATS as readonly string[]).includes(format);

/** "App Store" and "google_play" become "app-store" and "google-play"; known aliases map to a format. */
export const normalizeReleaseFormat = (format: string): string => {
  const normalized = format.trim().toLowerCase().replace(/[\s_]+/g, "-");
  return RELEASE_FORMAT_ALIASES[normalized] ?? normalized;
};

/**
 * Builds the whole result of the preview tool: code fills in the date and renders only the one format asked for;
 * the hash lets a re-render prove it used the same release object. Pure apart from Web Crypto, so the browser
 * handler and a test can run it. `projectId` is the project the run belongs to; without one nothing is built.
 */
export const buildReleasePreviewResult = async (
  input: ReleaseNotesPreviewInput,
  { now, timeZone, projectId }: { now: Date; timeZone: string; projectId?: string },
): Promise<ReleasePreviewResult> => {
  // The model copies the format from the user's words ("GitHub", "App Store"), so normalize first.
  const format = normalizeReleaseFormat(input.format);
  if (!isReleaseFormat(format)) {
    return { ok: false, error: `Unsupported format "${input.format}".`, supportedFormats: RELEASE_FORMATS };
  }
  if (!projectId) return { ok: false, error: PROJECT_REQUIRED_MESSAGE };

  const parsed = ReleaseSchema.safeParse({
    date: input.date ?? formatReleaseDate(now, timeZone),
    openingLine: input.openingLine,
    changes: input.changes,
  });
  if (!parsed.success) return { ok: false, error: `Invalid release: ${parsed.error.message}` };
  return buildReleaseResultForFormat(parsed.data, format);
};

/**
 * Hashes and renders one format of an already valid release, in the result shape of the preview tool. Shared by
 * the preview handler and by an accepted edit, so the web gets the same JSON from both.
 */
export const buildReleaseResultForFormat = async (
  release: Release,
  format: ReleaseFormat,
): Promise<ReleasePreviewResult> => {
  const hash = await hashRelease(release);

  const rendered = renderRelease(release, format);
  // Over-limit: the error and the object, never a partial text.
  if (!rendered.ok) return { ok: false, error: rendered.error, release, hash };

  return {
    ok: true,
    release,
    format,
    text: rendered.text,
    hash,
    ...(format === "html-email" ? { subject: renderReleaseEmail(release).subject } : {}),
  };
};
