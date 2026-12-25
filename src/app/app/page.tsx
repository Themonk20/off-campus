import type { Metadata } from "next";
import { WorkspaceOverview } from "@/components/workspace/overview";
import { recentContacts } from "@/server/contacts/data";
import { getWorkspace, getWorkspaceResumes } from "@/server/workspace";

export const metadata: Metadata = { title: "Workspace Overview | Off Campus" };

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ signout?: string }> }) {
  const workspace = await getWorkspace();
  if (!workspace) return null;
  const { client, user, profile } = workspace;
  const [resumes, contacts, { signout }] = await Promise.all([
    getWorkspaceResumes(client, user.id), recentContacts(client, user.id), searchParams,
  ]);

  return <>
    {signout === "retry" && <p role="alert" className="text-body-sm">We couldn’t sign you out. Please try again.</p>}
    <WorkspaceOverview firstName={profile.full_name.trim().split(/\s+/)[0] || "there"} resumes={resumes.data ?? []}
      resumeStatusAvailable={!resumes.error} contacts={contacts.data ?? []} contactCount={contacts.count} />
  </>;
}
