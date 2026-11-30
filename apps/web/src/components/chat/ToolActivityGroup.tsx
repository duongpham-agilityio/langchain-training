import { useEffect } from 'react';
import type { CopilotChatToolCallGroupProps } from '@copilotkit/react-core/v2';
import { describeToolCall } from '@/lib/describe-tool-call.ts';
import { useProcessingStatusStore } from '@/store/processing-status-store.ts';
import ProcessingStatus from './ProcessingStatus.tsx';

// Passed as the `group` slot of the tool-calls view (CopilotAssistantMessage):
// CopilotKit hands it the tool calls a reply made in a row. While the agent is
// running it shows what the call that is running does; once the run is over
// (`isActive` false) it draws nothing, so no tool log stays in the chat.
// Server tools send no result to the client, so a call without a `toolMessage`
// is not always "running": the newest call of the group stands for the step.
const ToolActivityGroup = ({ calls, isActive }: CopilotChatToolCallGroupProps) => {
  const toolGroupStarted = useProcessingStatusStore((s) => s.toolGroupStarted);
  const toolGroupEnded = useProcessingStatusStore((s) => s.toolGroupEnded);

  // Tell the cursor a tool is on screen, so it hides while this line shows.
  useEffect(() => {
    if (!isActive) return;
    toolGroupStarted();
    return toolGroupEnded;
  }, [isActive, toolGroupStarted, toolGroupEnded]);

  if (!isActive) return null;

  const running = calls.filter((entry) => !entry.toolMessage);
  const current = running.at(-1) ?? calls.at(-1);
  if (!current) return null;

  return <ProcessingStatus text={describeToolCall(current.toolCall)} />;
};

export default ToolActivityGroup;
