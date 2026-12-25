"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { cancelStudioBatch, queueStudioEmails, retryStudioEmails } from "@/server/gmail/actions";
import { SendCelebration } from "./send-celebration";
import { maxSendBatch, type QueuedEmail, type ReadyEmail, type SendAttempt } from "@/shared/sending";

const panel = "space-y-3 rounded-md border border-outline bg-surface-card p-4";
const statusColors = {
  queued: "bg-surface-subtle text-on-surface-muted",
  cancelled: "bg-surface-subtle text-on-surface-muted",
  sending: "bg-surface-lilac-tint text-on-secondary",
  sent: "bg-success-container text-on-success-container",
  failed: "bg-warning-container text-on-warning-container",
  uncertain: "bg-warning-container text-on-warning-container",
};
const statuses = { queued: "Queued", cancelled: "Cancelled", sending: "Sending", sent: "Sent", failed: "Failed", uncertain: "Uncertain" };

export function SendStudio({ ready, history, queue, sender, configured, workerConfigured, connectionFailed }: {
  ready: ReadyEmail[];
  history: SendAttempt[];
  queue: QueuedEmail[];
  sender: string | null;
  configured: boolean;
  workerConfigured: boolean;
  connectionFailed: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [latestBatch, setLatestBatch] = useState<string>();
  const [dismissedBatch, setDismissedBatch] = useState<string>();
  const batch = ready.filter(row => selected.includes(row.id));
  const watching = queue.some(row => row.status === "queued" || row.status === "sending");
  const current = latestBatch ? queue.filter(row => row.batch_id === latestBatch) : [];
  const celebrate = !!current.length && current.every(row => row.status === "sent") && latestBatch !== dismissedBatch;
  const batches = new Map<string, QueuedEmail[]>();
  for (const row of queue) batches.set(row.batch_id, [...batches.get(row.batch_id) ?? [], row]);

  useEffect(() => {
    if (!watching) return;
    const timer = window.setInterval(() => router.refresh(), 3000);
    return () => window.clearInterval(timer);
  }, [router, watching]);

  function send() {
    if (!sender || !workerConfigured || !batch.length || pending) return;
    const batchId = crypto.randomUUID();
    setError("");
    start(async () => {
      try {
        const result = await queueStudioEmails({ batchId, sender, drafts: batch.map(({ id, revision }) => ({ id, revision })) });
        if ("error" in result) setError(result.error ?? "Couldn’t queue these drafts.");
        else {
          setLatestBatch(batchId);
          setSelected([]);
        }
      } catch { setError("We couldn’t confirm the batch. Check the queue before trying again."); }
      router.refresh();
    });
  }

  function retry(rows: QueuedEmail[]) {
    if (!sender || !workerConfigured || pending) return;
    setError("");
    start(async () => {
      try {
        const result = await retryStudioEmails({ sender, ids: rows.map(row => row.id) });
        if ("error" in result) setError(result.error ?? "Couldn’t retry these emails.");
        else {
          setLatestBatch(rows[0].batch_id);
          setDismissedBatch(undefined);
          if (result.queued < rows.length) setError(`Queued ${result.queued} retries. Check any remaining failed drafts for changes.`);
        }
      } catch { setError("We couldn’t confirm the retry. Check the queue before trying again."); }
      router.refresh();
    });
  }

  function cancel(batchId: string) {
    if (pending) return;
    setError("");
    setNotice("");
    start(async () => {
      try {
        const result = await cancelStudioBatch(batchId);
        if ("error" in result) setError(result.error ?? "Couldn’t cancel the batch.");
        else if (result.cancelled === 0) setNotice("No emails were still queued.");
        else setNotice(`Cancelled ${result.cancelled} queued ${result.cancelled === 1 ? "email" : "emails"}.`);
      } catch { setError("Couldn’t confirm cancellation. Check the queue."); }
      router.refresh();
    });
  }

  return <>
    {celebrate && <SendCelebration count={current.length} sender={current[0].sender_email}
      onClose={() => setDismissedBatch(latestBatch)} />}
    {notice && <p role="status" className="text-body-sm">{notice}</p>}
    {error && <p role="alert" className="rounded-md bg-warning-container p-3 text-body-sm text-on-warning-container">{error}</p>}
    {!workerConfigured && <p role="status" className="text-body-sm text-on-surface-muted">Background sending is unavailable. Configure the send worker on the server.</p>}
    <section className={panel} aria-label="Gmail account">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="font-display text-headline-sm">Sending from Gmail</h2>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <p className="min-w-0 break-all text-body-sm">{sender ?? (configured ? "Connect a Gmail account to send your drafts." : "Gmail needs to be configured for this workspace.")}</p>
            {sender && <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f4ea] px-2.5 py-1 text-label-sm text-[#137333]">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-current" /> Connected
            </span>}
          </div>
        </div>
        {configured && !pending && <a href="/api/gmail/connect"
          className={`inline-flex min-h-10 items-center rounded-full px-5 py-2 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b57d0] ${sender
            ? "border border-[#a8c7fa] bg-[#eef3fe] text-[#0b57d0] hover:bg-[#d3e3fd]"
            : "bg-[#0b57d0] text-white hover:bg-[#0842a0]"}`}>
          {sender ? "Reconnect Gmail" : "Connect Gmail"}
        </a>}
      </div>
      {connectionFailed && <p role="alert" className="text-body-sm text-on-warning-container">Gmail connection could not be completed. Check the configuration and try again.</p>}
    </section>
    <section className={panel}>
      <h2 className="font-display text-headline-sm">Approved drafts ({ready.length})</h2>
      {ready.length > 0 ? <>
        <ul className="divide-y divide-outline">{ready.map(row => <li key={row.id}>
          <label className="flex items-start gap-3 py-3 text-body-sm">
            <input className="mt-1" type="checkbox" disabled={pending || (!selected.includes(row.id) && batch.length >= maxSendBatch)} checked={selected.includes(row.id)}
              onChange={event => setSelected(event.target.checked ? [...selected, row.id] : selected.filter(id => id !== row.id))} />
            <span className="min-w-0 break-words"><strong>{row.name}</strong> &lt;{row.email}&gt;
              <span className="block">{row.subject}</span>
              <span className="block text-on-surface-muted">{row.attachment ? `Attachment · ${row.attachment}` : "No attachment"}</span>
            </span>
          </label>
        </li>)}</ul>
        <button className="rounded-full bg-primary px-4 py-2 text-label-md text-on-primary disabled:opacity-50" type="button"
          disabled={!sender || !workerConfigured || !batch.length || pending} onClick={send}>
          {pending ? "Updating queue…" : `Queue ${batch.length} ${batch.length === 1 ? "email" : "emails"}`}
        </button>
        <p className="mt-2 text-label-sm text-on-surface-muted">Up to {maxSendBatch} emails per batch.</p>
      </> : <p className="text-body-sm text-on-surface-muted">Approve drafts in Email Studio to send them here.</p>}
    </section>

    <section className={panel} aria-label="Send queue">
      <h2 className="font-display text-headline-sm">Send queue</h2>
      {!batches.size && <p className="text-body-sm text-on-surface-muted">Queued batches will appear here.</p>}
      {[...batches].map(([id, rows]) => {
        const completed = rows.filter(row => row.status !== "queued" && row.status !== "sending").length;
        const hasQueued = rows.some(row => row.status === "queued");
        const failed = rows.filter(row => row.status === "failed" && row.sender_email === sender);
        return <div key={id} className="space-y-2 rounded-md border border-outline p-3">
          <div className="flex items-center justify-between text-label-sm">
            <span>Queued <time dateTime={rows[0].created_at}>{rows[0].created_at.slice(0, 16).replace("T", " ")} UTC</time></span>
            <span className="tabular-nums text-on-secondary">{completed} / {rows.length} processed</span>
          </div>
          <div role="progressbar" aria-label="Batch emails processed" aria-valuemin={0} aria-valuemax={rows.length}
            aria-valuenow={completed} className="h-2 overflow-hidden rounded-full bg-surface-subtle">
            <div className="h-full rounded-full bg-secondary-accent transition-[width] motion-reduce:transition-none"
              style={{ width: `${completed / rows.length * 100}%` }} />
          </div>
          <ul className="divide-y divide-outline">
            {rows.map(row => <li key={row.id} className="flex flex-wrap items-start justify-between gap-2 py-2 text-body-sm">
              <div className="min-w-0 break-words">
                <p className="font-medium">{row.recipient_name ?? row.recipient_email}</p>
                <p>{row.subject}</p>
                {row.detail && <p className="text-label-sm text-on-surface-muted">{row.detail}</p>}
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-label-sm ${statusColors[row.status]}`}>{statuses[row.status]}</span>
            </li>)}
          </ul>
          {hasQueued && <button type="button" onClick={() => cancel(id)} disabled={pending}
            className="mr-2 rounded-full border border-outline-strong px-4 py-2 text-label-sm text-on-warning-container hover:bg-warning-container disabled:opacity-50">
            Cancel remaining emails
          </button>}
          {!!failed.length && <button type="button" onClick={() => retry(failed)} disabled={pending || !workerConfigured}
            className="rounded-full border border-outline-strong px-4 py-2 text-label-sm hover:bg-surface-subtle disabled:opacity-50">
            Retry failed ({failed.length})
          </button>}
          {id === latestBatch && id === dismissedBatch && rows.every(row => row.status === "sent") &&
            <button type="button" onClick={() => setDismissedBatch(undefined)}
              className="rounded-full border border-outline-strong px-4 py-2 text-label-sm hover:bg-surface-subtle">Replay animation</button>}
        </div>;
      })}
    </section>

    <section className={panel}>
      <h2 className="font-display text-headline-sm">Recent send history</h2>
      {history.length ? <ul className="divide-y divide-outline">{history.map(attempt => <li key={attempt.id} className="break-words py-3 text-body-sm">
          <strong>{attempt.recipient_email} · {statuses[attempt.status]}</strong>
          <p>{attempt.subject}</p>
          {attempt.attachment && <p>{attempt.attachment}</p>}
          <p className="text-on-surface-muted">{attempt.detail}
            {" · "}<time dateTime={attempt.created_at}>{attempt.created_at.slice(0, 16).replace("T", " ")} UTC</time>
          </p>
        </li>)}</ul> : <p className="text-body-sm text-on-surface-muted">Send outcomes will appear here.</p>}
    </section>
  </>;
}
