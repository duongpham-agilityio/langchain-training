export { TOOL_NAMES } from "@training/contracts";

export const GET_CHANGELOG_DESCRIPTION =
  "Read-only. List the user's saved releases (date, changes, sent flag) for a time range. Give exactly one of: `period` (relative to today in the user's time zone, or `all_time` for every saved release, any date), `month` (YYYY-MM) or `from`/`to` (YYYY-MM-DD, inclusive). Use it to answer questions such as what shipped in September, or for all releases. It never changes anything and has no filter by change type.";

export const CHANGELOG_PERIODS = [
  "today",
  "this_week",
  "last_week",
  "this_month",
  "last_month",
  "this_year",
  "all_time",
] as const;

/** Releases returned per call; `truncated: true` tells the model there are more in the range. */
export const CHANGELOG_TOOL_LIMIT = 100;

export const CHANGELOG_TOOL_MESSAGES = {
  NO_USER: "No signed-in user, so the changelog cannot be read.",
  INVALID_RANGE: "Invalid time range.",
} as const;
