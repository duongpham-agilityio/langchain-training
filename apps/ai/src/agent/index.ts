import { createAgent } from "langchain";
import { ChatOpenAI } from "@langchain/openai";

// Configs
import { config } from "@/config";

// Constants
import { SYSTEM_PROMPT } from "@/constants";

// Middlewares
import {
  createApprovalGateMiddleware,
  createDraftContextMiddleware,
  createFrontendToolsMiddleware,
  createModelFallbackMiddleware,
  createModelLogMiddleware,
  createPiiMiddleware,
  createPromptInjectionMiddleware,
  logAgentModel,
  createUserTemplateMiddleware,
  memoryMiddleware,
  skillsMiddleware,
} from "@/middlewares";

// Context
import { contextSchema } from "./context";

// Tools
import { createTools } from "@/tools";

// Utils
import type { PromptInjectionGuard } from "@/utils";

import type { Pool } from "pg";

type CreateAgentParams = Parameters<typeof createAgent>[0];

export type CreateBaseAgentOptions = {
  middleware?: CreateAgentParams["middleware"];
  checkpointer?: CreateAgentParams["checkpointer"];
  /** Long-term per-user memory (F-16); without it the memory tools are not registered. */
  store?: CreateAgentParams["store"];
  systemPrompt?: string;
  /** Stock AG-UI path only: the guard runs as agent middleware. Leave unset when the caller guards the message itself. */
  promptInjectionGuard?: PromptInjectionGuard;
};

export const createBaseAgent = (
  pool: Pool,
  {
  middleware,
  checkpointer,
  store,
  systemPrompt = SYSTEM_PROMPT,
  promptInjectionGuard,
}: CreateBaseAgentOptions = {},
) =>
  createAgent({
    model: logAgentModel(new ChatOpenAI({ model: config.model })),
    tools: createTools(pool, store, config.publicBaseUrl),
    systemPrompt,
    contextSchema,
    // Skills always on; callers add more (e.g. guards) after it.
    middleware: [
      // First, so a blocked message stops the turn before anything else runs on it.
      ...(promptInjectionGuard ? [createPromptInjectionMiddleware(promptInjectionGuard)] : []),
      // Logs the model that answered each call, including a fallback; outside the fallback wrapper to see its result.
      createModelLogMiddleware(),
      // A failing primary call is retried on the fallback model.
      createModelFallbackMiddleware(),
      skillsMiddleware,
      // Appends the user's saved template (F-16) after the static prompt on each model call.
      ...(store ? [createUserTemplateMiddleware(store)] : []),
      // Redacts email and phone in user input before the model sees it (and in stored messages).
      ...createPiiMiddleware(),
      memoryMiddleware,
      // Adds the on-screen draft to the latest user message for the model call only (not stored).
      createDraftContextMiddleware(),
      // Adds the browser's frontend tools to the model request and ends the run when the model calls one, so the
      // client runs it (see the middleware). Inert when the run carries no frontend tools.
      createFrontendToolsMiddleware(),
      // The send tools run only after the user approved the same release on the card (see the middleware).
      createApprovalGateMiddleware(),
      ...(middleware ?? []),
    ],
    checkpointer,
    store,
  });

export type BaseAgent = ReturnType<typeof createBaseAgent>;
