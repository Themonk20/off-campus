import "server-only";

import { z } from "zod";
import type { GmailConfig } from "./config";
import { googleToken, openToken } from "./google";
import { gmailMessage, mailbox } from "./mime";

const jobSchema = z.object({
  id: z.uuid(), attempt_id: z.uuid(), user_id: z.uuid(), sender: z.string(), recipient: z.string(),
  subject: z.string(), body: z.string(), storage_path: z.string().nullable(), filename: z.string().nullable(),
  refresh_token: z.string(),
});
type Job = z.infer<typeof jobSchema>;

export async function processQueuedEmail(config: GmailConfig) {
  const configured = Number(process.env.DAILY_SEND_LIMIT ?? 10);
  const limit = Number.isSafeInteger(configured) && configured > 0 ? Math.min(configured, 100) : 10;
  const result = await config.admin.rpc("claim_next_outreach", { p_limit: limit });
  if (result.error) throw new Error("Could not claim a queued email.");
  if (!result.data) return false;
  if (result.data.skipped === true) return true;

  const job = jobSchema.parse(result.data);
  const outcome = await submitQueuedEmail(config, job);
  const saved = await config.admin.rpc("finish_queued_outreach", {
    p_job: job.id, p_attempt: job.attempt_id, p_status: outcome.status,
    p_detail: outcome.detail, p_gmail_id: outcome.gmailId ?? null,
  });
  if (saved.error || saved.data !== true) throw new Error("Could not record a queued email outcome.");
  return true;
}

async function submitQueuedEmail(config: GmailConfig, job: Job): Promise<{
  status: "failed" | "sent" | "uncertain"; detail: string; gmailId?: string;
}> {
  const failed = (detail: string) => ({ status: "failed" as const, detail });
  const uncertain = (detail: string) => ({ status: "uncertain" as const, detail });
  if (!mailbox(job.recipient) || !mailbox(job.sender)) return failed("Check the sender and recipient email addresses.");

  let raw: string;
  let token: string;
  try {
    let attachment: { filename: string; pdf: Buffer } | undefined;
    if (job.storage_path && job.filename) {
      const file = await config.admin.storage.from("resumes").download(job.storage_path);
      if (file.error || !file.data) return failed("The approved résumé PDF could not be downloaded.");
      if (file.data.size > 10 * 1024 * 1024) return failed("The résumé exceeds the 10 MB attachment limit.");
      attachment = { filename: job.filename, pdf: Buffer.from(await file.data.arrayBuffer()) };
    }
    raw = gmailMessage(job.sender, job.recipient, job.subject, job.body, attachment);
    const grant = await googleToken(config, {
      refresh_token: openToken(job.refresh_token, config.key, job.user_id), grant_type: "refresh_token",
    });
    if (!grant?.access_token) return failed("Gmail authorization expired or was revoked. Reconnect Gmail.");
    token = grant.access_token;
  } catch {
    return failed("The message could not be prepared. Check Gmail and the résumé.");
  }

  const begun = await config.admin.rpc("begin_queued_outreach", { p_job: job.id, p_attempt: job.attempt_id });
  if (begun.error || begun.data !== true) return failed("The draft, attachment, or Gmail account changed before submission.");

  try {
    const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ raw }),
      redirect: "error", signal: AbortSignal.timeout(20000),
    });
    if (response.status >= 500 || response.status === 408) return uncertain("Gmail did not confirm the send. Check Gmail Sent.");
    if (!response.ok) {
      const detail = response.status === 429 ? "Gmail rate limit reached. Try again later." :
        response.status === 401 || response.status === 403 ? "Gmail rejected the send. Check account permissions or reconnect." :
          `Gmail rejected the message (HTTP ${response.status}).`;
      return failed(detail);
    }
    const message = await response.json();
    if (typeof message.id !== "string" || !message.id) return uncertain("Gmail did not return a message ID. Check Gmail Sent.");
    return { status: "sent", detail: "Accepted by Gmail.", gmailId: message.id };
  } catch {
    return uncertain("The request lost contact with Gmail. Check Gmail Sent before trying again.");
  }
}
