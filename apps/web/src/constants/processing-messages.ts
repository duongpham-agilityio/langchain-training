import { TOOL_NAMES } from '@training/contracts';

// Status texts the chat processing indicator shows while the agent server works
// (the "Pondering…" style of other AI agents). Each text must be true for the
// phase it belongs to: the indicator picks the phase from what the agent is
// doing right now, then rotates randomly inside that phase. Wording is product
// copy: edit freely, keep each one short.
export const enum ProcessingPhase {
  // The user just sent a message, nothing came back yet.
  Thinking = 'thinking',
  // The model is streaming text or between steps.
  Writing = 'writing',
  // A tool call is running.
  LoadingSkill = 'loading-skill',
  Preview = 'preview',
  Changelog = 'changelog',
  Publishing = 'publishing',
  Memory = 'memory',
  Time = 'time',
}

export const PROCESSING_MESSAGES: Record<ProcessingPhase, readonly string[]> = {
  [ProcessingPhase.Thinking]: [
    'Thinking',
    'Pondering',
    'Reading your message',
    'Working it out',
  ],
  [ProcessingPhase.Writing]: [
    'Writing',
    'Polishing the wording',
    'Putting it together',
  ],
  [ProcessingPhase.LoadingSkill]: [
    'Checking the formatting rules',
    'Reading the release guidelines',
    'Getting the format right',
  ],
  [ProcessingPhase.Preview]: [
    'Building the preview',
    'Rendering your release notes',
    'Laying out the draft',
  ],
  [ProcessingPhase.Changelog]: [
    'Looking through the changelog',
    'Searching past releases',
    'Gathering release history',
  ],
  [ProcessingPhase.Publishing]: [
    'Preparing to publish',
    'Getting the release ready to send',
  ],
  [ProcessingPhase.Memory]: [
    'Checking your preferences',
    'Updating your preferences',
  ],
  [ProcessingPhase.Time]: ['Checking the date and time'],
};

// Tool name -> phase. Names that are not listed fall back to Writing. The
// first three are server-only tools that contracts does not export.
export const TOOL_PHASES: Record<string, ProcessingPhase> = {
  load_skill: ProcessingPhase.LoadingSkill,
  saveUserPreferences: ProcessingPhase.Memory,
  getUserPreferences: ProcessingPhase.Memory,
  clearUserPreferences: ProcessingPhase.Memory,
  [TOOL_NAMES.getCurrentDateTime]: ProcessingPhase.Time,
  [TOOL_NAMES.renderReleaseNotesPreview]: ProcessingPhase.Preview,
  [TOOL_NAMES.editReleaseItem]: ProcessingPhase.Preview,
  [TOOL_NAMES.getChangelog]: ProcessingPhase.Changelog,
  [TOOL_NAMES.showChangelogAnswer]: ProcessingPhase.Changelog,
  [TOOL_NAMES.publishChangelogPage]: ProcessingPhase.Publishing,
  [TOOL_NAMES.publishReleaseNotesToSlack]: ProcessingPhase.Publishing,
  [TOOL_NAMES.executeSlackPublish]: ProcessingPhase.Publishing,
  [TOOL_NAMES.sendReleaseEmail]: ProcessingPhase.Publishing,
  [TOOL_NAMES.scheduleReleaseSend]: ProcessingPhase.Publishing,
  [TOOL_NAMES.executeScheduleSend]: ProcessingPhase.Publishing,
};

// How long each message stays before the next random one of the phase replaces it.
export const PROCESSING_MESSAGE_INTERVAL_MS = 2600;
