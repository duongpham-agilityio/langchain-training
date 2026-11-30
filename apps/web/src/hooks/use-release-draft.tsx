import { useEffect, useRef } from 'react';
import {
  ToolCallStatus,
  useFrontendTool,
  useHumanInTheLoop,
} from '@copilotkit/react-core/v2';
import { useReleaseWorkspaceStore } from '@/store/release-workspace-store.ts';
import {
  EMPTY_DRAFT_THREAD_STATE,
  getDraftOnScreen,
  type SelectedDraft,
} from '@/store/draft-slice.ts';
import { findItemDescription } from '@/lib/release-notes/find-item-description.ts';
import EditApprovalCard from '@/components/chat/EditApprovalCard.tsx';
import {
  useReleaseDraftView,
  type ReleaseDraftView,
} from '@/hooks/use-release-draft-view.ts';
import { formatReleaseDateDisplay } from '@/lib/release-notes/release-title.ts';
import { useActiveProject } from '@/hooks/use-active-project.ts';
import { useThreadSession } from '@/hooks/use-thread-session.ts';
import { getBrowserTimeZone } from '@/lib/time-zone.ts';
import { useIsLatestToolCall } from '@/hooks/use-is-latest-tool-call.ts';
import ToolErrorCard from '@/components/chat/ToolErrorCard.tsx';
import ReleaseDraftCard from '@/components/release-notes/ReleaseDraftCard.tsx';
import {
  buildChangelogAnswerResult,
  buildEditReleaseItemResult,
  buildReleasePreviewResult,
  EDIT_RELEASE_ITEM_DESCRIPTION,
  EDIT_RELEASE_ITEM_MESSAGES,
  EditReleaseItemToolInputSchema,
  RELEASE_COPILOT_AGENT_ID,
  RELEASE_NOTES_PREVIEW_DESCRIPTION,
  ReleaseNotesPreviewInputSchema,
  SHOW_CHANGELOG_ANSWER_DESCRIPTION,
  ShowChangelogAnswerInputSchema,
  TOOL_NAMES,
} from '@training/contracts';
import ToolRefusalCard from '@/components/chat/ToolRefusalCard.tsx';
import type { ReleaseNotesDraft } from '@/types/release-notes-draft.ts';
import {
  parseChangelogAnswerResult,
  parseEditReleaseItemResult,
  parseReleasePreviewResult,
} from '@/types/release-preview-result.ts';

const DRAFT_TOOL_NAMES = [
  TOOL_NAMES.renderReleaseNotesPreview,
  TOOL_NAMES.editReleaseItem,
  TOOL_NAMES.showChangelogAnswer,
] as const;

interface DraftToolCallProps {
  toolCallId: string;
  draft: ReleaseNotesDraft;
  isPreviewOpen: boolean;
  onSync: (draft: ReleaseNotesDraft) => void;
  onOpen: (selected: SelectedDraft | null) => void;
}

// Only the thread's newest renderReleaseNotesPreview call may write to the
// store — an older draft re-mounted by scrolling up must not overwrite the
// latest one in the Live Preview (see useIsLatestToolCall). Any card can still
// be OPENED: an older one becomes the store's `selected` draft, the newest one
// clears it. The card reads "Viewing" when it is the draft the panel shows.
const DraftToolCall = ({
  toolCallId,
  draft,
  isPreviewOpen,
  onSync,
  onOpen,
}: DraftToolCallProps) => {
  // An accepted edit (editReleaseItem) produces the next draft, so it counts as the latest too.
  const isLatest = useIsLatestToolCall(DRAFT_TOOL_NAMES, toolCallId);
  const { selectedToolCallId } = useReleaseDraftView();

  useEffect(() => {
    if (isLatest) {
      onSync(draft);
    }
  }, [isLatest, draft, onSync]);

  const isShown = selectedToolCallId
    ? selectedToolCallId === toolCallId
    : isLatest;

  return (
    <ReleaseDraftCard
      title={
        draft.release
          ? draft.releaseDate
            ? `Release notes · ${formatReleaseDateDisplay(draft.releaseDate)}`
            : 'Release notes'
          : (draft.title ?? 'Changelog answer')
      }
      subtitle={
        draft.renderError
          ? `${draft.label} · nothing to show`
          : draft.subject
            ? `${draft.label} · ${draft.subject}`
            : draft.label
      }
      isGenerating={false}
      isViewing={isShown && isPreviewOpen}
      onOpen={() => onOpen(isLatest ? null : { toolCallId, draft })}
    />
  );
};

// Owns the "Build release notes dynamic platform" domain end to end: registers
// the renderReleaseNotesPreview frontend tool (runs in the browser; the agent
// only gets its JSON result back) — SINGLE CALL SITE, see Task 9 —
// and returns the full draft view via useReleaseDraftView underneath. Any
// OTHER hook or component that only needs to read the draft/platform content
// must call useReleaseDraftView() instead of this one.
interface UseReleaseDraftOptions {
  isPreviewOpen: boolean;
  onOpenPreview: () => void;
}

