import { TOOL_NAMES } from '@training/contracts';

// Status texts of the chat processing indicator. Each one says what the agent
// is doing at that moment: the indicator picks it from the newest message of the
// thread (see components/chat/ProcessingIndicator.tsx). Wording is product copy.

// The user's message went out and nothing came back yet.
export const THINKING_MESSAGE = 'Thinking';

// The model is writing text, or the tool that ran has no entry in TOOL_MESSAGES.
export const WRITING_MESSAGE = 'Writing the reply';

// Tool name -> what that tool is doing. The memory tools and `load_skill` are
// server-only tools that contracts does not export, so their names are literals.
export const TOOL_MESSAGES: Record<string, string> = {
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

export const LOAD_SKILL_TOOL_NAME = 'load_skill';

// Used for `load_skill` when its arguments do not name exactly one known skill.
export const LOAD_SKILL_MESSAGE = 'Loading the release rules';

// Skill name (apps/ai/src/skills) -> what loading it means.
export const SKILL_MESSAGES: Record<string, string> = {
  'commit-pr-parsing': 'Loading the commit and PR parsing rules',
  'classification-rules': 'Loading the change classification rules',
  'platform-formatting': 'Loading the platform formatting rules',
  'release-reporting': 'Loading the release report rules',
  'changelog-page': 'Loading the changelog page design rules',
};
