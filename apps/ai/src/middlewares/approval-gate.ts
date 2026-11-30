import { isDeepStrictEqual } from "node:util";
import { createMiddleware } from "langchain";
import { AIMessage, ToolMessage, type BaseMessage } from "@langchain/core/messages";

// Constants
import { RELEASE_SEND_MESSAGES, TOOL_NAMES } from "@/constants";

/** Each send tool and the approval card (frontend tool) that must have been answered "approved" for the same arguments. */
const APPROVAL_OF: Record<string, string> = {
  [TOOL_NAMES.executeSlackPublish]: TOOL_NAMES.publishReleaseNotesToSlack,
  [TOOL_NAMES.executeScheduleSend]: TOOL_NAMES.scheduleReleaseSend,
};

const isApproved = (content: unknown): boolean => {
  try {
    return (JSON.parse(String(content)) as { approved?: unknown }).approved === true;
  } catch {
    return false;
  }
};

/**
 * True when the newest answer on the history is an approval of `approvalName` with exactly these arguments and no
 * send with this tool followed it (one approval, one send). Calls are matched by `tool_call_id`: the client's tool
 * message carries no tool name.
 */
const hasMatchingApproval = (
  messages: BaseMessage[],
  sendName: string,
  approvalName: string,
  args: unknown,
): boolean => {
  const calls = new Map<string, { name: string; args: unknown }>();
  for (const message of messages) {
    if (!AIMessage.isInstance(message)) continue;
    for (const call of message.tool_calls ?? []) if (call.id) calls.set(call.id, { name: call.name, args: call.args });
  }
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (!ToolMessage.isInstance(message)) continue;
    const call = calls.get(message.tool_call_id);
    if (call?.name === sendName) return false;
    if (call?.name === approvalName) return isApproved(message.content) && isDeepStrictEqual(call.args, args);
  }
  return false;
};

/**
 * The approval card only answers "approved" or "rejected"; the send is a server tool the model calls next. A model
 * decision (or an injected instruction) must still never send: the call runs only when the history holds the user's
 * approval of the same release (and time), answered after the card; otherwise the tool answers a fixed refusal.
 */
export const createApprovalGateMiddleware = () =>
  createMiddleware({
    name: "ApprovalGateMiddleware",
    wrapToolCall: (request, handler) => {
      const approvalName = APPROVAL_OF[request.toolCall.name];
      if (!approvalName) return handler(request);
      const approved = hasMatchingApproval(
        request.state.messages as BaseMessage[],
        request.toolCall.name,
        approvalName,
        request.toolCall.args,
      );
      if (approved) return handler(request);
      return new ToolMessage({
        tool_call_id: request.toolCall.id ?? "",
        name: request.toolCall.name,
        status: "error",
        content: RELEASE_SEND_MESSAGES.APPROVAL_REQUIRED,
      });
    },
  });