export const useReleaseDraft = ({
  isPreviewOpen,
  onOpenPreview,
}: UseReleaseDraftOptions): ReleaseDraftView => {
  const { threadId } = useThreadSession();
  const threadIdRef = useRef(threadId);
  useEffect(() => {
    threadIdRef.current = threadId;
  }, [threadId]);

  // The handler reads the project at call time: it must be the one AppProviders
  // sends in X-Project-Id, which the server verified for this run.
  const { activeProject } = useActiveProject();
  const activeProjectIdRef = useRef(activeProject?.id);
  useEffect(() => {
    activeProjectIdRef.current = activeProject?.id;
  }, [activeProject?.id]);

  const view = useReleaseDraftView();
  const setDraft = useReleaseWorkspaceStore((state) => state.setDraft);
  const selectDraft = useReleaseWorkspaceStore((state) => state.selectDraft);

  const renderEditResult = (
    props: { status: string; toolCallId: string; result?: unknown },
    parse: typeof parseEditReleaseItemResult = parseEditReleaseItemResult,
  ) => {
    if (props.status !== 'complete') return <></>;
    const outcome = parse(props.result);
    if (outcome.kind === 'pending') return <></>;
    // A refused edit (outdated draft, unknown item) says so; nothing changed.
    if (outcome.kind === 'refused' || outcome.kind === 'failed') {
      return <ToolRefusalCard message={outcome.message} />;
    }
    if (outcome.kind === 'invalid') {
      return (
        <ToolErrorCard
          toolName={TOOL_NAMES.editReleaseItem}
          detail={outcome.detail}
        />
      );
    }
    return (
      <DraftToolCall
        toolCallId={props.toolCallId}
        draft={outcome.draft}
        isPreviewOpen={isPreviewOpen}
        onSync={(draft) => setDraft(threadIdRef.current, draft)}
        onOpen={(selected) => {
          selectDraft(threadIdRef.current, selected);
          onOpenPreview();
        }}
      />
    );
  };

  // The draft the Live Preview shows right now (the store, the same source the agent's draft context reads).
  const readDraftOnScreen = () =>
    getDraftOnScreen(
      useReleaseWorkspaceStore.getState().draftByThread[threadIdRef.current] ??
        EMPTY_DRAFT_THREAD_STATE,
    );

  // Edit approval (F-19) is human in the loop in the browser: the model's call shows the Before/After card,
  // Accept checks the hash against the draft on screen and answers with the new draft (the preview tool's result
  // shape), Reject answers with a refusal so the model stops. Nothing is saved.
  useHumanInTheLoop({
    name: TOOL_NAMES.editReleaseItem,
    description: EDIT_RELEASE_ITEM_DESCRIPTION,
    parameters: EditReleaseItemToolInputSchema,
    agentId: RELEASE_COPILOT_AGENT_ID,
    render: (props) => {
      if (props.status === ToolCallStatus.Complete) {
        return renderEditResult(props);
      }
      if (props.status !== ToolCallStatus.Executing) return <></>;
      const { args, respond } = props;
      return (
        <EditApprovalCard
          before={findItemDescription(args.release, args.itemId)}
          after={args.description}
          onAccept={async () => {
            const draft = readDraftOnScreen();
            const result = await buildEditReleaseItemResult(
              args,
              draft?.hash
                ? { hash: draft.hash, format: draft.platform }
                : undefined,
            );
            await respond(JSON.stringify(result));
          }}
          onReject={() =>
            respond(
              JSON.stringify({
                ok: false,
                error: EDIT_RELEASE_ITEM_MESSAGES.REJECTED,
              }),
            )
          }
        />
      );
    },
  });

  // A changelog answer (F-29) is Markdown for the Live Preview, not a release draft; it reuses the
  // edit result's card and sync (same outcome shapes).
  useFrontendTool({
    name: TOOL_NAMES.showChangelogAnswer,
    description: SHOW_CHANGELOG_ANSWER_DESCRIPTION,
    parameters: ShowChangelogAnswerInputSchema,
    agentId: RELEASE_COPILOT_AGENT_ID,
    handler: async (input) => JSON.stringify(buildChangelogAnswerResult(input)),
    render: (props) => renderEditResult(props, parseChangelogAnswerResult),
  });

  useFrontendTool({
    name: TOOL_NAMES.renderReleaseNotesPreview,
    description: RELEASE_NOTES_PREVIEW_DESCRIPTION,
    // Shared with the server prompt; the model sees this definition, not a server tool.
    parameters: ReleaseNotesPreviewInputSchema,
    agentId: RELEASE_COPILOT_AGENT_ID,
    // The result goes back to the agent as a JSON string (the shape
    // parseReleasePreviewResult reads), in the browser's time zone.
    handler: async (input) =>
      JSON.stringify(
        await buildReleasePreviewResult(input, {
          now: new Date(),
          timeZone: getBrowserTimeZone(),
          projectId: activeProjectIdRef.current,
        }),
      ),
    // The call's arguments (release input) are not shown; the card is built
    // from the tool's result.
    render: (props) => {
      // The preview must never stream: show nothing until the tool call has
      // its final result, so the card and Live Preview appear complete.
      if (props.status !== 'complete') {
        return <></>;
      }

      const outcome = parseReleasePreviewResult(props.result);

      if (outcome.kind === 'pending') {
        return <></>;
      }

      if (outcome.kind === 'failed') {
        return (
          <ToolRefusalCard
            message={`Release notes could not be built. ${outcome.message}`}
          />
        );
      }

      if (outcome.kind === 'invalid') {
        console.warn(
          '[useReleaseDraft] received invalid result',
          outcome.detail,
        );
        return (
          <ToolErrorCard
            toolName={TOOL_NAMES.renderReleaseNotesPreview}
            detail={outcome.detail}
          />
        );
      }

      if (outcome.kind === 'refused') {
        return <ToolRefusalCard message={outcome.message} />;
      }

      return (
        <DraftToolCall
          toolCallId={props.toolCallId}
          draft={outcome.draft}
          isPreviewOpen={isPreviewOpen}
          onSync={(draft) => setDraft(threadIdRef.current, draft)}
          onOpen={(selected) => {
            selectDraft(threadIdRef.current, selected);
            onOpenPreview();
          }}
        />
      );
    },
  });

  return view;
};
