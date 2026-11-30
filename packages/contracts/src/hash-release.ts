import { type Release, ReleaseSchema } from "./release";

/**
 * SHA-256 hex of the release object. Parsing first fixes the key order, so the same release always gives the
 * same hash, whatever format it is rendered in. Web Crypto (Node 22 and browsers) instead of `node:crypto`, so
 * the server and the browser compute the same value; it is async because `subtle.digest` is. The browser needs
 * a secure context (https or localhost) for `crypto.subtle`.
 */
export const hashRelease = async (release: Release): Promise<string> => {
  const bytes = new TextEncoder().encode(JSON.stringify(ReleaseSchema.parse(release)));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
};
