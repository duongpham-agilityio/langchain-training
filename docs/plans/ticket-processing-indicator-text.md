# Plan: Text processing indicator in the chat

## Goal
While the AI server is processing, the chat shows a text indicator (for example "Thinking…" with animated dots) instead of only the pulsing circle, so the user can see the agent is working.

## Assumptions
- Unconfirmed: wording is "Thinking…" with animated dots; a single text for all phases.
- The bug was not run (no deps or secrets in the worktree); the cause comes from code reading: `messageView` in `CopilotAssistantPanel.tsx` sets no `cursor`, so CopilotKit's default circle (`CopilotChatMessageView.Cursor`, `animate-pulse-cursor`) is used.
- `apps/web` has no test runner and no stories, so there is no failing-test step; verification is typecheck/lint/build plus a preview.

## Steps
1. Code: add a `ProcessingIndicator` component.
   Files: `apps/web/src/components/chat/ProcessingIndicator.tsx` - Change: renders the text "Thinking…" with a subtle animation (animated dots or shimmer, defined in `apps/web/src/index.css`), using existing theme tokens; `role="status"` and `aria-live="polite"`; respects `prefers-reduced-motion`.
2. Code: use it as the message view cursor.
   Files: `apps/web/src/components/chat/CopilotAssistantPanel.tsx` - Change: pass `cursor: ProcessingIndicator` in `messageView`.
3. Code: styles.
   Files: `apps/web/src/index.css` - Change: add the keyframes/class for the animation, with a reduced-motion fallback.

## Done check
- `pnpm test`, `pnpm lint`, `pnpm build` all exit 0
- While a request is running, the chat shows the text indicator and no pulsing circle
- UI touched: `preview_start` the `dev` config (storybook has no stories), no console errors, screenshot taken
