/** Fixed text: what the model reads back from the two send tools and the approval gate. */
export const RELEASE_SEND_MESSAGES = {
  NOT_SIGNED_IN: "The user is not signed in, so nothing was sent or scheduled.",
  SLACK_PUBLISHED: "Published to Slack.",
  APPROVAL_REQUIRED:
    "Not sent: there is no matching approval from the user. Ask for approval first (call the approval tool with the same release), then call this tool.",
} as const;

export const EXECUTE_SLACK_PUBLISH_DESCRIPTION =
  "Post release notes to Slack AFTER the user approved on the approval card (publishReleaseNotesToSlack). Pass the same release, copied unchanged. Refused without a matching approval. Call it as the only tool call of its message.";

export const EXECUTE_SCHEDULE_SEND_DESCRIPTION =
  "Schedule the Slack send of release notes AFTER the user approved on the approval card (scheduleReleaseSend). Pass the same release and localDateTime, copied unchanged. Refused without a matching approval. Call it as the only tool call of its message.";
