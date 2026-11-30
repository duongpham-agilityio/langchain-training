import {
  CopilotChatAssistantMessage,
  CopilotChatToolCallsView,
  type CopilotChatAssistantMessageProps,
} from '@copilotkit/react-core/v2';
import { RENDERED_TOOL_NAMES } from '@/constants/rendered-tools.ts';
import ToolActivityGroup from './ToolActivityGroup.tsx';

// Passed as CopilotChat's `messageView.assistantMessage` slot: the built-in assistant message, except
// that a message with no text whose tool calls draw nothing is not drawn as a message. Without this the
// agent's internal tool calls (load_skill, ...) each showed an empty row with copy and tool buttons.
// Those calls still go through the tool-calls view with our group, which shows what the running call
// does while the agent works and nothing afterwards.
const CopilotAssistantMessage = (props: CopilotChatAssistantMessageProps) => {
  const { content, toolCalls } = props.message;
  const hasText = typeof content === 'string' && content.trim() !== '';
  const hasRenderedTool = (toolCalls ?? []).some((call) =>
    RENDERED_TOOL_NAMES.has(call.function.name),
  );

  if (!hasText && !hasRenderedTool) {
    return (
      <CopilotChatToolCallsView
        message={props.message}
        messages={props.messages}
        group={ToolActivityGroup}
      />
    );
  }
  return (
    <CopilotChatAssistantMessage
      {...props}
      toolCallsView={{ group: ToolActivityGroup }}
    />
  );
};

// The slot is typed as `typeof CopilotChatAssistantMessage`, sub-components included, so carry them over.
export default Object.assign(
  CopilotAssistantMessage,
  CopilotChatAssistantMessage,
);
