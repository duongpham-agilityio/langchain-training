import { useEffect, useState } from 'react';
import { useAgent } from '@copilotkit/react-core/v2';
import { RELEASE_COPILOT_AGENT_ID } from '@training/contracts';
import {
  PROCESSING_MESSAGES,
  PROCESSING_MESSAGE_INTERVAL_MS,
  ProcessingPhase,
  TOOL_PHASES,
} from '@/constants/processing-messages.ts';

// What the agent is doing right now, read from the thread: the newest tool call
// that has no result yet decides the phase; otherwise a reply being written
// means Writing, and no reply yet means Thinking.
const useProcessingPhase = (): ProcessingPhase => {
  const { agent } = useAgent({ agentId: RELEASE_COPILOT_AGENT_ID });
  const messages = agent.messages;

  const answered = new Set<string>();
  for (const message of messages) {
    if (message.role === 'tool') answered.add(message.toolCallId);
  }

  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (message.role === 'user') return ProcessingPhase.Thinking;
    if (message.role !== 'assistant') continue;
    const pending = (message.toolCalls ?? []).filter(
      (call) => !answered.has(call.id),
    );
    const last = pending[pending.length - 1];
    if (last) {
      return TOOL_PHASES[last.function.name] ?? ProcessingPhase.Writing;
    }
    return ProcessingPhase.Writing;
  }
  return ProcessingPhase.Thinking;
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
