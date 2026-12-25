import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Draft, Recipient, ResumeOption } from "@/shared/studio";

export const recipientFields = "id,full_name,email,title,company_name,suppressed,verification_state";
export const draftFields = "id,contact_id,resume_id,version_id,subject,body,objective,tone,instructions,reviewed_at,reviewed_email,revision";

export function loadDrafts(client: SupabaseClient, owner: string) {
  return client.from("outreach_drafts")
    .select(`${draftFields},recipient:contacts(${recipientFields}),attachment:resume_versions(id,filename,version_no)`)
    .eq("user_id", owner).order("updated_at", { ascending: false }).limit(250).returns<Draft[]>();
}

export function loadResumeOptions(client: SupabaseClient, owner: string) {
  return client.from("resumes").select("id,label,current:resume_versions!resumes_own_current_version(id,filename,version_no)")
    .eq("user_id", owner).is("archived_at", null).order("label").returns<ResumeOption[]>();
}

export function loadRecipients(client: SupabaseClient, owner: string, query = "") {
  let request = client.from("contacts").select(recipientFields).eq("user_id", owner);
  if (query) request = request.ilike("search_text", `%${query.replace(/[\\%_*]/g, "\\$&")}%`);
  return request.order("created_at", { ascending: false }).limit(60).returns<Recipient[]>();
}
