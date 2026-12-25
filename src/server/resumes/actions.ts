"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { resumeCategories } from "@/shared/onboarding";
import { verifiedOnboardingAccount } from "@/server/onboarding/data";

export async function editResume(input: { id: string; revision: number; label?: string; category?: string; restore?: string; archive?: boolean }) {
  const parsed = z.object({ id: z.uuid(), revision: z.number().int().positive(),
    label: z.string().trim().min(1).max(160).optional(), category: z.enum(resumeCategoriesKeys).optional(),
    restore: z.uuid().optional(), archive: z.boolean().optional(),
  }).safeParse(input);
  if (!parsed.success) return "Check the résumé details and try again.";
  const account = await verifiedOnboardingAccount(true);
  if (!account) return "Sign in to edit your résumé.";
  const { id, revision, label, category, restore, archive } = parsed.data;
  const now = new Date().toISOString();
  const { data, error } = await account.client.from("resumes").update({
    label, category, current_version_id: restore, archived_at: archive ? now : undefined, revision: revision + 1, updated_at: now,
  }).eq("id", id).eq("user_id", account.user.id).eq("revision", revision).is("archived_at", null).select("id").maybeSingle();
  if (error || !data) return "The résumé couldn’t be updated. Refresh and try again.";
  revalidatePath("/app/resumes");
  revalidatePath("/app");
  return null;
}

const resumeCategoriesKeys = Object.keys(resumeCategories) as (keyof typeof resumeCategories)[];

export async function previewPdf(resumeId: string, versionId: string) {
  if (!z.uuid().safeParse(resumeId).success || !z.uuid().safeParse(versionId).success) return null;
  const account = await verifiedOnboardingAccount();
  if (!account) return null;
  const { client, user } = account;
  const result = await client.from("resumes").select("id").eq("id", resumeId).eq("user_id", user.id).is("archived_at", null).maybeSingle();
  if (!result.data) return null;
  const version = await client.from("resume_versions").select("storage_path").eq("id", versionId).eq("resume_id", resumeId)
    .eq("user_id", user.id).maybeSingle();
  if (!version.data) return null;
  const { data } = await client.storage.from("resumes").createSignedUrl(version.data.storage_path, 120);
  return data?.signedUrl ?? null;
}
