/** Resend's shared test sender; works without a verified domain. */
export const DEFAULT_EMAIL_FROM = "onboarding@resend.dev";

/** Messages never contain the recipient address. */
export const EMAIL_ERROR_MESSAGES = {
  INVALID_RECIPIENT: "The recipient address is missing or invalid, so the email was not sent.",
  MISSING_API_KEY:
    "Email is not set up: RESEND_API_KEY is missing on the server, so the email was not sent.",
  RELEASE_NOT_FOUND: "Release not found, so the email was not sent.",
  SEND_FAILED: "The email provider could not send the email.",
} as const;
