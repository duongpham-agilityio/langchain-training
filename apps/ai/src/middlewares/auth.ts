import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createMiddleware } from "hono/factory";

// Constants
import { BEARER_PREFIX } from "@/constants";

export type AuthEnv = { Variables: { userId: string } };

/** Verifies the `Authorization: Bearer` header with Supabase; null for a missing or invalid token. */
export const resolveUserFromAuthHeader = async (
  supabase: SupabaseClient,
  header: string | null | undefined,
): Promise<User | null> => {
  const token = header?.startsWith(BEARER_PREFIX) ? header.slice(BEARER_PREFIX.length).trim() : "";
  if (!token) return null;

  const { data, error } = await supabase.auth.getUser(token);
  return error || !data.user ? null : data.user;
};

/**
 * Verifies the Supabase access token and exposes the owner as `c.get("userId")`.
 * Missing and invalid tokens get the same 401 body so callers learn nothing about why.
 */
export const createRequireAuth = (supabase: SupabaseClient) =>
  createMiddleware<AuthEnv>(async (c, next) => {
    // Preflight requests never carry Authorization; the CORS middleware answers them.
    if (c.req.method === "OPTIONS") return next();

    const user = await resolveUserFromAuthHeader(supabase, c.req.header("Authorization"));
    if (!user) return c.json({ error: "Unauthorized" }, 401);

    c.set("userId", user.id);
    return next();
  });
