import { useEffect } from 'react';
import { useAgent } from '@copilotkit/react-core/v2';
import { RELEASE_COPILOT_AGENT_ID } from '@training/contracts';
import {
  THINKING_MESSAGE,
  WRITING_MESSAGE,
} from '@/constants/processing-messages.ts';
import { describeToolCall } from '@/lib/describe-tool-call.ts';
import { useProcessingStatusStore } from '@/store/processing-status-store.ts';

// Feeds the processing indicator from the agent's stream events, so the text
// says what the agent is doing at the moment the server says it:
// - run started: Thinking;
// - a tool call starts: that tool's text, refined as its arguments stream in
//   (the name comes first, the arguments after, so the skill name appears late);
// - a text message starts: Writing;
// - the run ends: cleared.
// Mount once, in the component that owns the chat.
export const useProcessingStatus = (): void => {
  const { agent } = useAgent({ agentId: RELEASE_COPILOT_AGENT_ID });
  const setMessage = useProcessingStatusStore((s) => s.setMessage);

  useEffect(() => {
    // Arguments received so far per tool call id.
    const calls = new Map<string, { name: string; args: string }>();

    const subscription = agent.subscribe({
      onRunStartedEvent: () => {
        calls.clear();
        setMessage(THINKING_MESSAGE);
      },
      onToolCallStartEvent: ({ event }) => {
        calls.set(event.toolCallId, { name: event.toolCallName, args: '' });
        setMessage(describeToolCall(event.toolCallName, ''));
      },
      onToolCallArgsEvent: ({ event }) => {
        const call = calls.get(event.toolCallId);
        if (!call) return;
        call.args += event.delta;        setMessage(describeToolCall(call.name, call.args));
      },
      onTextMessageStartEvent: () => setMessage(WRITING_MESSAGE),
      onRunFinalized: () => {
        calls.clear();
        setMessage(null);
      },
    });

    return () => subscription.unsubscribe();
  }, [agent, setMessage]);
};
