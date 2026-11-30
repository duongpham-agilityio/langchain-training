import { z } from "zod";
import { ChangeSchema, ReleaseSchema } from "./release";

/** One saved release in the changelog: project, date, title, changes and whether it was sent. */
export const ChangelogEntrySchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  projectName: z.string(),
  date: ReleaseSchema.shape.date,
  openingLine: ReleaseSchema.shape.openingLine,
  changes: z.array(ChangeSchema),
  sent: z.boolean(),
});

export type ChangelogEntry = z.infer<typeof ChangelogEntrySchema>;

export const ChangelogResponseSchema = z.object({
  releases: z.array(ChangelogEntrySchema),
  nextCursor: z.string().nullable(),
});

export type ChangelogResponse = z.infer<typeof ChangelogResponseSchema>;

/** Longest Markdown answer the Live Preview takes; the tool refuses more. */
export const CHANGELOG_ANSWER_MAX_LENGTH = 20_000;

/** What `showChangelogAnswer` returns on success: a Markdown answer, not a release draft. */
export const ChangelogAnswerResultSchema = z.object({
  ok: z.literal(true),
  title: z.string().min(1),
  markdown: z.string().min(1),
});

export type ChangelogAnswerResult = z.infer<typeof ChangelogAnswerResultSchema>;

/** Description of the `showChangelogAnswer` frontend tool; the model sees it from the client's definition. */
export const SHOW_CHANGELOG_ANSWER_DESCRIPTION =
  "Show an answer about the user's changelog in the Live Preview panel as Markdown. Call it once, after `getChangelog`, with a short title and the Markdown answer built only from the releases that call returned. It reads and saves nothing.";

/** No `.nullable()` / `.nullish()`: the stock `@ag-ui/langchain` bridge cannot convert them. */
export const ShowChangelogAnswerInputSchema = z.object({
  title: z.string().min(1).max(120).describe("Short title, e.g. 'Fixes released in September 2026'."),
  markdown: z
    .string()
    .min(1)
    .max(CHANGELOG_ANSWER_MAX_LENGTH)
    .describe(
      "The answer as Markdown, built only from the releases `getChangelog` returned. When it returned none, say that nothing was found for the range.",
    ),
});

export type ShowChangelogAnswerInput = z.infer<typeof ShowChangelogAnswerInputSchema>;

export const CHANGELOG_ANSWER_MESSAGES = {
  TOO_LONG: "The answer is too long to show. Ask for a shorter range or fewer details.",
  INVALID: "The answer needs a title and some Markdown text.",
} as const;

/** The JSON object the `showChangelogAnswer` handler returns; the web parses it with `parseChangelogAnswerResult`. */
export const buildChangelogAnswerResult = ({
  title,
  markdown,
}: ShowChangelogAnswerInput): ChangelogAnswerResult | { ok: false; error: string } => {
  if (markdown.length > CHANGELOG_ANSWER_MAX_LENGTH) return { ok: false, error: CHANGELOG_ANSWER_MESSAGES.TOO_LONG };
  const result = ChangelogAnswerResultSchema.safeParse({ ok: true, title: title.trim(), markdown });
  return result.success ? result.data : { ok: false, error: CHANGELOG_ANSWER_MESSAGES.INVALID };
};
