import type { Metadata } from "next";
import { ResumeLibrary, type LibraryResume } from "@/components/resumes/resume-library";
import { getWorkspace } from "@/server/workspace";

export const metadata: Metadata = { title: "Resume Library | Off Campus" };

export default async function ResumeLibraryPage() {
  const workspace = await getWorkspace();
  if (!workspace) return null;
  const { client, user } = workspace;
  const { data, error } = await client.from("resumes")
    .select("id,label,category,current_version_id,revision,versions:resume_versions!resume_versions_user_id_resume_id_fkey(id,version_no,size_bytes,created_at,filename,parse_state,extracted_text)")
    .eq("user_id", user.id).is("archived_at", null).order("updated_at", { ascending: false }).returns<LibraryResume[]>();
  if (error) return <p role="alert" className="text-body-sm">Couldn’t load your résumé library. Refresh to try again.</p>;
  return <ResumeLibrary files={data ?? []} />;
}
