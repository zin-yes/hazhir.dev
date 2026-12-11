// Shared by the browser app and the server, so it must stay free of server-only imports.

// Midnight starting Dec 12 2026 in Stockholm (UTC+1 in winter). After this the form is gone for good.
export const COMPLIMENT_JAR_CLOSES_AT = new Date("2026-12-12T00:00:00+01:00");

export const COMPLIMENT_JAR_RECIPIENT_NAME = "Sai";

export const COMPLIMENT_JAR_OWNER_EMAIL = "hey@hazhir.dev";

export const COMPLIMENT_JAR_SUGGESTED_NOTES_PER_PERSON = 3;

export const AUTHOR_NAME_MAX_LENGTH = 60;
export const MESSAGE_MIN_LENGTH = 3;
export const MESSAGE_MAX_LENGTH = 500;

// Stops a runaway script from filling the database through the public form.
export const COMPLIMENT_JAR_MAX_TOTAL_NOTES = 2000;

export function isComplimentJarOpen(now: Date = new Date()): boolean {
  return now.getTime() < COMPLIMENT_JAR_CLOSES_AT.getTime();
}
