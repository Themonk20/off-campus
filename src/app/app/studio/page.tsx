import type { Metadata } from "next";
import { EmailStudio } from "@/components/studio/email-studio";
import { listAiConnections } from "@/server/ai/connections";
import { getWorkspace } from "@/server/workspace";
import { loadDrafts, loadRecipients, loadResumeOptions, recipientFields } from "@/server/studio/data";
import { z } from "zod";
import type { Recipient } from "@/shared/studio";

export const metadata: Metadata = { title: "Email Studio | Off Campus" };

export default async function StudioPage({ searchParams }: { searchParams: Promise<{ contacts?: string; step?: string }> }) {
  const workspace = await getWorkspace();
  if (!workspace) return null;
  const { client, user } = workspace;
  const params = await searchParams;
  const preselected = (typeof params.contacts === "string" ? params.contacts.split(",") : []).slice(0, 25).filter(id => z.uuid().safeParse(id).success);
  const [contacts, resumes, drafts, selection, ai] = await Promise.all([
    loadRecipients(client, user.id), loadResumeOptions(client, user.id), loadDrafts(client, user.id),
    preselected.length ? client.from("contacts").select(recipientFields).eq("user_id", user.id).in("id", preselected).returns<Recipient[]>() : null,
    listAiConnections(user.id),
  ]);
  if (contacts.error || resumes.error || drafts.error || selection?.error) return <p role="alert">Couldn’t load Email Studio. Refresh to try again.</p>;
  const all = [...new Map([...selection?.data ?? [], ...contacts.data].map(contact => [contact.id, contact])).values()];
  return <EmailStudio key={preselected.join(",")} contacts={all} resumes={resumes.data} initialDrafts={drafts.data} preselected={preselected} ai={ai} startInReview={params.step === "review"} />;
}
