# Bug: Processing indicator is only a pulsing circle, no text while the AI server works
Status: BLOCKED

> Warning: the app was not run. The worktree has no `node_modules` and the app needs Supabase auth and secrets that were not available (`.env*` must not be read). Findings below come from reading code only, not from a run.

## Environment
- Branch / commit: fix/processing-indicator-text @ da02d5f
- Versions: @copilotkit/react-core 1.84.1 (installed in the main checkout)
- Source: ticket text pasted into /ticket-flow (no id)

## Setup
1. Read `.claude/launch.json`: entries `ai` (4000), `dev` (5173), `storybook` (6006).
2. Not started: no dependencies installed in the worktree, auth/secrets needed.
Setup notes: BLOCKED as above.

## Steps to reproduce (from the ticket, not run)
1. Sign in, open a project chat.
2. Send any message to the copilot.
3. Watch the area under the last message while the agent server is processing.

Reproduced: not observed.

## Expected
A text indicator (for example "Thinking…", like Claude's reasoning indicator) so the user sees the agent is working.

## Actual (per ticket)
Only a circle that pulses/scales.

## Evidence (code reading)
CopilotKit's default message-view cursor is a circle with `animate-pulse-cursor` (`CopilotChatMessageView.Cursor`, react-core dist `copilotkit-BezhVj0g.mjs` ~line 11049). `CopilotChatMessageView` accepts a `cursor` slot.

## Suspected area
Failing step: 3
Files:
```tsx
// apps/web/src/components/chat/CopilotAssistantPanel.tsx:33
messageView={{
  assistantMessage: CopilotAssistantMessage,
  userMessage: CopilotUserMessage,
  className: '...',
}}
```
Why: `messageView` sets no `cursor`, so the default circle is used. This is a suspicion, not a proven root cause.

## Questions for the reporter
- Exact wording wanted? Assumed: "Thinking…" with animated dots.
- Should the text vary by phase (tool call vs. writing)? Assumed: no, a single text.
