import { createMiddleware } from "hono/factory";

// Constants
import {
  PROJECT_ID_HEADER,
  PROJECT_NOT_FOUND_MESSAGE,
  RUN_PROJECT_ID_HEADER,
  RUN_TIME_ZONE_HEADER,
  RUN_USER_ID_HEADER,
  THREAD_ACCESS_DENIED_MESSAGE,
  TIME_ZONE_HEADER,
  UNAUTHORIZED_MESSAGE,
} from "@/constants";

// Utils
import { resolveTimeZone, type ProjectGate, type ThreadGate } from "@/utils";

import type { AuthEnv } from "./auth";

/** The verified who/where of a run, as `chainFn` reads it from the forwarded headers. */
export type RunContextHeaders = { userId: string; projectId: string; timeZone: string };

/**
 * Reads the run context the middleware injected. Null when a header is missing, so a run that bypassed the
 * middleware is refused instead of running without an owner.
 */
export const readRunContextHeaders = (headers: Record<string, string>): RunContextHeaders | null => {
  const userId = headers[RUN_USER_ID_HEADER];
  const projectId = headers[RUN_PROJECT_ID_HEADER];
  if (!userId || !projectId) return null;
  return { userId, projectId, timeZone: resolveTimeZone(headers[RUN_TIME_ZONE_HEADER]) };
};

/**
 * `identifyUser` for `CopilotRuntime`: scopes every runtime thread operation to the caller the run-context
 * middleware verified. Reads the server-written `x-user-id` header (always overwritten there, never the client's);
 * throws when it is missing, so a request that bypassed the middleware is refused. `name` is the id (the email is
 * not on the request).
 */
export const identifyUserFromRequest = async (request: Request): Promise<{ id: string; name: string }> => {
  const id = request.headers.get(RUN_USER_ID_HEADER);
  if (!id) throw new Error(UNAUTHORIZED_MESSAGE);
  return { id, name: id };
};

/**
 * The `threadId` of a run or connect request (both carry the AG-UI input as the JSON body), read from a clone so
 * the runtime still reads the original. Null for every other request (no body, not JSON, no string `threadId`):
 * the runtime answers those itself.
 */
const readBodyThreadId = async (request: Request): Promise<string | null> => {
  if (request.method !== "POST") return null;
  try {
    const body: unknown = await request.clone().json();
    const threadId = (body as { threadId?: unknown } | null)?.threadId;
    return typeof threadId === "string" && threadId !== "" ? threadId : null;
  } catch {
    return null;
  }
};

/**
 * Runs after `requireAuth` on the runtime path. Verifies `X-Project-Id` for the user (404 before the runtime
 * runs) and, when the body names a thread, that the thread is usable (no row yet, or this user's in this
 * project; 404 otherwise), then replaces the request with a copy whose headers carry the verified user, project and time zone.
 * The three names are always overwritten, so a value the client sent never reaches the agent.
 */
export const createRunContext = (projects: ProjectGate, threads: ThreadGate) =>
  createMiddleware<AuthEnv>(async (c, next) => {
    // Preflight requests carry no session; the CORS middleware answers them.
    if (c.req.method === "OPTIONS") return next();

    const userId = c.get("userId");
    const projectId = c.req.header(PROJECT_ID_HEADER)?.trim() ?? "";
    // The web fetches `info` (a GET) on page load, before the active project is known; it runs no agent. A GET
    // with no project header passes without one (the header is dropped below), so the runtime still connects.
    const withoutProject = projectId === "" && c.req.method === "GET";
    // The header is only a claim until the owner check passes (the gate also rejects a non-uuid).
    if (!withoutProject && (!projectId || !(await projects(userId, projectId)))) {
      return c.json({ error: PROJECT_NOT_FOUND_MESSAGE }, 404);
    }

    // The thread comes after the project, so the thread check runs against a project that belongs to the user.
    const threadId = await readBodyThreadId(c.req.raw);
    if (threadId && !(await threads.canUse(userId, projectId, threadId))) {
      return c.json({ error: THREAD_ACCESS_DENIED_MESSAGE }, 404);
    }

    const headers = new Headers(c.req.raw.headers);
    headers.set(RUN_USER_ID_HEADER, userId);
    if (withoutProject) headers.delete(RUN_PROJECT_ID_HEADER);
    else headers.set(RUN_PROJECT_ID_HEADER, projectId);
    headers.set(RUN_TIME_ZONE_HEADER, resolveTimeZone(c.req.header(TIME_ZONE_HEADER)));
    // A copy that keeps method, url and body; the original request is not read again.
    c.req.raw = new Request(c.req.raw, { headers });
    return next();
  });
