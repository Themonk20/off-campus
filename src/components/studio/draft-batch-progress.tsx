import { contactName } from "@/shared/contacts";
import type { Recipient } from "@/shared/studio";

export type DraftBatchRow = {
  contact: Recipient;
  version: string | null;
  replace?: { id: string; revision: number };
  status: "queued" | "generating" | "drafted" | "failed";
  draftId?: string;
  error?: string;
};

const statusLabels = {
  queued: "Queued",
  generating: "Generating…",
  drafted: "Draft ready",
  failed: "Failed",
};

const statusColors = {
  queued: "bg-surface-subtle text-on-surface-muted",
  generating: "bg-surface-lilac-tint text-on-secondary",
  drafted: "bg-success-container text-on-success-container",
  failed: "bg-warning-container text-on-warning-container",
};

export function DraftBatchProgress({ rows, busy, onRetry, onReview }: {
  rows: DraftBatchRow[]; busy: boolean; onRetry: () => void; onReview: () => void;
}) {
  const drafted = rows.filter(row => row.status === "drafted").length;
  const failed = rows.filter(row => row.status === "failed").length;
  const finished = drafted + failed;
  return <section aria-labelledby="draft-progress-title" className="space-y-3 rounded-md border border-outline bg-surface-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="draft-progress-title" className="font-display text-headline-sm">Draft generation</h2>
      <p role="status" className="text-label-sm text-on-surface-muted">{finished} / {rows.length} processed · {drafted} ready{failed ? ` · ${failed} failed` : ""}</p>
    </div>
    <div role="progressbar" aria-label="Drafts processed" aria-valuemin={0} aria-valuemax={rows.length} aria-valuenow={finished}
      className="h-2 overflow-hidden rounded-full bg-surface-subtle">
      <div className="h-full rounded-full bg-secondary-accent transition-[width] motion-reduce:transition-none"
        style={{ width: `${finished / rows.length * 100}%` }} />
    </div>
    <ul className="max-h-64 divide-y divide-outline overflow-auto rounded-md border border-outline">
      {rows.map(row => <li key={row.contact.id} className="flex flex-wrap items-start justify-between gap-2 px-3 py-2.5">
        <div className="min-w-0 break-words text-body-sm">
          <p className="font-medium">{contactName(row.contact)}</p>
          {row.error && <p className="text-label-sm text-on-surface-muted">{row.error}</p>}
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-label-sm ${statusColors[row.status]}`}>{statusLabels[row.status]}</span>
      </li>)}
    </ul>
    {busy ? <p className="text-label-sm text-on-surface-muted">Keep this tab open while the batch generates.</p> :
      <div className="flex flex-wrap gap-2">
        {drafted > 0 && <button type="button" onClick={onReview} className="rounded-full bg-primary px-4 py-2 text-label-md text-on-primary hover:bg-primary-hover">
          Review generated drafts ({drafted})
        </button>}
        {failed > 0 && <button type="button" onClick={onRetry} className="rounded-full border border-outline-strong px-4 py-2 text-label-md hover:bg-surface-subtle">
          Retry failed ({failed})
        </button>}
      </div>}
  </section>;
}
