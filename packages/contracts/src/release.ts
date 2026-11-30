import { z } from "zod";
import { CHANGE_TYPES, RELEASE_DATE_PATTERN } from "./constants";

export const ChangeTypeSchema = z.enum(CHANGE_TYPES);

export type ChangeType = z.infer<typeof ChangeTypeSchema>;

export const ChangeSchema = z.object({
  id: z.string().min(1),
  type: ChangeTypeSchema,
  breaking: z.boolean(),
  description: z
    .string()
    .trim()
    .min(1)
    .regex(/^[^\n\r]+$/, "description must be one line"),
  refs: z.array(z.string().min(1)).optional(),
});

export type Change = z.infer<typeof ChangeSchema>;

export const ReleaseSchema = z.object({
  date: z.string().regex(RELEASE_DATE_PATTERN),
  openingLine: z.string().trim().min(1),
  changes: z.array(ChangeSchema),
});

export type Release = z.infer<typeof ReleaseSchema>;

/** One commit or PR the release was built from, as stored with a history record. */
export const ReleaseEntrySchema = z.object({
  source: z.enum(["commit", "pr"]),
  id: z.string().min(1),
  author: z.string().min(1),
  timestamp: z.string().min(1),
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  type: z.string().min(1),
  breaking: z.boolean(),
});

export type ReleaseEntry = z.infer<typeof ReleaseEntrySchema>;

/**
 * The draft shown in the Live Preview, sent by the web as an AG-UI context entry and read by the
 * server to build an edit request: the release object, the format, its rendered text and the hash.
 */
export const DraftContextSchema = z.object({
  release: ReleaseSchema,
  format: z.string().min(1),
  text: z.string().min(1),
  hash: z.string(),
});

export type DraftContext = z.infer<typeof DraftContextSchema>;

/**
 * Input of the chat tool that rewrites one item of a draft (F-19). The release and the hash are the
 * ones the edit was requested against; the browser refuses the edit when they are not the draft on screen.
 * The tool is a frontend tool, so the model sees these `describe` texts from the client's definition. No
 * `.nullable()` / `.nullish()`: the stock `@ag-ui/langchain` bridge cannot convert them.
 */
export const EditReleaseItemToolInputSchema = z.object({
  itemId: z
    .string()
    .min(1)
    .describe("The item id from the edit request: `openingLine` or the id of one change."),
  description: z
    .string()
    .trim()
    .min(1)
    .regex(/^[^\n\r]+$/, "description must be one line")
    .describe("The new text of that item, one sentence on one line. Never touch any other item."),
  release: ReleaseSchema.describe("The release object from the edit request, copied unchanged."),
  hash: z.string().min(1).describe("The draft hash from the edit request, copied unchanged."),
});

export type EditReleaseItemToolInput = z.infer<typeof EditReleaseItemToolInputSchema>;

/** Property id of the opening line as an item id; changes use their own `change.id`. */
export const OPENING_LINE_ITEM_ID = "openingLine";
