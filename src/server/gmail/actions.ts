"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getWorkspace } from "@/server/workspace";
import { gmailConfig } from "./config";
import { maxSendBatch } from "@/shared/sending";

const senderSchema = z.email().max(254);

export async function queueStudioEmails(input: unknown) {
  const parsed = z.object({
    batchId: z.uuid(),
    sender: senderSchema,
    drafts: z.array(z.object({ id: z.uuid(), revision: z.number().int().positive() })).min(1).max(maxSendBatch),
  }).safeParse(input);
  if (!parsed.success) return { error: "Select up to 20 approved drafts." };
  const workspace = await getWorkspace();
  const config = gmailConfig();
  if (!workspace || !config || !process.env.SEND_WORKER_SECRET) return { error: "Background sending is unavailable." };
  const { batchId, sender, drafts } = parsed.data;
  const result = await config.admin.rpc("enqueue_outreach", {
    p_user: workspace.user.id, p_batch: batchId, p_sender: sender, p_drafts: drafts,
  });
  if (result.error || result.data !== drafts.length) return { error: "Couldn’t queue the batch. Refresh to check for changed or already queued drafts." };
  revalidatePath("/app/studio/send");
  return { queued: result.data as number };
}

export async function retryStudioEmails(input: unknown) {
  const parsed = z.object({ sender: senderSchema, ids: z.array(z.uuid()).min(1).max(maxSendBatch) }).safeParse(input);
  if (!parsed.success) return { error: "Choose up to 20 failed emails to retry." };
  const workspace = await getWorkspace();
  const config = gmailConfig();
  if (!workspace || !config || !process.env.SEND_WORKER_SECRET) return { error: "Background sending is unavailable." };
  const result = await config.admin.rpc("retry_outreach", {
    p_user: workspace.user.id, p_sender: parsed.data.sender, p_ids: parsed.data.ids,
  });
  if (result.error || !result.data) return { error: "No emails could be retried. Check the sender and review any changed drafts." };
  revalidatePath("/app/studio/send");
  return { queued: result.data as number };
}

export async function cancelStudioBatch(input: unknown) {
  const parsed = z.uuid().safeParse(input);
  if (!parsed.success) return { error: "Choose a valid batch." };
  const workspace = await getWorkspace();
  const config = gmailConfig();
  if (!workspace || !config) return { error: "Couldn’t access the send queue." };
  const result = await config.admin.rpc("cancel_outreach_batch", {
    p_user: workspace.user.id, p_batch: parsed.data,
  });
  if (result.error || typeof result.data !== "number") return { error: "Couldn’t cancel the remaining emails. Refresh the queue and try again." };
  revalidatePath("/app/studio/send");
  return { cancelled: result.data };
}
