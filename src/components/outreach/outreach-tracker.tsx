"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { saveOutreach } from "@/server/outreach/actions";
import { followUpDue, outcomes, type OutreachEmail, type OutreachOutcome } from "@/shared/outreach";

const card = "rounded-md border border-outline bg-surface-card";
const button = "rounded-full border border-outline-strong px-4 py-2 text-label-md hover:bg-surface-subtle";
const primary = "rounded-full bg-primary px-4 py-2 text-label-md text-on-primary hover:bg-primary-hover disabled:opacity-50";
const field = "block w-full rounded-md border border-outline-strong bg-surface-card p-2 text-body-sm";
const dateFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export function OutreachTracker({ emails, today, due, page, pages, summary }: {
  emails: OutreachEmail[]; today: string; due: boolean; page: number; pages: number;
  summary: { sent: number; replies: number; referrals: number; interviews: number; due: number };
}) {
  const [selected, setSelected] = useState<OutreachEmail | null>(null);
  const [saved, setSaved] = useState(false);
  const href = (n: number) => `/app/outreach?${due ? "due=1&" : ""}page=${n}`;

  return <>
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-display text-headline-md">Outreach</h1>
      <Link href="/app/studio" className={primary}>New outreach</Link>
    </header>
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {([["Sent emails", summary.sent], ["Recorded replies", summary.replies],
        ["Referrals", summary.referrals], ["Interviews", summary.interviews]] as const).map(([label, value]) =>
        <div key={label} className={`${card} p-4`}><dt className="text-label-md text-on-surface-muted">{label}</dt>
          <dd className="mt-1 font-display text-headline-sm tabular-nums">{value}</dd></div>)}
    </dl>
    <nav aria-label="Filter outreach" className="flex flex-wrap gap-2">
      <Link href="/app/outreach" aria-current={!due ? "page" : undefined}
        className={`${button} ${!due ? "bg-surface-lilac-tint" : ""}`}>All sent</Link>
      <Link href="/app/outreach?due=1" aria-current={due ? "page" : undefined}
        className={`${button} ${due ? "bg-surface-lilac-tint" : ""}`}>Follow-ups due ({summary.due})</Link>
    </nav>
    {saved && <p role="status" className="text-body-sm text-on-success-container">Outreach updated.</p>}
    <section className={`${card} overflow-x-auto`} aria-label="Sent outreach">
      {emails.length ? <table className="w-full min-w-[850px] text-left text-body-sm">
        <thead className="bg-surface-subtle"><tr>{["Recipient", "Company", "Subject", "Sent date", "Attachment", "Send status", "Outcome", "Follow-up"]
          .map(label => <th scope="col" key={label} className="p-3 text-label-md">{label}</th>)}</tr></thead>
        <tbody className="divide-y divide-outline">{emails.map(email => <tr key={email.id} className="align-top hover:bg-surface-subtle">
          <td className="p-3"><button type="button" className="block text-left font-medium underline decoration-outline-strong underline-offset-4"
            onClick={() => { setSaved(false); setSelected(email); }}>{email.name || email.recipient_email}</button>
            {email.name && <span className="break-all text-label-sm text-on-surface-muted">{email.recipient_email}</span>}</td>
          <td className="p-3">{email.company || "—"}</td>
          <td className="max-w-xs break-words p-3">{email.subject}</td>
          <td className="whitespace-nowrap p-3">{dateFormat.format(new Date(email.finished_at ?? email.created_at))}</td>
          <td className="max-w-36 break-words p-3">{email.attachment || "—"}</td>
          <td className="p-3"><span className="rounded-full bg-success-container px-2 py-1 text-label-sm text-on-success-container">Sent</span></td>
          <td className="p-3">{email.outcome ? outcomes[email.outcome] : "Awaiting reply"}</td>
          <td className="whitespace-nowrap p-3">{email.follow_up_on ? dateFormat.format(new Date(email.follow_up_on)) : "—"}
            {followUpDue(email, today) && <span className="mt-1 block text-label-sm text-on-warning-container">Due</span>}</td>
        </tr>)}</tbody>
      </table> : <p className="p-5 text-body-sm text-on-surface-muted">{page > 1 ? "No emails on this page." :
        due ? "No follow-ups are due." : "Emails accepted by Gmail will appear here."}</p>}
    </section>
    {(pages > 1 || page > 1) && <nav aria-label="Outreach pages" className="flex items-center gap-3 text-body-sm">
      {page > 1 && <Link href={href(page - 1)} className={button}>Previous</Link>}
      <span>Page {page}</span>
      {page < pages && <Link href={href(page + 1)} className={button}>Next</Link>}
    </nav>}
    {selected && <OutreachDrawer email={selected} onClose={() => setSelected(null)}
      onSaved={() => { setSelected(null); setSaved(true); }} />}
  </>;
}

