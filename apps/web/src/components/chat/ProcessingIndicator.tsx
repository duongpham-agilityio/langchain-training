import { useEffect, useState } from 'react';
import { useAgent } from '@copilotkit/react-core/v2';
import { RELEASE_COPILOT_AGENT_ID } from '@training/contracts';
import {
  PROCESSING_MESSAGES,
  PROCESSING_MESSAGE_INTERVAL_MS,
  ProcessingPhase,
  TOOL_PHASES,
} from '@/constants/processing-messages.ts';

// What the agent is doing right now, read from the newest message only:
// - user (or nothing yet): the server has not answered, so Thinking;
// - assistant: its last tool call decides the phase, no tool call means a reply
//   is being written;
// - tool: a result just came back, so keep the phase of that tool (its message
//   only has the call id, the name is on the assistant message that made it).
// With parallel tool calls the text can lag one step behind; that is accepted
// to avoid scanning the whole thread on every streamed token.
const useProcessingPhase = (): ProcessingPhase => {
  const { agent } = useAgent({ agentId: RELEASE_COPILOT_AGENT_ID });
  const messages = agent.messages;
  const last = messages[messages.length - 1];

  if (!last || last.role === 'user') return ProcessingPhase.Thinking;

  let toolName: string | undefined;
  if (last.role === 'assistant') {
    toolName = last.toolCalls?.at(-1)?.function.name;
  } else if (last.role === 'tool') {
    for (let i = messages.length - 2; i >= 0 && !toolName; i--) {
      const message = messages[i];
      if (message.role !== 'assistant') continue;
      toolName = message.toolCalls?.find((call) => call.id === last.toolCallId)
        ?.function.name;
    }
  }

  return (toolName && TOOL_PHASES[toolName]) || ProcessingPhase.Writing;
};

// A random index that differs from `previous` so the text visibly changes (a
// repeat would look like the indicator froze).
const pickIndex = (size: number, previous: number | null): number => {
  let next = Math.floor(Math.random() * size);
  while (next === previous && size > 1) {
    next = Math.floor(Math.random() * size);
  }
  return next;
};

interface ProcessingTextProps {
  phase: ProcessingPhase;
}

// Rotates random messages of one phase. The parent keys it by phase, so a new
// phase remounts it and starts on a fresh random message of the new pool.
const ProcessingText = ({ phase }: ProcessingTextProps) => {
  const pool = PROCESSING_MESSAGES[phase];
  const [index, setIndex] = useState(() => pickIndex(pool.length, null));

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((current) => pickIndex(pool.length, current));
    }, PROCESSING_MESSAGE_INTERVAL_MS);
    return () => clearInterval(id);
  }, [pool]);

  return <span>{pool[index]}</span>;
};

// Replaces CopilotKit's default pulsing-circle cursor (`messageView.cursor`) so
// the user sees what the agent is doing while the server works.
const ProcessingIndicator = () => {
  const phase = useProcessingPhase();

  return (
    <div
      role="status"
      aria-live="polite"
      className="text-on-surface-variant text-body-md flex items-center px-1"
    >
      <ProcessingText key={phase} phase={phase} />
      <span aria-hidden="true" className="processing-dots" />
    </div>
  );
};

export default ProcessingIndicator;
