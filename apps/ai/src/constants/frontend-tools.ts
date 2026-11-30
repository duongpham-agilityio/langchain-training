/**
 * Key under `configurable` that carries the tools the browser registered (CopilotKit frontend tools) from `chainFn`
 * to the frontend-tools middleware. The value is `{ tools }`, an object on purpose: LangGraph copies string, number
 * and boolean `configurable` values into checkpoint metadata (and traces), an object is not copied.
 */
export const FRONTEND_TOOLS_CONFIG_KEY = "frontendTools";

/** Answer to a frontend tool call that shares its message with a server tool call (the browser never saw it). */
export const FRONTEND_TOOL_MIXED_CALL_MESSAGE =
  "This tool runs in the user's app and must be the only tool call of its message. Nothing ran. Call it again on its own.";

/** Content of the synthetic answer to a tool call the client never answered (tab closed), so the thread can go on. */
export const DANGLING_TOOL_CALL_MESSAGE = "The tool did not run.";
