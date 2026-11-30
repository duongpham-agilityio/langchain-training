# Bug: Landing on the page shows the empty "New thread" chat although no project was chosen
Status: BLOCKED
> Warning: not reproduced by running. The worktree has no `node_modules` and no `.env` (secrets, not read), so the app could not be started here. Symptom comes from the ticket screenshot; the suspected area comes from reading the code only.

## Environment
- Branch / commit: fix/project-picker-empty-chat @ 6712a94
- Versions: not observed. OS / browser: Brave on macOS (from screenshot, localhost:5173)
- Source: ticket text + screenshot (no ticket id)

## Setup
1. Read `.claude/launch.json` (entries `ai` :4000, `dev` :5173).
2. Not started: worktree has no dependencies installed and no `apps/*/.env` (Supabase auth needs them).
Setup notes: BLOCKED, see warning.

## Steps to reproduce (from the ticket, not run by me)
1. Sign in as a user who has projects (screenshot: "Grab", "Testing app").
2. Open `http://localhost:5173/` with no `?thread=` in the URL.

Reproduced: not observed (screenshot shows it).

## Expected
No chat UI until a project is chosen. The main pane shows a dropdown listing the user's projects; picking one opens a new chat in that project.

## Actual
Header "New thread" and the welcome screen "How can I help with your release notes?" with the composer show at once, although the user clicked no project's "+" (new chat).

## Evidence
Screenshot from the ticket (sidebar projects Grab and Testing app, main pane = welcome screen + composer).

## Suspected area
Failing step: 2
Files:
```tsx
// apps/web/src/App.tsx:56-59
const isProjectResolved =
  !isProjectsLoading && !isThreadsLoading && activeProject !== undefined && (...);
// apps/web/src/App.tsx:90
{hasNoProject || !isProjectResolved ? null : <Outlet />}
// apps/web/src/hooks/use-active-project.ts:19-20
const activeProject =
  projects?.find((project) => project.id === storedId) ?? projects?.at(0);
```
Why: read in code, not run. `activeProject` falls back to the first project, so `isProjectResolved` is true with no thread open and `<Outlet />` (the chat, which shows `WelcomeScreen`) mounts and sends `X-Project-Id` of a project the user never picked. This is a suspicion, not a proven root cause.

## Questions for the reporter
1. Should the project dropdown show only when no thread is open (URL without `?thread=`), also after a reload? Assumption: yes.
2. Should the last-used project be preselected in the dropdown? Assumption: no, user must pick (ticket says "chọn project để chat").
3. After picking a project, should it start a new chat at once (same as the "+" next to the project)? Assumption: yes.