function OutreachDrawer({ email, onClose, onSaved }: { email: OutreachEmail; onClose: () => void; onSaved: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [outcome, setOutcome] = useState<OutreachOutcome | "">(email.outcome ?? "");
  const [followUp, setFollowUp] = useState(email.follow_up_on ?? "");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  useEffect(() => {
    const drawer = dialog.current;
    drawer?.showModal();
    return () => drawer?.close();
  }, []);

  return <dialog ref={dialog} aria-labelledby="outreach-recipient" onCancel={event => { event.preventDefault(); if (!pending) onClose(); }}
    className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-lg overflow-y-auto border-l border-outline bg-surface-card p-6 text-on-surface shadow-xl backdrop:bg-primary/30">
    <form className="flex min-h-full flex-col gap-5" onSubmit={event => {
      event.preventDefault();
      setError("");
      start(async () => {
        try {
          const result = await saveOutreach({ id: email.id, outcome: outcome || null, followUp: followUp || null,
            previousOutcome: email.outcome, previousFollowUp: email.follow_up_on });
          if ("error" in result) setError(result.error ?? "Couldn’t save outreach.");
          else { onSaved(); router.refresh(); }
        } catch { setError("Couldn’t save outreach. Try again."); }
      });
    }}>
      <header className="space-y-1 border-b border-outline pb-4">
        <h2 id="outreach-recipient" className="font-display text-headline-sm">{email.name || email.recipient_email}</h2>
        <p className="break-all text-body-sm text-on-surface-muted">{[email.company, email.recipient_email].filter(Boolean).join(" · ")}</p>
        <p className="text-label-sm">Sent · {dateFormat.format(new Date(email.finished_at ?? email.created_at))}</p>
      </header>
      <label className="space-y-1 text-label-md">Outreach outcome
        <select className={field} disabled={pending} value={outcome} onChange={event => setOutcome(event.target.value as OutreachOutcome | "")}>
          <option value="">Awaiting reply</option>
          {Object.entries(outcomes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="space-y-1 text-label-md">Follow-up date
        <input className={field} type="date" disabled={pending} value={followUp} onChange={event => setFollowUp(event.target.value)} />
      </label>
      <section className={`${card} space-y-2 p-4 text-body-sm`}>
        <h3 className="text-label-md">Message sent</h3>
        <p className="break-words">{email.subject}</p>
        <p className="break-all text-on-surface-muted">From {email.sender_email}</p>
        <h3 className="text-label-md">Original attachment</h3>
        <p className="break-words">{email.attachment || "None"}</p>
      </section>
      {error && <p role="alert" className="text-body-sm text-on-warning-container">{error}</p>}
      <footer className="mt-auto flex justify-end gap-2 border-t border-outline pt-4">
        <button type="button" className={button} disabled={pending} onClick={onClose}>Close</button>
        <button type="submit" className={primary} disabled={pending}>{pending ? "Saving…" : "Save updates"}</button>
      </footer>
    </form>
  </dialog>;
}
