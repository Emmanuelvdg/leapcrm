// One call can reach a team without letting an app mail the whole workspace
// in one go.
export const APPLICATION_EMAIL_MAX_RECIPIENTS = 50;
export const APPLICATION_EMAIL_SUBJECT_MAX_LENGTH = 255;
export const APPLICATION_EMAIL_TEXT_MAX_LENGTH = 100_000;
export const APPLICATION_EMAIL_HTML_MAX_LENGTH = 200_000;

// Counted in recipients per workspace and app. Enough for reminder and digest
// traffic of a large team, while a compromised or buggy app cannot turn the
// server's sender, which also carries password resets, into a spam source
// that gets it blocklisted.
export const APPLICATION_EMAIL_RECIPIENT_THROTTLE_LIMIT = 500;
export const APPLICATION_EMAIL_RECIPIENT_THROTTLE_TTL_IN_MS = 3_600_000;

// Keeps the sender display name readable next to the server's own name.
export const APPLICATION_EMAIL_SENDER_NAME_MAX_LENGTH = 64;
