import Link from "next/link";
import { SendStudio } from "@/components/studio/send-studio";
import { displaySendAttempts } from "@/server/gmail/history";
import { gmailConfig } from "@/server/gmail/config";
import { loadDrafts, loadResumeOptions } from "@/server/studio/data";
import { getWorkspace } from "@/server/workspace";
import { contactName } from "@/shared/contacts";
import type { QueuedEmail, SendAttempt } from "@/shared/sending";
import { isReviewed } from "@/shared/studio";

export const metadata = { title: "Send emails | Off Campus" };

export default async function SendPage({ searchParams }: { searchParams: Promise<{ gmail?: string }> }) {
  const workspace = await getWorkspace();
  if (!workspace) return null;
  const { client, user } = workspace;
  const config = gmailConfig();
  const [drafts, resumes, history, queue, connection, params] = await Promise.all([
    loadDrafts(client, user.id), loadResumeOptions(client, user.id),
    client.from("outreach_send_attempts").select("id,draft_id,revision,recipient_email,sender_email,subject,attachment,status,detail,created_at")
      .eq("user_id", user.id).order("created_at", { ascending: false }).limit(100).returns<SendAttempt[]>(),
    client.from("outreach_send_queue")
      .select("id,batch_id,draft_id,revision,recipient_name,recipient_email,sender_email,subject,attachment,status,detail,created_at")
      .eq("user_id", user.id).order("created_at", { ascending: false }).limit(100).returns<QueuedEmail[]>(),
    config?.admin.from("gmail_connections").select("email").eq("user_id", user.id).maybeSingle(),
    searchParams,
  ]);

  if (drafts.error || resumes.error || history.error || queue.error || connection?.error) {
    return <p role="alert">Couldn’t load sending. Refresh and try again.</p>;
  }
  const attempts = displaySendAttempts(history.data);
  const blocked = new Set(attempts.filter(a => a.status !== "failed").map(a => `${a.draft_id}:${a.revision}`));
  for (const item of queue.data) if (item.status !== "cancelled") blocked.add(`${item.draft_id}:${item.revision}`);
  const ready = drafts.data.filter(draft => draft.recipient.email && isReviewed(draft, resumes.data) &&
    !blocked.has(`${draft.id}:${draft.revision}`)).map(draft => ({
    id: draft.id, revision: draft.revision, name: contactName(draft.recipient), email: draft.recipient.email!,
    subject: draft.subject, attachment: draft.attachment ? `${draft.attachment.filename} · v${draft.attachment.version_no}` : null,
  }));

  return <>
    <header className="border-b border-outline pb-4">
      <Link className="text-label-md underline" href="/app/studio?step=review">Back to Review</Link>
      <h1 className="mt-2 font-display text-headline-md">Queue individual emails</h1>
      <p className="text-body-sm text-on-surface-muted">Each selected recipient receives a separate email. Your queue continues after you close this tab.</p>
    </header>
    <SendStudio ready={ready} history={attempts} queue={queue.data} workerConfigured={(process.env.SEND_WORKER_SECRET?.length ?? 0) >= 32} sender={connection?.data?.email ?? null}
      configured={!!config} connectionFailed={params.gmail === "failed" || params.gmail === "unavailable"} />
  </>;
}
