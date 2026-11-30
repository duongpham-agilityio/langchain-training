import { z } from "zod";

/**
 * Per-run context of the agent: the verified user and the browser time zone, resolved once in
 * `chainFn` (from the run-context headers) and passed with `agent.stream(..., { context })`. Tools and middlewares
 * read it from the LangChain runtime (`runtime.context`), never from the model's arguments.
 * `projectId` stays optional in the schema (a context without one still parses) but `run` always sets it:
 * the project the server verified for the user, never a value from the model.
 */
export const contextSchema = z.object({
  userId: z.string(),
  timeZone: z.string(),
  projectId: z.string().optional(),
  // The run's thread, for middlewares and tools; optional so a context without one still parses.
  threadId: z.string().optional(),
});

export type AgentContext = z.infer<typeof contextSchema>;

/** Reads the run context from a LangChain runtime; undefined when the run carried none (or an invalid one). */
export const readAgentContext = (runtime: { context?: unknown } | undefined): AgentContext | undefined => {
  const parsed = contextSchema.safeParse(runtime?.context);
  return parsed.success ? parsed.data : undefined;
};
