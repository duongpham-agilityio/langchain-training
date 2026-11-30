import { create } from 'zustand';

// Lets the two status lines of the chat know about each other. The tool group
// (ToolActivityGroup) is fed by CopilotKit exactly when the message list changes,
// but the cursor (ProcessingIndicator) is a slot with no props and did not get
// the agent's updates; so the group reports here whether it is showing a tool
// and the cursor steps aside, to avoid two status lines at once.
interface ProcessingStatusState {
  activeToolGroups: number;
  toolGroupStarted: () => void;
  toolGroupEnded: () => void;
}

export const useProcessingStatusStore = create<ProcessingStatusState>()(
  (set) => ({
    activeToolGroups: 0,
    toolGroupStarted: () =>
      set((state) => ({ activeToolGroups: state.activeToolGroups + 1 })),
    toolGroupEnded: () =>
      set((state) => ({
        activeToolGroups: Math.max(0, state.activeToolGroups - 1),
      })),
  }),
);
