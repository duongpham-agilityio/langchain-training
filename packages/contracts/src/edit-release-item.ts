import { hashRelease } from "./hash-release";
import { OPENING_LINE_ITEM_ID, type EditReleaseItemToolInput, type Release } from "./release";
import { buildReleaseResultForFormat, isReleaseFormat, type ReleasePreviewResult } from "./release-preview";

/** Description of the `editReleaseItem` frontend tool; the model sees it from the client's definition. */
export const EDIT_RELEASE_ITEM_DESCRIPTION =
  "Replace the description of one item (the opening line or one change) of the release notes draft. The user is asked to accept or reject the old and the new sentence before it runs. Only the description changes; type and breaking stay.";

/** Shown on the approval card for `editReleaseItem`. */
export const EDIT_APPROVAL_DESCRIPTION = "Replace this sentence in the release notes?";

export const EDIT_RELEASE_ITEM_MESSAGES = {
  STALE_DRAFT:
    "This edit was made against an older draft, so nothing was changed. Ask again from the draft that is on screen.",
  UNKNOWN_ITEM: (itemId: string) => `There is no item "${itemId}" in this draft, so nothing was changed.`,
  REJECTED: "The user rejected this edit. Nothing was changed.",
} as const;

export type ApplyReleaseEditResult =
  | { ok: true; release: Release; previous: string }
  | { ok: false; error: string };

/**
 * Replaces the description of one item (`openingLine` or a change id) and nothing else: `type`,
 * `breaking`, `refs`, ids and date stay as they are.
 */
export const applyReleaseEdit = (release: Release, itemId: string, description: string): ApplyReleaseEditResult => {
  if (itemId === OPENING_LINE_ITEM_ID) {
    return { ok: true, release: { ...release, openingLine: description }, previous: release.openingLine };
  }
  const target = release.changes.find((change) => change.id === itemId);
  if (!target) return { ok: false, error: EDIT_RELEASE_ITEM_MESSAGES.UNKNOWN_ITEM(itemId) };
  return {
    ok: true,
    release: {
      ...release,
      changes: release.changes.map((change) => (change.id === itemId ? { ...change, description } : change)),
    },
    previous: target.description,
  };
};

/**
 * The edit was requested against `release`/`requestHash`. It is refused when that hash is not the
 * hash of that release, or (when the app told us which draft is on screen) not the on-screen draft's.
 */
export const checkEditHash = async (
  requestHash: string,
  release: Release,
  currentHash?: string,
): Promise<{ ok: true } | { ok: false; error: string }> =>
  requestHash === (await hashRelease(release)) && (currentHash === undefined || requestHash === currentHash)
    ? { ok: true }
    : { ok: false, error: EDIT_RELEASE_ITEM_MESSAGES.STALE_DRAFT };

/**
 * What the browser does when the user accepts an edit: check the hash against the draft on screen, change that one
 * item, and answer with the new draft in the exact shape of the preview tool (in the format on screen, markdown
 * when there is none). `{ ok: false, error }` for a stale draft or an unknown item. Nothing is saved.
 */
export const buildEditReleaseItemResult = async (
  { itemId, description, release, hash }: EditReleaseItemToolInput,
  draft?: { hash: string; format: string },
): Promise<ReleasePreviewResult> => {
  const hashCheck = await checkEditHash(hash, release, draft?.hash);
  if (!hashCheck.ok) return { ok: false, error: hashCheck.error };

  const edited = applyReleaseEdit(release, itemId, description);
  if (!edited.ok) return { ok: false, error: edited.error };

  const format = draft && isReleaseFormat(draft.format) ? draft.format : "markdown";
  return buildReleaseResultForFormat(edited.release, format);
};
