import { THINKING_MESSAGE } from '@/constants/processing-messages.ts';
import { useProcessingStatusStore } from '@/store/processing-status-store.ts';
import ProcessingStatus from './ProcessingStatus.tsx';

// Replaces CopilotKit's default pulsing-circle cursor (`messageView.cursor`).
// CopilotKit mounts it only while a run is going and removes it when the run
// ends. It shows "Thinking" whenever no tool is on screen. While a tool runs
// the status comes from the tool group (ToolActivityGroup) instead, so this
// steps aside then, to avoid two status lines.
const ProcessingIndicator = () => {
  const toolShown = useProcessingStatusStore((s) => s.activeToolGroups > 0);

  // The slot type wants an element, so an empty fragment instead of null.
  if (toolShown) return <></>;
  return <ProcessingStatus text={THINKING_MESSAGE} />;
};

export default ProcessingIndicator;
