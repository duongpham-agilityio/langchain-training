import { TOOL_NAMES } from '@training/contracts';

// Status texts of the chat processing indicator. Each one says what the agent
// is doing at that moment: the hook `use-processing-status.ts` picks it from the
// agent's stream events. Wording is product copy.

// The run started and nothing came back yet.
export const THINKING_MESSAGE = 'Thinking';

// The model started writing its reply.
export const WRITING_MESSAGE = 'Writing the reply';

// Tool name -> what that tool is doing. A tool missing here shows "Calling <name>".
// `load_skill` and the memory tools are server-only tools that contracts does not
// export, so their names are literals.
export const TOOL_MESSAGES: Record<string, string> = {
  load_skill: 'Loading the release rules',
  [TOOL_NAMES.getCurrentDateTime]: 'Checking the current date and time',
  [TOOL_NAMES.renderReleaseNotesPreview]: 'Building the release preview',
  [TOOL_NAMES.editReleaseItem]: 'Applying your edit to the release',
  [TOOL_NAMES.getChangelog]: 'Looking up your saved releases',
  [TOOL_NAMES.showChangelogAnswer]: 'Preparing the changelog answer',
  [TOOL_NAMES.publishChangelogPage]: 'Publishing the changelog page',
  [TOOL_NAMES.publishReleaseNotesToSlack]: 'Asking to publish to Slack',
  [TOOL_NAMES.executeSlackPublish]: 'Publishing to Slack',
  [TOOL_NAMES.scheduleReleaseSend]: 'Asking to schedule the send',
  [TOOL_NAMES.executeScheduleSend]: 'Scheduling the send',
  [TOOL_NAMES.sendReleaseEmail]: 'Asking to send the email',
  saveUserPreferences: 'Saving your preferences',
  getUserPreferences: 'Reading your preferences',
  clearUserPreferences: 'Clearing your preferences',
};
