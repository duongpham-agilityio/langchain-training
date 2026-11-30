import { create } from 'zustand';

// The status text of the chat processing indicator. The hook
// `use-processing-status.ts` writes it from the agent's stream events; the
// cursor (components/chat/ProcessingIndicator.tsx) only reads it. A store
// because the cursor is a CopilotKit slot with no props.
interface ProcessingStatusState {
  // null = no run going yet, the cursor then falls back to the thinking text.
  message: string | null;
  setMessage: (message: string | null) => void;
}

export const useProcessingStatusStore = create<ProcessingStatusState>()(
  (set) => ({
    message: null,
    setMessage: (message) => set({ message }),
  }),
);
