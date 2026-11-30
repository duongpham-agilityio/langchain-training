import { z } from "zod";
import { ReleaseSchema } from "./release";

/** RFC 5321 caps an address at 254 characters. */
export const EMAIL_ADDRESS_MAX_LENGTH = 254;

/**
 * One recipient address, trimmed. The card checks it on the client and the server checks it again
 * before sending, with this same schema.
 */
export const EmailAddressSchema = z
  .string()
  .trim()
  .max(EMAIL_ADDRESS_MAX_LENGTH)
  .pipe(z.email());

export const isValidEmailAddress = (value: unknown): value is string =>
  EmailAddressSchema.safeParse(value).success;

/**
 * Input of the chat tool: the release object of the draft only. The recipient is never a tool argument: the
 * user types it on the approval card and the browser sends it in the body of the approval route only, so the
 * model never sees it and it stays out of the thread. The tool is a frontend tool, so the model sees these
 * `describe` texts from the client's definition. No `.nullable()` / `.nullish()`: the stock bridge cannot convert them.
 */
export const EmailSendToolInputSchema = z.object({
  release: ReleaseSchema.describe(
    "The release object of the rendered draft (the `release` of the tool result), copied unchanged. The server renders the HTML email from it; never pass text or an email address.",
  ),
});

export type EmailSendToolInput = z.infer<typeof EmailSendToolInputSchema>;

/**
 * Body of the email approval route. `recipient` is a plain string here on purpose: the route validates it with
 * `isValidEmailAddress` and answers with a fixed message, so a bad address is never echoed in an error.
 */
export const EmailSendRequestSchema = z.object({
  release: ReleaseSchema,
  recipient: z.string(),
});

export type EmailSendRequest = z.infer<typeof EmailSendRequestSchema>;

/** Description of the `sendReleaseEmail` frontend tool; the model sees it from the client's definition. */
export const SEND_RELEASE_EMAIL_DESCRIPTION =
  "Email the release notes (HTML email) to a recipient. The user is asked to approve every call and types the recipient address on the approval card; you never receive or pass an address. If they reject, nothing is sent. It runs in the user's app, so it must be the only tool call of its message.";

/** Messages never contain the recipient address. */
export const EMAIL_APPROVAL_MESSAGES = {
  SENT: "Email sent.",
  REJECTED: "The user rejected sending the email. Nothing was sent.",
} as const;
