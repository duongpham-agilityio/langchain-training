import { THINKING_MESSAGE } from '@/constants/processing-messages.ts';
import { useProcessingStatusStore } from '@/store/processing-status-store.ts';
import ProcessingStatus from './ProcessingStatus.tsx';

// Replaces CopilotKit's default pulsing-circle cursor (`messageView.cursor`).
// CopilotKit mounts it only while a run is going and removes it when the run
// ends. The text comes from the store that `use-processing-status.ts` fills
// from the agent's stream events; before the first event it says Thinking.
const ProcessingIndicator = () => {
  const message = useProcessingStatusStore((s) => s.message);

  return <ProcessingStatus text={message ?? THINKING_MESSAGE} />;
};

export default ProcessingIndicator;
