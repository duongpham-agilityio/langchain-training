import { useEffect } from 'react';
import { useAgent } from '@copilotkit/react-core/v2';
import { RELEASE_COPILOT_AGENT_ID } from '@training/contracts';
import {
  THINKING_MESSAGE,
  TOOL_MESSAGES,
  WRITING_MESSAGE,
} from '@/constants/processing-messages.ts';
import { useProcessingStatusStore } from '@/store/processing-status-store.ts';

// Feeds the processing indicator from the agent's stream events, so the text
// says what the agent is doing at the moment the server says it:
// - run started: Thinking;
// - a tool call starts: that tool's text, or "Calling <name>" for a tool with
//   no entry in TOOL_MESSAGES;
// - a text message starts: Writing;
// - the run ends: cleared.
// Mount once, in the component that owns the chat.
export const useProcessingStatus = (): void => {
  const { agent } = useAgent({ agentId: RELEASE_COPILOT_AGENT_ID });
  const setMessage = useProcessingStatusStore((s) => s.setMessage);

  useEffect(() => {
    const subscription = agent.subscribe({
      onRunStartedEvent: () => setMessage(THINKING_MESSAGE),
      onToolCallStartEvent: ({ event }) =>
        setMessage(
          TOOL_MESSAGES[event.toolCallName] ?? `Calling ${event.toolCallName}`,
        ),
      onTextMessageStartEvent: () => setMessage(WRITING_MESSAGE),
      onRunFinalized: () => setMessage(null),
    });

    return () => subscription.unsubscribe();
  }, [agent, setMessage]);
};
