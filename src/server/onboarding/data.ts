import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getAuthClient } from "@/server/auth/client";
import type { PreferenceDraft, ProfileDraft, ResumeDraft } from "@/shared/onboarding";

export async function verifiedOnboardingAccount(writeCookies = false) {
  const auth = await getAuthClient(writeCookies);
  if (!auth) return null;
  const { data: { user } } = await auth.client.auth.getUser();
  if (!user?.email || !user.email_confirmed_at) return null;
  return { ...auth, user: { id: user.id, email: user.email } };
}

export function getProfile(client: SupabaseClient, userId: string) {
  return client.from("profiles").select("full_name,professional_email,education,experience,graduation_year,resumes_reviewed_at,onboarding_completed_at")
    .eq("user_id", userId).maybeSingle<ProfileDraft>();
}

export function getPreferences(client: SupabaseClient, userId: string) {
  return client.from("career_preferences").select("target_roles,preferred_industries,preferred_locations,relocation")
    .eq("user_id", userId).maybeSingle<PreferenceDraft>();
}

export function getResumes(client: SupabaseClient, userId: string) {
  return client.from("resumes").select("id,label,category,created_at,current:resume_versions!resumes_own_current_version(size_bytes)")
    .eq("user_id", userId).is("archived_at", null).order("created_at").returns<ResumeDraft[]>();
}
