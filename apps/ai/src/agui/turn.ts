import type { DynamicStructuredTool } from "@langchain/core/tools";
import { AIMessage, HumanMessage, ToolMessage, type BaseMessage } from "@langchain/core/messages";

// Constants
import {
  AGENT_RECURSION_LIMIT,
  DRAFT_CONTEXT_CONFIG_KEY,
  FRONTEND_TOOLS_CONFIG_KEY,
  RELEASE_FORMAT_LABELS,
  type ReleaseFormat,
  TOOL_NAMES,
  TRACE_METADATA_KEYS,
  TRACE_RUN_NAME,
  TRACE_TAG,
} from "@/constants";

// Schemas
import { ReleaseSchema } from "@/schemas";

// Draft context
import type { DraftContext } from "./draft-context";

// Utils
import type { AnswerEvaluationScheduler, ThreadGate, ThreadTitleScheduler } from "@/utils";

// Evaluators
import type { AnswerTurn } from "@/evaluators";

/** The LangGraph config of one run: our own run id, trace tags and metadata, the thread and the per-turn objects. */
export const buildRunConfig = ({
  runId,
  threadId,
  userId,
  projectId,
  draftContext,
  frontendTools,
}: {
  runId: string;
  threadId: string;
  userId: string;
  projectId: string;
  draftContext?: DraftContext | null;
  /** The tools the browser registered; the frontend-tools middleware adds them to the model request. */
  frontendTools?: DynamicStructuredTool[];
}) => ({
  runId,
  recursionLimit: AGENT_RECURSION_LIMIT,
  runName: TRACE_RUN_NAME,
  // Find a trace by conversation or owner; ignored by LangSmith when tracing is off.
  tags: [TRACE_TAG],
  metadata: {
    [TRACE_METADATA_KEYS.threadId]: threadId,
    [TRACE_METADATA_KEYS.userId]: userId,
    [TRACE_METADATA_KEYS.projectId]: projectId,
  },
  configurable: {
    thread_id: threadId,
    // Object value on purpose: primitives would be copied into checkpoint metadata and traces.
    ...(draftContext ? { [DRAFT_CONTEXT_CONFIG_KEY]: draftContext } : {}),
    // Wrapped in an object for the same reason.
    ...(frontendTools?.length ? { [FRONTEND_TOOLS_CONFIG_KEY]: { tools: frontendTools } } : {}),
  },
});

/** What happens after the reply: the hooks that must run once per used turn. */
export type TurnSchedulers = {
  scheduleTitle?: ThreadTitleScheduler;
  scheduleEvaluation?: AnswerEvaluationScheduler;
  threads?: ThreadGate;
};

/**
 * Work after a turn that produced a reply: the thread row is created (claim) at the end, then, for a completed
 * turn, touched; both are awaited, so a blocked turn leaves no row and the next turn's Hono check finds one. A run
 * that ended at a frontend tool call only claims the row (the run after the tool result finishes the turn). The
 * title and the answer-quality checks run only for a completed turn and stay fire-and-forget.
 */
export const finishTurn = async (
  schedulers: TurnSchedulers,
  turn: {
    userId: string;
    projectId: string;
    threadId: string;
    langsmithRunId: string;
    messages: BaseMessage[];
    producedReply: boolean;
    answer: string;
    draft: AnswerTurn["draft"];
    /** The run ended at a frontend tool call: only the thread row is written, the turn is not finished yet. */
    pendingToolCall?: boolean;
  },
) => {
  if (!turn.producedReply) return;
  await schedulers.threads?.claim(turn.userId, turn.projectId, turn.threadId);
  if (turn.pendingToolCall) return;
  await schedulers.threads?.touch(turn.userId, turn.threadId);
  const firstUserMessage = turn.messages.find((message) => HumanMessage.isInstance(message));
  if (firstUserMessage) {
    schedulers.scheduleTitle?.({
      userId: turn.userId,
      projectId: turn.projectId,
      threadId: turn.threadId,
      userMessage: firstUserMessage.text,
    });
  }
  schedulers.scheduleEvaluation?.({
    runId: turn.langsmithRunId,
    userInput: turn.messages
      .filter((message) => HumanMessage.isInstance(message))
      .map((message) => message.text)
      .join("\n"),
    answer: turn.answer,
    draft: turn.draft,
  });
};

/** The draft a preview tool result (JSON text) holds; undefined for anything that is not a rendered release. */
const draftFromPreviewResult = (content: string): AnswerTurn["draft"] => {
  try {
    const result = JSON.parse(content);
    const release = ReleaseSchema.safeParse(result.release);
    if (result.ok !== true || !release.success) return undefined;
    return {
      platform: result.format,
      label: RELEASE_FORMAT_LABELS[result.format as ReleaseFormat],
      content: result.text,
      release: release.data,
    };
  } catch {
    // An unparsable result only means this turn gets no draft checks.
    return undefined;
  }
};

/**
 * The draft this turn rendered, from the client-sent history. The preview runs in the browser, so its result is
 * a `ToolMessage` in the history of the run after the tool call, and that message holds only a `tool_call_id`:
 * the tool name comes from the AI message call with that id. Only messages after the last user message count
 * (the turn being answered); an older preview in the history must not be scored again. Latest one wins.
 */
export const draftFromMessages = (messages: BaseMessage[]): AnswerTurn["draft"] => {
  const turn = messages.slice(messages.findLastIndex((message) => HumanMessage.isInstance(message)) + 1);
  const previewCallIds = new Set(
    turn
      .filter((message) => AIMessage.isInstance(message))
      .flatMap((message) => message.tool_calls ?? [])
      .filter((call) => call.name === TOOL_NAMES.renderReleaseNotesPreview && call.id)
      .map((call) => call.id),
  );
  const result = turn.findLast(
    (message): message is ToolMessage => ToolMessage.isInstance(message) && previewCallIds.has(message.tool_call_id),
  );
  return result ? draftFromPreviewResult(result.text) : undefined;
};
