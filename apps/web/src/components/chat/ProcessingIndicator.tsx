import { useAgent } from '@copilotkit/react-core/v2';
import { RELEASE_COPILOT_AGENT_ID } from '@training/contracts';
import {
  LOAD_SKILL_MESSAGE,
  LOAD_SKILL_TOOL_NAME,
  SKILL_MESSAGES,
  THINKING_MESSAGE,
  TOOL_MESSAGES,
  WRITING_MESSAGE,
} from '@/constants/processing-messages.ts';

interface ToolCallLike {
  function: { name: string; arguments: string };
}

// `load_skill` takes `{ names: [...] }`. The arguments stream in as partial
// JSON, so a parse error just means "not complete yet" and gives the generic text.
const describeLoadSkill = (call: ToolCallLike): string => {
  try {
    const { names } = JSON.parse(call.function.arguments) as {
      names?: unknown;
    };
    if (Array.isArray(names) && names.length === 1) {
      return SKILL_MESSAGES[String(names[0])] ?? LOAD_SKILL_MESSAGE;
    }
  } catch {
    // partial arguments
  }
  return LOAD_SKILL_MESSAGE;
};

const describeToolCall = (call: ToolCallLike): string => {
  if (call.function.name === LOAD_SKILL_TOOL_NAME) {
    return describeLoadSkill(call);
  }
  return TOOL_MESSAGES[call.function.name] ?? WRITING_MESSAGE;
};

// What the agent is doing right now, read from the newest message only:
// - user (or nothing yet): the server has not answered, so Thinking;
// - assistant: its last tool call says what is running, no tool call means a
//   reply is being written;
// - tool: a result just came back, so keep the text of that tool (its message
//   only has the call id, the name is on the assistant message that made it).
//   Server tools send no result to the client, so this is mostly frontend tools.
// With parallel tool calls the text can lag one step behind; that is accepted
// to avoid scanning the whole thread on every streamed token.
const useProcessingMessage = (): string => {
  const { agent } = useAgent({ agentId: RELEASE_COPILOT_AGENT_ID });
  const messages = agent.messages;
  const last = messages[messages.length - 1];

  if (!last || last.role === 'user') return THINKING_MESSAGE;

  let call: ToolCallLike | undefined;
  if (last.role === 'assistant') {
    call = last.toolCalls?.at(-1);
  } else if (last.role === 'tool') {
    for (let i = messages.length - 2; i >= 0 && !call; i--) {
      const message = messages[i];
      if (message.role !== 'assistant') continue;
      call = message.toolCalls?.find((item) => item.id === last.toolCallId);
    }
  }

  return call ? describeToolCall(call) : WRITING_MESSAGE;
};

// Replaces CopilotKit's default pulsing-circle cursor (`messageView.cursor`) so
// the user sees what the agent is doing while the server works. CopilotKit
// mounts it only while a run is going and removes it when the run ends.
const ProcessingIndicator = () => {
  const message = useProcessingMessage();

  return (
    <div
      role="status"
      aria-live="polite"
      className="text-on-surface-variant text-body-md flex items-center px-1"
    >
      <span>{message}</span>
      <span aria-hidden="true" className="processing-dots" />
    </div>
  );
};

export default ProcessingIndicator;
