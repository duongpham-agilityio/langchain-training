import { z } from "zod";
import { ReleaseSchema } from "./release";

/** Local date-time without offset or zone, minutes precision: `2026-11-16T09:00`. */
export const LOCAL_DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/**
 * Input of the chat tool that schedules a Slack send, and body of its approval route: the draft's release
 * object and a local date-time. The server converts it with the browser time zone; the model never does zone
 * math. The tool is a frontend tool, so the model sees these `describe` texts from the client's definition. No
 * `.nullable()` / `.nullish()`: the stock `@ag-ui/langchain` bridge cannot convert them.
 */
export const ScheduleSendToolInputSchema = z.object({
  release: ReleaseSchema.describe(
    "The release object of the rendered draft (the `release` of the tool result), copied unchanged. The server renders the Slack text from it; never pass text.",
  ),
  localDateTime: z
    .string()
    .regex(LOCAL_DATE_TIME_PATTERN)
    .describe(
      "When to send, as the user's LOCAL date-time without offset or zone, like 2026-11-16T09:00 (24-hour). Resolve 'today', 'tomorrow' and weekdays from getCurrentDateTime. Never convert time zones yourself.",
    ),
});

export type ScheduleSendToolInput = z.infer<typeof ScheduleSendToolInputSchema>;

/** Description of the `scheduleReleaseSend` frontend tool; the model sees it from the client's definition. */
export const SCHEDULE_RELEASE_SEND_DESCRIPTION =
  "Schedule a Slack send of release notes for a later local date-time. Give the time as the user's local date-time without offset or zone (for example 2026-11-16T09:00); the server converts it with the user's time zone. The user is asked to approve every call; if they reject, nothing is stored. It runs in the user's app, so it must be the only tool call of its message.";

export const SCHEDULE_APPROVAL_MESSAGES = {
  APPROVED:
    "The user approved. Nothing is scheduled yet: now call executeScheduleSend once, as the only tool call of the message, with the same release and localDateTime.",
  REJECTED: "The user rejected scheduling. Nothing was scheduled.",
} as const;
