import { randomUUID } from "node:crypto";
import { LangChainAgent, type ChainFnParams } from "@ag-ui/langchain";
import { AIMessageChunk, RemoveMessage, SystemMessage, type BaseMessage } from "@langchain/core/messages";
import { IterableReadableStream } from "@langchain/core/utils/stream";

// Draft context
import { findDraftContext } from "./draft-context";

// History
import {
  dropGuardedTurns,
  repairDanglingToolCalls,
  restoreToolCallIds,
  trimToNewMessages,
  unansweredToolCalls,
} from "./history";

// Turn
import { buildRunConfig, draftFromMessages, finishTurn, type TurnSchedulers } from "./turn";

// Agents
import type { BaseAgent } from "@/agent";

// Constants
import { AGENT_DURABILITY, BLOCKED_TURN_CLEANUP_FAILED, UNAUTHORIZED_MESSAGE } from "@/constants";

// Middlewares
import { PromptInjectionBlocked, readRunContextHeaders } from "@/middlewares";

/**
 * No `identify`, `projects` or `guard`: the Hono middlewares verified the user, the project and the thread before
 * the runtime ran, and the guard is agent middleware. `threads` is only for the row written at the end of a turn.
 */
export type ChainFnDeps = { agent: BaseAgent } & TurnSchedulers;

/**
 * A blocked turn must leave nothing behind, but `durability: "exit"` still saves the run that threw: a new thread
 * keeps one checkpoint holding the blocked message, an existing thread keeps it in its saved messages. So: a thread
 * with no state before this turn is deleted whole; otherwise only the blocked message is removed. Never throws: a
 * failed cleanup is logged and the user still gets the refusal.
 */
const discardBlockedTurn = async (
  agent: BaseAgent,
  config: Parameters<BaseAgent["updateState"]>[0],
  threadId: string,
  hadState: boolean,
  messageId: string | undefined,
) => {
  try {
    if (!hadState) {
      const { checkpointer } = agent;
      if (checkpointer && typeof checkpointer !== "boolean") await checkpointer.deleteThread(threadId);
    } else if (messageId) {
      await agent.updateState(config, { messages: [new RemoveMessage({ id: messageId })] });
    }
  } catch (error) {
    console.error(BLOCKED_TURN_CLEANUP_FAILED, error);
  }
};

/**
 * The `chainFn` of the stock `LangChainAgent`: history trim, draft context, title, evaluation and thread row, around
 * `agent.stream(..., { streamMode: "messages" })`. It verifies nothing itself: user, project and thread were
 * checked in Hono, the injection guard runs in the graph and a block comes back as `PromptInjectionBlocked`
 * (answered with a one-chunk text reply). A run without the run-context headers (middleware bypassed) is an error.
 */
export const createChainFn =
  ({ agent, scheduleTitle, scheduleEvaluation, threads }: ChainFnDeps) =>
  async ({ messages, tools, context: aguiContext, threadId, headers }: ChainFnParams) => {
    // Written by the run-context middleware (verified user and project); missing means it was bypassed.
    const context = readRunContextHeaders(headers ?? {});
    if (!context) throw new Error(UNAUTHORIZED_MESSAGE);
    const { userId, projectId } = context;

    // System messages are owned by the server prompt.
    const incoming = messages.filter((message) => !SystemMessage.isInstance(message));

    // Our own id for the graph run, so the answer-quality scores can be attached to it in LangSmith.
    const langsmithRunId = randomUUID();
    const config = buildRunConfig({
      runId: langsmithRunId,
      threadId,
      userId,
      projectId,
      draftContext: findDraftContext(aguiContext),
      // The browser's frontend tools: the model may call them, the client runs them (see the middleware).
      frontendTools: tools,
    });
    // With a checkpointer the thread already holds the history; resending it would duplicate messages.
    const readSaved = async () =>
      ((await agent.getState(config)) as { values?: { messages?: BaseMessage[] } }).values?.messages ?? [];
    const saved = await readSaved();
    const hasState = saved.length > 0;
    const history = hasState ? incoming : dropGuardedTurns(incoming);

    return IterableReadableStream.fromAsyncGenerator(
      (async function* () {
        let producedReply = false;
        let answer = "";
        try {
          const stream = await agent.stream(
            {
              // Calls the client never answered (tab closed) get a synthetic answer, or the provider rejects the history.
              messages: hasState
                ? repairDanglingToolCalls(saved, restoreToolCallIds(trimToNewMessages(history)))
                : history,
            },
            { ...config, context: { ...context, threadId }, streamMode: "messages", durability: AGENT_DURABILITY },
          );
          for await (const [chunk] of stream) {
            if (!AIMessageChunk.isInstance(chunk)) continue;
            if (chunk.text !== "" || chunk.tool_call_chunks?.length) producedReply = true;
            answer += chunk.text;
            yield chunk;
          }
        } catch (error) {
          // The guard middleware throws before the first model call; the whole refusal goes out as one chunk
          // and nothing after it runs (no thread row, title or evaluation for a blocked turn).
          if (error instanceof PromptInjectionBlocked) {
            await discardBlockedTurn(agent, config, threadId, hasState, error.messageId);
            yield new AIMessageChunk({ content: error.reply });
            return;
          }
          throw error;
        }
        // A run that ends at a frontend tool call is not an answer yet: the client runs the tool and the next run
        // (same turn) answers. The saved state then ends with a tool call nobody answered.
        const pendingToolCall = unansweredToolCalls(await readSaved()).length > 0;
        // Awaited on purpose: the thread row must exist before the next turn's Hono thread check.
        await finishTurn(
          { scheduleTitle, scheduleEvaluation, threads },
          {
            userId,
            projectId,
            threadId,
            langsmithRunId,
            messages: history,
            producedReply,
            answer,
            // The preview is a frontend tool: its result is in the history the client sent for this run.
            draft: draftFromMessages(history),
            pendingToolCall,
          },
        );
      })(),
    );
  };

/** The stock `@ag-ui/langchain` agent with the per-turn work in its `chainFn`. */
export const createLangChainAguiAgent = (deps: ChainFnDeps) => new LangChainAgent({ chainFn: createChainFn(deps) });
