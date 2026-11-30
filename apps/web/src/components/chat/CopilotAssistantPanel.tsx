import { useEffect } from 'react';
import {
  CopilotChat,
  useAgent,
  useDefaultRenderTool,
} from '@copilotkit/react-core/v2';
import { RELEASE_COPILOT_AGENT_ID } from '@training/contracts';
import { useChatSendFailureListener } from '@/hooks/use-chat-send-failure.ts';
import { useDraftThreadRow } from '@/hooks/use-draft-thread-row.ts';
import CopilotAssistantMessage from './CopilotAssistantMessage.tsx';
import CopilotUserMessage from './CopilotUserMessage.tsx';
import ProcessingIndicator from './ProcessingIndicator.tsx';
import WelcomeScreen from './WelcomeScreen.tsx';
import { useAgentContext } from '@/hooks/use-agent-context.ts';

// Wildcard renderer for the tools that have none of their own (the server tools: load_skill,
// getChangelog, the memory tools...). It draws nothing, but `group: true` makes CopilotKit pass
// those calls to the tool group (ToolActivityGroup), which shows the running one as a status line.
const renderNothing = () => null;

const CopilotAssistantPanel = () => {
  const { agent } = useAgent({ agentId: RELEASE_COPILOT_AGENT_ID });

  useDefaultRenderTool({ render: renderNothing, group: true }, []);

  useAgentContext();

  useEffect(() => {
    return () => {
      agent.setMessages([]);
    };
  }, [agent]);

  useDraftThreadRow({
    agent,
    hasMessages: agent.messages.length > 0,
  });

  useChatSendFailureListener();

  return (
    <div className="bg-surface-container-lowest flex h-full w-full flex-col">
      <CopilotChat
        agentId={RELEASE_COPILOT_AGENT_ID}
        className="min-h-0 flex-1"
        welcomeScreen={WelcomeScreen}
        labels={{
          chatInputPlaceholder: 'Ask Copilot about your release notes...',
          chatDisclaimerText: '',
        }}
        messageView={{
          assistantMessage: CopilotAssistantMessage,
          userMessage: CopilotUserMessage,
          cursor: ProcessingIndicator,
          className: 'mx-auto flex h-full w-full flex-col gap-6 px-8 pt-7 pb-3',
        }}
      />
    </div>
  );
};

export default CopilotAssistantPanel;
