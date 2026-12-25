"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getWorkspace } from "@/server/workspace";
import { outcomes, type OutreachOutcome } from "@/shared/outreach";

const updateSchema = z.object({
  id: z.uuid(),
  outcome: z.enum(Object.keys(outcomes) as OutreachOutcome[]).nullable(),
  followUp: z.iso.date().nullable(),
  previousOutcome: z.enum(Object.keys(outcomes) as OutreachOutcome[]).nullable(),
  previousFollowUp: z.iso.date().nullable(),
});

export async function saveOutreach(input: unknown) {
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return { error: "Check the outcome and follow-up date." };
  const workspace = await getWorkspace();
  if (!workspace) return { error: "Couldn’t access your workspace." };
  const { id, outcome, followUp, previousOutcome, previousFollowUp } = parsed.data;
  let query = workspace.client.from("outreach_send_attempts").update({ outcome, follow_up_on: followUp })
    .eq("user_id", workspace.user.id).eq("id", id).eq("status", "sent");
  query = previousOutcome === null ? query.is("outcome", null) : query.eq("outcome", previousOutcome);
  query = previousFollowUp === null ? query.is("follow_up_on", null) : query.eq("follow_up_on", previousFollowUp);
  const result = await query.select("id").maybeSingle();
  if (result.error || !result.data) return { error: "Couldn’t save. Refresh the tracker and try again." };
  revalidatePath("/app/outreach");
  return { saved: true };
}
