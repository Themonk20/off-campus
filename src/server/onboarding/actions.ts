"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { careerStages, onboardingHref, resumeCategories } from "@/shared/onboarding";
import { getPreferences, getProfile, verifiedOnboardingAccount } from "./data";

type FormResult = { error: string } | null;
const failed = { error: "We couldn’t save this step. Your existing progress is still available. Please try again." };
const resumeCategoryKeys = Object.keys(resumeCategories) as (keyof typeof resumeCategories)[];
const optionalText = (length: number) => z.string().trim().max(length);

async function requireAccount() {
  const account = await verifiedOnboardingAccount(true);
  if (!account) redirect("/login");
  return account;
}

export async function saveAbout(_previous: FormResult, form: FormData): Promise<FormResult> {
  const parsed = z.object({
    fullName: z.string().trim().min(1).max(120),
    professionalEmail: z.string().trim().max(254).pipe(z.email()),
    university: optionalText(160),
    graduationYear: z.union([z.literal(""), z.string().regex(/^(19\d{2}|20\d{2}|21\d{2}|2200)$/)]),
    careerStage: z.union([z.literal(""), z.enum(careerStages)]),
  }).safeParse(Object.fromEntries(form));

  if (!parsed.success) return { error: "Check your name, email address and optional profile details." };

  const { client, user } = await requireAccount();
  const values = parsed.data;
  const { error } = await client.from("profiles").upsert({
    user_id: user.id, account_email: user.email, full_name: values.fullName,
    professional_email: values.professionalEmail,
    education: values.university ? { institution: values.university } : null,
    experience: values.careerStage ? { stage: values.careerStage } : null,
    graduation_year: values.graduationYear ? Number(values.graduationYear) : null,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (error) return failed;
  redirect(onboardingHref("preferences"));
}

function uniqueValues(values: string[]) {
  const seen = new Set<string>();
  return values.map((value) => value.trim()).filter((value) => {
    const key = value.toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function savePreferences(_previous: FormResult, form: FormData): Promise<FormResult> {
  const parsed = z.object({
    roles: z.array(z.string().trim().min(1).max(64)).min(1).max(12),
    industries: optionalText(400),
    locations: optionalText(400),
    relocation: z.enum(["", "yes", "remote", "local"]),
  }).safeParse({
    roles: form.getAll("roles"),
    industries: form.get("industries"),
    locations: form.get("locations"),
    relocation: form.get("relocation") ?? "",
  });

  if (!parsed.success) return { error: "Choose at least one target role and check that the remaining preferences are within the field limits." };

  const { client, user } = await requireAccount();
  const { data: profile, error: profileError } = await getProfile(client, user.id);
  if (profileError) return failed;
  if (!profile) redirect(onboardingHref("about"));

  const values = parsed.data;
  const { error } = await client.from("career_preferences").upsert({
    user_id: user.id, target_roles: uniqueValues(values.roles),
    preferred_industries: uniqueValues(values.industries.split(",")),
    preferred_locations: uniqueValues(values.locations.split(",")),
    relocation: values.relocation || null,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (error) return failed;
  redirect(onboardingHref("resumes"));
}

export async function reviewResumes(_previous: FormResult, form: FormData): Promise<FormResult> {
  const { client, user } = await requireAccount();
  const { data: preferences, error: preferencesError } = await getPreferences(client, user.id);
  if (preferencesError) return failed;
  if (!preferences) redirect(onboardingHref("preferences"));

  if (form.get("intent") !== "skip") {
    const categories = z.array(z.object({ id: z.uuid(), category: z.enum(resumeCategoryKeys) }))
      .safeParse([...form].filter(([key]) => key.startsWith("category:")).map(([key, category]) => ({ id: key.slice(9), category })));
    if (!categories.success) return { error: "Choose a valid category for each résumé." };
    const writes = await Promise.all(categories.data.map(({ id, category }) => client.from("resumes")
      .update({ category, updated_at: new Date().toISOString() })
      .eq("user_id", user.id).eq("id", id).is("archived_at", null)));
    if (writes.some(({ error }) => error)) return { error: "Some categories couldn’t be saved. Check them and try again." };
  }

  const { error } = await client.from("profiles").update({ resumes_reviewed_at: new Date().toISOString() }).eq("user_id", user.id);
  if (error) return failed;
  redirect(onboardingHref("ready"));
}

export async function archiveOnboardingResume(id: string): Promise<FormResult> {
  if (!z.uuid().safeParse(id).success) return { error: "This résumé could not be found." };
  const { client, user } = await requireAccount();
  const now = new Date().toISOString();
  const { error } = await client.from("resumes").update({ archived_at: now, updated_at: now }).eq("id", id).eq("user_id", user.id).is("archived_at", null);
  if (error) return { error: "We couldn’t remove this résumé from setup. Please try again." };
  revalidatePath("/onboarding");
  return null;
}

export async function completeOnboarding(): Promise<FormResult> {
  const { client, user } = await requireAccount();
  const [profile, preferences] = await Promise.all([getProfile(client, user.id), getPreferences(client, user.id)]);
  if (profile.error || preferences.error) return failed;
  if (!profile.data) redirect(onboardingHref("about"));
  if (!preferences.data?.target_roles.length) redirect(onboardingHref("preferences"));
  if (!profile.data.resumes_reviewed_at) redirect(onboardingHref("resumes"));
  const { error } = await client.from("profiles").update({
    onboarding_completed_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }).eq("user_id", user.id).is("onboarding_completed_at", null);
  if (error) return failed;
  redirect("/app");
}
