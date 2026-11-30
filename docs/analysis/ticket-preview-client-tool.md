# Ticket preview-client-tool: Move release preview render to a CopilotKit client tool and use the stock LangChain AG-UI agent

## What it asks
Refactor: render the release preview in the browser with a CopilotKit client tool (`useFrontendTool`) instead of the server tool `renderReleaseNotesPreview`, hide the custom AG-UI agent code in `apps/ai/src/agui/index.ts`, then use the ready-made `@ag-ui/langchain` agent.
Done when: not stated

## What's ambiguous
- "hide the custom AG-UI agent code" and "then use the ready-made AG-UI for LangChain": `ReleaseNotesAguiAgent` does more than forward `TOOL_CALL_RESULT`. It maps `__interrupt__` to an AG-UI interrupt and `input.resume` to `Command` (Slack, email, schedule and edit approvals), runs the auth, project, thread and prompt-injection gates before the graph, passes `draftContext`, trims history, and schedules titles and evaluations. `@ag-ui/langchain` 0.0.4 (`chainFn`) emits only message chunks: no tool results, no interrupts (`docs/spikes/migration-spike.md`). Moving only the preview tool does not remove any of this.
- "hide": hide behind another module, or delete? Not stated.
- Other server tools whose result the web renders (`editReleaseItem`, `showChangelogAnswer`) also rely on `TOOL_CALL_RESULT`. The ticket names only the preview tool, so it is unclear whether they move too.
- The four approval tools use `humanInTheLoopMiddleware`. Without the custom agent they have no interrupt path, so they would have to become frontend tools with `useHumanInTheLoop` (spike path A). Not mentioned in the ticket.
- The server tool today reads the verified project and time zone from the run context, fills the date, and returns the SHA-256 `hash` that `checkEditHash` trusts. A client tool runs in the browser, so `renderRelease`, `renderReleaseEmail` and `hashRelease` (`node:crypto`) must move to `@training/contracts` and the hash must stay identical on both sides.
- A client tool needs one more model call (the browser runs the handler, then the agent reruns with the result). Ticket 173 is about cutting turn time. Not mentioned.
- The stock bridge rejects `.nullish()` and `.nullable()` in tool schemas (`Invalid JSON schema`) and reads only `tool_call_chunks[0]`, so parallel tool calls break.

## First step
Run a throwaway spike on this branch: wire `@ag-ui/langchain` `LangChainAgent` (with `chainFn` calling the existing `createAgent`) next to the current agent and check, with one approval tool and one server tool result, which of the current behaviours it can keep. The result decides the scope before any real change.

## Clarifying questions
1. Must the four approval flows (Slack, email, schedule, edit) keep working with `humanInTheLoopMiddleware` and the Postgres checkpointer?
   Default assumption: yes. If the stock agent cannot do it, the ticket stops and reports that, instead of rewriting approvals as frontend tools. Correct?
   Answer: _(pending)_

2. Should `editReleaseItem` and `showChangelogAnswer` also stop being server tools, or stay server tools?
   Default assumption: they stay server tools; only `renderReleaseNotesPreview` moves. Correct?
   Answer: _(pending)_

3. If the stock agent cannot forward `TOOL_CALL_RESULT` for those server tools, is it acceptable to keep a small custom agent just for that?
   Default assumption: yes, keep the smallest custom agent that works and delete the rest. Correct?
   Answer: _(pending)_

4. Where should the gates (auth, project, thread, prompt-injection guard), titles and evaluations live if the custom agent goes?
   Default assumption: inside the `chainFn` of the stock agent, same order and same refusals. Correct?
   Answer: _(pending)_

5. Is one extra model call per preview acceptable given ticket 173 (turn time)?
   Default assumption: no, it is only acceptable if p50 stays at or below the 173 target. Correct?
   Answer: _(pending)_

6. Is "hide" a delete of `agui/index.ts`, or only moving it out of the main path?
   Default assumption: delete what is no longer used; keep nothing as dead code. Correct?
   Answer: _(pending)_
