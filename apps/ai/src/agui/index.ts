import type { BaseAgent } from "@/agent";

// Utils
import type { AnswerEvaluationScheduler, ThreadGate, ThreadTitleScheduler } from "@/utils";

import { createLangChainAguiAgent } from "./chain-fn";

export * from "./draft-context";

/** The stock `@ag-ui/langchain` agent around a LangChain `createAgent` agent (factory over singleton). */
export const createAguiAgent = (
  agent: BaseAgent,
  scheduleTitle?: ThreadTitleScheduler,
  scheduleEvaluation?: AnswerEvaluationScheduler,
  threads?: ThreadGate,
) => createLangChainAguiAgent({ agent, scheduleTitle, scheduleEvaluation, threads });
