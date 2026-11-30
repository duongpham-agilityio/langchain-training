interface ProcessingStatusProps {
  text: string;
}

// One status line with animated trailing dots. Shared by the cursor
// (ProcessingIndicator) and the tool group (ToolActivityGroup) so both look the same.
const ProcessingStatus = ({ text }: ProcessingStatusProps) => (
  <div
    role="status"
    aria-live="polite"
    className="text-on-surface-variant text-body-md flex items-center px-1"
  >
    <span>{text}</span>
    <span aria-hidden="true" className="processing-dots" />
  </div>
);

export default ProcessingStatus;
