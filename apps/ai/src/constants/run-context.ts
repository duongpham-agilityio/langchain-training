/**
 * Headers the run-context middleware writes onto the runtime request after it verified the user and the project.
 * The CopilotKit runtime forwards them to the agent, where `chainFn` reads them. Lowercase: they are read back
 * from a plain `Record<string, string>` of lowercased names.
 */
export const RUN_USER_ID_HEADER = "x-user-id";
export const RUN_PROJECT_ID_HEADER = "x-project-id";
export const RUN_TIME_ZONE_HEADER = "x-time-zone";
