import "server-only";

import type { SendAttempt } from "@/shared/sending";

export function displaySendAttempts(history: SendAttempt[]) {
  const twoMinutesAgo = Date.now() - 120000;
  return history.map(attempt => attempt.status === "sending" && Date.parse(attempt.created_at) < twoMinutesAgo
    ? { ...attempt, status: "uncertain" as const, detail: "No final outcome was recorded. Check Gmail Sent." }
    : attempt);
}
