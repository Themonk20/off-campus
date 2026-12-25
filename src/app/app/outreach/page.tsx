import { OutreachTracker } from "@/components/outreach/outreach-tracker";
import { getWorkspace } from "@/server/workspace";
import type { OutreachEmail } from "@/shared/outreach";

export const metadata = { title: "Outreach | Off Campus" };
const pageSize = 30;

export default async function OutreachPage({ searchParams }: { searchParams: Promise<{ due?: string; page?: string }> }) {
  const workspace = await getWorkspace();
  if (!workspace) return null;
  const { client, user } = workspace;
  const params = await searchParams;
  const due = params.due === "1";
  const requested = Number(params.page);
  const page = Number.isSafeInteger(requested) && requested > 0 ? Math.min(requested, 100000) : 1;
  const today = new Date().toISOString().slice(0, 10);
  const countSent = () => client.from("outreach_send_attempts").select("id", { count: "exact", head: true })
    .eq("user_id", user.id).eq("status", "sent");
  const dueCount = countSent().is("outcome", null).lte("follow_up_on", today);

  let query = client.from("outreach_send_attempts")
    .select("id,recipient_email,sender_email,subject,attachment,created_at,finished_at,outcome,follow_up_on")
    .eq("user_id", user.id).eq("status", "sent");
  if (due) query = query.is("outcome", null).lte("follow_up_on", today).order("follow_up_on");
  const [rows, sent, replies, referrals, interviews, followUps] = await Promise.all([
    query.order("created_at", { ascending: false }).order("id").range((page - 1) * pageSize, page * pageSize - 1),
    countSent(), countSent().in("outcome", ["replied", "referred", "interview", "rejected"]),
    countSent().eq("outcome", "referred"), countSent().eq("outcome", "interview"), dueCount,
  ]);
  if ([rows, sent, replies, referrals, interviews, followUps].some(result => result.error)) {
    return <p role="alert">Couldn’t load outreach history. Refresh and try again.</p>;
  }
  const records = (rows.data ?? []) as Omit<OutreachEmail, "name" | "company">[];
  const addresses = [...new Set(records.map(row => row.recipient_email.trim().toLowerCase()))];
  const contacts = addresses.length ? await client.from("contacts").select("email_normalized,full_name,company_name")
    .eq("user_id", user.id).in("email_normalized", addresses) : null;
  const details = new Map(contacts?.data?.map(row => [row.email_normalized, row]));
  const emails = records.map(row => {
    const contact = details.get(row.recipient_email.trim().toLowerCase());
    return { ...row, name: contact?.full_name ?? null, company: contact?.company_name ?? null };
  });
  return <OutreachTracker emails={emails} today={today} due={due} page={page}
    pages={Math.ceil(((due ? followUps.count : sent.count) ?? 0) / pageSize)}
    summary={{ sent: sent.count ?? 0, replies: replies.count ?? 0, referrals: referrals.count ?? 0,
      interviews: interviews.count ?? 0, due: followUps.count ?? 0 }} />;
}
