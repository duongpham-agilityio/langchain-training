import { AIMessage, HumanMessage, ToolMessage, type BaseMessage } from "@langchain/core/messages";

// Constants
import { BRIDGE_TOOL_CALL_ID_SUFFIX, DANGLING_TOOL_CALL_MESSAGE, GUARD_REPLIES } from "@/constants";

/**
 * Removes turns the guard stopped (a guard reply and the user message before it) from a client
 * history, so a thread with no saved state does not store them when the next turn resends everything.
 */
export const dropGuardedTurns = (messages: BaseMessage[]): BaseMessage[] =>
  messages.filter((message, index) => {
    const isGuardReply = (m?: BaseMessage) =>
      !!m && AIMessage.isInstance(m) && GUARD_REPLIES.includes(m.text);
    return !isGuardReply(message) && !isGuardReply(messages[index + 1]);
  });

/** Gives the client's tool results the tool call ids the checkpoint holds (see `BRIDGE_TOOL_CALL_ID_SUFFIX`). */
export const restoreToolCallIds = (messages: BaseMessage[]): BaseMessage[] =>
  messages.map((message) =>
    ToolMessage.isInstance(message)
      ? new ToolMessage({
          content: message.content,
          tool_call_id: message.tool_call_id.replace(BRIDGE_TOOL_CALL_ID_SUFFIX, ""),
          status: message.status,
          name: message.name,
        })
      : message,
  );

/** Tool calls of the last saved message that no ToolMessage answers yet; empty unless it is an AI message with calls. */
export const unansweredToolCalls = (saved: BaseMessage[]) => {
  const last = saved.at(-1);
  return AIMessage.isInstance(last) ? (last.tool_calls ?? []) : [];
};

/**
 * A frontend tool call whose result the client never sent (tab closed) leaves the checkpoint ending with an AI
 * message with unanswered tool calls, and the provider rejects the next message. Puts a synthetic ToolMessage before
 * the new messages for every such call the new messages do not answer, so the thread continues.
 */
export const repairDanglingToolCalls = (saved: BaseMessage[], incoming: BaseMessage[]): BaseMessage[] => {
  const answered = new Set(incoming.filter((m) => ToolMessage.isInstance(m)).map((m) => m.tool_call_id));
  const synthetic = unansweredToolCalls(saved)
    .filter((call) => call.id && !answered.has(call.id))
    .map(
      (call) =>
        new ToolMessage({
          tool_call_id: call.id as string,
          name: call.name,
          status: "error",
          content: DANGLING_TOOL_CALL_MESSAGE,
        }),
    );
  return [...synthetic, ...incoming];
};

/**
 * With a checkpointer the thread already holds everything up to the last assistant reply. User messages keep their
 * AG-UI id but assistant and tool messages do not, so the reducer cannot dedupe a resent history. Keep only the
 * messages after the last assistant message that the client adds: the user's (Human) and the results of its
 * frontend tools (Tool), which arrive as a ToolMessage in the run after the tool call.
 */
export const trimToNewMessages = (messages: BaseMessage[]): BaseMessage[] => {
  const lastAssistant = messages.findLastIndex((message) => AIMessage.isInstance(message));
  return messages
    .slice(lastAssistant + 1)
    .filter((message) => HumanMessage.isInstance(message) || ToolMessage.isInstance(message));
};
