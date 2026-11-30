// Replaces CopilotKit's default pulsing-circle cursor (`messageView.cursor`) so
// the user sees plain text while the agent server is working.
const ProcessingIndicator = () => (
  <div
    role="status"
    aria-live="polite"
    className="text-on-surface-variant text-body-md flex items-center px-1"
  >
    <span>Thinking</span>
    <span aria-hidden="true" className="processing-dots" />
  </div>
);

export default ProcessingIndicator;
