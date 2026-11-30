// Short status verbs the chat processing indicator rotates through while the
// agent server works (the "Pondering…" style of other AI agents). Wording is
// product copy: add or edit freely, keep each one a single word or two.
export const PROCESSING_MESSAGES = [
  'Thinking',
  'Pondering',
  'Reading your changes',
  'Sorting commits',
  'Grouping changes',
  'Drafting',
  'Polishing the wording',
  'Connecting the dots',
  'Brewing release notes',
  'Almost there',
] as const;

// How long each message stays before the next random one replaces it.
export const PROCESSING_MESSAGE_INTERVAL_MS = 2600;
