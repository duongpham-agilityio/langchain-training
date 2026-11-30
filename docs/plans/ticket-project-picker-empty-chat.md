# Plan: Pick a project before the first chat opens

## Goal
Landing on the dashboard with no open thread must not show the empty chat. The main pane shows a project dropdown instead; choosing a project opens a new chat in it (same as the sidebar "+" next to the project).

## Assumptions
- Unconfirmed (bug report questions, defaults used): the picker shows whenever the dashboard has no open thread (no `?thread=`) and the user has not picked a project in this page visit, including after a reload; no project is preselected; picking a project starts a new chat at once.
- The bug was not reproduced by running (worktree has no deps/.env); the cause comes from reading code: `activeProject` falls back to the first project (`use-active-project.ts`), so `App.tsx` mounts the chat (`<Outlet />`) with a project nobody picked.
- `apps/web` has no test runner and `CLAUDE.md` forbids a new dependency without asking, so there is no failing-test step. Behaviour is checked by `pnpm build` (tsc) plus a manual preview. If a runner is wanted, that is a separate decision.
- The picker is local React state in `App`, not persisted: the stored `activeProjectId` stays as it is (it still feeds `X-Project-Id`), only the "chosen this visit" flag is new.
- No change to `contracts` or `apps/ai`.

## Steps
1. Code: project dropdown component.
   Files: `apps/web/src/components/project/ProjectPicker.tsx` (new) - Change: centered panel (heading like "Choose a project to chat in", short hint) with a dropdown listing the projects (reuse `components/common/DropdownMenu.tsx` / `WorkspaceSwitch.tsx` patterns and semantic tokens); props `projects`, `onSelect(projectId)`; arrow function, default export, local `interface ProjectPickerProps`.
2. Code: gate the chat behind the choice.
   Files: `apps/web/src/App.tsx` - Change: add `hasChosenProject` state. Wrap `startNewChatInProject` so it sets the flag, then calls the hook (used by both the sidebar "+" and the picker). Show `ProjectPicker` instead of `<Outlet />` when the dashboard route is active, projects are loaded and non-empty, the thread is a draft (`isDraftThread` from `useThreadSession`, i.e. no explicit thread) and the flag is false. History and Changelog routes and an open thread (`?thread=`, `selectThread`) keep rendering `<Outlet />` unchanged. Keep the `hasNoProject` create-project gate first.
3. Code: header/state polish.
   Files: `apps/web/src/hooks/use-thread-session.ts` only if needed - Change: check that `startNewChat` (used elsewhere) does not bring back the picker or skip the choice; if it does, route it through the same flag. Update the Projects paragraph in `apps/web/CLAUDE.md` (picker shown until a project is chosen).

## Done check
- `pnpm test`, `pnpm lint`, `pnpm build` all exit 0
- Opening `/` with projects and no `?thread=` shows the dropdown, not "How can I help with your release notes?"; picking a project shows the welcome chat with that project active (`X-Project-Id` header); sidebar "+" and opening a thread from the sidebar or `?thread=` skip the picker; History/Changelog unaffected (checked in a preview)
- UI touched: `preview_start` the `storybook` config, no console errors, screenshot taken (no stories committed yet, so also check with the `dev` config)

## Deviations
- Step 2: besides `isDraftThread`, the picker condition also requires no `?thread=` in the URL (`useSearchParams`). Why: on a reload at `/?thread=<id>` the URL-sync effect applies the id one render after mount, so `isDraftThread` is briefly true and the picker would flash.
- Step 3: `use-thread-session.ts` not changed. `startNewChat` is only used by the History page buttons; it navigates to the dashboard, where the picker shows if no project was chosen this visit (and the chat directly if one was). No bypass of the choice.
- Done check (preview): the `storybook` config cannot start (no `apps/web/.storybook` exists in the repo, `MainFileMissingError`); only the `dev` config was used. Sign-in needs `.env` values that are absent, so the picker, "+" and thread flows were not exercised in the browser.
