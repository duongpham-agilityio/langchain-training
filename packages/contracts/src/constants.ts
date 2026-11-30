/** Change types of a release, in `release-reporting` order. Breaking is a flag, not a type. */
export const CHANGE_TYPES = [
  "feature",
  "fix",
  "performance",
  "docs",
  "internal",
  "other",
] as const;

/** The one list of release formats, shared by the render tool and the UI. */
export const RELEASE_FORMATS = [
  "markdown",
  "slack",
  "app-store",
  "google-play",
  "json",
  "html-email",
] as const;

export type ReleaseFormat = (typeof RELEASE_FORMATS)[number];

/** Display name per format id. */
export const RELEASE_FORMAT_LABELS: Record<ReleaseFormat, string> = {
  markdown: "GitHub Markdown",
  slack: "Slack",
  "app-store": "App Store",
  "google-play": "Google Play",
  json: "JSON",
  "html-email": "HTML email",
};

export const RELEASE_STATUSES = ["draft", "published", "archived"] as const;

/** Release date as yyyymmdd. */
export const RELEASE_DATE_PATTERN = /^\d{8}$/;

// Slack truncates message text past roughly 40 000 characters; stay below it to leave room for the label line.
export const SLACK_MAX_CONTENT_LENGTH = 35_000;

export const TOOL_NAMES = {
  renderReleaseNotesPreview: "renderReleaseNotesPreview",
  publishReleaseNotesToSlack: "publishReleaseNotesToSlack",
  sendReleaseEmail: "sendReleaseEmail",
  scheduleReleaseSend: "scheduleReleaseSend",
  executeSlackPublish: "executeSlackPublish",
  executeScheduleSend: "executeScheduleSend",
  getCurrentDateTime: "getCurrentDateTime",
  editReleaseItem: "editReleaseItem",
  getChangelog: "getChangelog",
  showChangelogAnswer: "showChangelogAnswer",
  publishChangelogPage: "publishChangelogPage",
} as const;

export const RELEASE_COPILOT_AGENT_ID = "releaseCopilotAgent";

/** Request header carrying the browser IANA time zone. */
export const TIME_ZONE_HEADER = "X-Time-Zone";

/** Request header carrying the project a chat run belongs to (the server verifies the owner). */
export const PROJECT_ID_HEADER = "X-Project-Id";

// Route paths both apps agree on.
export const RUNTIME_BASE_PATH = "/api/copilotkit";
export const SLACK_PUBLISH_PATH = "/slack/publish";
export const THREADS_PATH = "/api/memory/threads";
export const RELEASE_HISTORY_PATH = "/release-history";
export const SCHEDULED_SENDS_PATH = "/release-history/scheduled-sends";
export const CHANGELOG_PATH = "/api/changelog";

/** Max release-notes length per store, in characters. */
export const STORE_LIMITS = {
  appStore: 4000,
  googlePlay: 500,
} as const;

/** Character limit per format. Formats without an entry (Markdown, JSON, HTML email) have no limit. */
export const RELEASE_FORMAT_LIMITS: Partial<Record<ReleaseFormat, number>> = {
  slack: SLACK_MAX_CONTENT_LENGTH,
  "app-store": STORE_LIMITS.appStore,
  "google-play": STORE_LIMITS.googlePlay,
};

/**
 * Names users say that differ from the canonical format. Keys are already normalized
 * (lower-case, separators as "-"), so "App Store" and "app_store" match without an entry.
 */
export const RELEASE_FORMAT_ALIASES: Readonly<Record<string, ReleaseFormat>> = {
  github: "markdown",
  gh: "markdown",
  html: "html-email",
  email: "html-email",
  appstore: "app-store",
  googleplay: "google-play",
  play: "google-play",
};

/** Section headings for each change type in rendered output. */
export const RELEASE_CHANGE_TYPE_LABELS: Record<(typeof CHANGE_TYPES)[number], string> = {
  feature: "Features",
  fix: "Fixes",
  performance: "Performance",
  docs: "Documentation",
  internal: "Internal",
  other: "Other",
};

export const RELEASE_BREAKING_LABEL = "Breaking";

/** Locale whose date format is `yyyy-mm-dd`, so a release date is that text without the dashes. */
export const RELEASE_NOTES_DATE_LOCALE = "en-CA";

/** Tool answer when a run carries no project (should not happen: the run is refused first). */
export const PROJECT_REQUIRED_MESSAGE = "No project is selected, so nothing was saved or sent.";
