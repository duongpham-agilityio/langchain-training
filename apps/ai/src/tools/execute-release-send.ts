import { tool } from "langchain";
import type { Pool } from "pg";
import type { Release } from "@training/contracts";

// Constants
import {
  EXECUTE_SCHEDULE_SEND_DESCRIPTION,
  EXECUTE_SLACK_PUBLISH_DESCRIPTION,
  PROJECT_REQUIRED_MESSAGE,
  RELEASE_SEND_MESSAGES,
  TOOL_NAMES,
} from "@/constants";

// Db
import { findReleaseId, insertScheduledSend, saveReleaseHistory } from "@/db";

// Schemas
import { ScheduleSendToolInputSchema, SlackPublishToolInputSchema } from "@/schemas";

// Services
import { sendReleaseToSlack } from "@/services";

// Utils
import { buildSlackMessage, formatScheduledTime, resolveScheduleRequest } from "@/utils";

// Context
import { readAgentContext } from "@/agent/context";

/** The verified user and project of the run, or the fixed refusal text. */
const readOwner = (runtime: Parameters<typeof readAgentContext>[0]) => {
  const context = readAgentContext(runtime);
  if (!context?.userId) return { error: RELEASE_SEND_MESSAGES.NOT_SIGNED_IN } as const;
  // The project comes from the verified run context, never from the model's arguments.
  if (!context.projectId) return { error: PROJECT_REQUIRED_MESSAGE } as const;
  return { context, userId: context.userId, projectId: context.projectId } as const;
};

/** An unsaved draft is saved first, so the send always has a History record to attach to. */
const findOrSaveRelease = async (pool: Pool, userId: string, projectId: string, release: Release) =>
  (await findReleaseId(pool, userId, projectId, release)) ??
  (await saveReleaseHistory(pool, userId, projectId, { release })).id;

/**
 * The server half of the Slack approval: the card (frontend human-in-the-loop tool) only answers "approved", this
 * tool sends. `createApprovalGateMiddleware` refuses a call that has no matching approval in the history.
 */
export const createExecuteSlackPublish = (pool: Pool) =>
  tool(
    async ({ release }, runtime) => {
      const owner = readOwner(runtime);
      if ("error" in owner) return owner.error;
      const releaseId = await findOrSaveRelease(pool, owner.userId, owner.projectId, release);
      const result = await sendReleaseToSlack(pool, owner.userId, releaseId);
      return result.ok ? RELEASE_SEND_MESSAGES.SLACK_PUBLISHED : result.error;
    },
    {
      name: TOOL_NAMES.executeSlackPublish,
      description: EXECUTE_SLACK_PUBLISH_DESCRIPTION,
      schema: SlackPublishToolInputSchema,
    },
  );

/** The server half of the schedule approval. The time is checked here: the approval may have taken long enough to pass it. */
export const createExecuteScheduleSend = (pool: Pool) =>
  tool(
    async ({ release, localDateTime }, runtime) => {
      const owner = readOwner(runtime);
      if ("error" in owner) return owner.error;
      const { timeZone } = owner.context;
      const request = resolveScheduleRequest(localDateTime, timeZone);
      if (!request.ok) return request.error;
      const built = buildSlackMessage(release);
      if (!built.ok) return built.error;

      const releaseId = await findOrSaveRelease(pool, owner.userId, owner.projectId, release);
      await insertScheduledSend(pool, {
        ownerId: owner.userId,
        releaseId,
        content: built.message.content,
        runAt: request.runAt,
        timeZone,
      });
      return `Scheduled for ${formatScheduledTime(request.runAt, timeZone)}.`;
    },
    {
      name: TOOL_NAMES.executeScheduleSend,
      description: EXECUTE_SCHEDULE_SEND_DESCRIPTION,
      schema: ScheduleSendToolInputSchema,
    },
  );
