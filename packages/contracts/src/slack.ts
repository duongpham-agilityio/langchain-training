import { z } from "zod";
import { ReleaseSchema } from "./release";

/** `POST /slack/publish`: the server loads the stored release and renders its Slack text itself. */
export const SlackPublishRequestSchema = z.object({
  releaseId: z.string().min(1),
});

export type SlackPublishRequest = z.infer<typeof SlackPublishRequestSchema>;

/**
 * Input of the chat tool and body of its approval route: the release object of the draft. The server saves it
 * first when it is not saved yet. The tool is a frontend tool, so the model sees these `describe` texts from the
 * client's definition. No `.nullable()` / `.nullish()`: the stock `@ag-ui/langchain` bridge cannot convert them.
 */
export const SlackPublishToolInputSchema = z.object({
  release: ReleaseSchema.describe(
    "The release object of the rendered Slack draft (the `release` of the tool result), copied unchanged. The server renders the Slack text from it; never pass text.",
  ),
});

export type SlackPublishToolInput = z.infer<typeof SlackPublishToolInputSchema>;

/** Description of the `publishReleaseNotesToSlack` frontend tool; the model sees it from the client's definition. */
export const PUBLISH_RELEASE_NOTES_TO_SLACK_DESCRIPTION =
  "Post release notes to Slack. The user is asked to approve every call before it runs; if they reject, nothing is posted. It runs in the user's app, so it must be the only tool call of its message.";

export const SLACK_APPROVAL_MESSAGES = {
  APPROVED:
    "The user approved. Nothing is sent yet: now call executeSlackPublish once, as the only tool call of the message, with the same release.",
  REJECTED: "The user rejected publishing to Slack. Nothing was sent.",
} as const;
