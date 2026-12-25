"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { approveStudioDraft, createStudioDrafts, saveStudioDraft, searchStudioContacts } from "@/server/studio/actions";
import { previewPdf } from "@/server/resumes/actions";
import { DraftBatchProgress, type DraftBatchRow } from "./draft-batch-progress";
import { AiLogo } from "@/components/settings/ai-logo";
import { AiSettings, type AiSettingsProps } from "@/components/settings/ai-settings";
import { aiProviders, type AiProvider } from "@/shared/ai";
import { contactName } from "@/shared/contacts";
import { maxAiDrafts, objectives, tones, isReviewed, reviewIssue, type Draft, type Recipient, type ResumeOption } from "@/shared/studio";

const card = "rounded-md border border-outline bg-surface-card";
const button = "rounded-full border border-outline-strong px-4 py-2 text-label-md hover:bg-surface-subtle disabled:opacity-50";
const primary = "rounded-full bg-primary px-4 py-2 text-label-md text-on-primary hover:bg-primary-hover disabled:opacity-50";
const field = "w-full rounded-md border border-outline-strong bg-surface-card px-3 py-2 text-body-sm focus-visible:outline-2 focus-visible:outline-secondary-accent";
const label = "block space-y-1 text-label-md";

type DraftBatch = {
  provider: AiProvider;
  model?: string;
  objective: string;
  tone: string;
  instructions: string;
  rows: DraftBatchRow[];
};

export function EmailStudio({ contacts, resumes, initialDrafts, preselected, startInReview, ai }: {
  contacts: Recipient[]; resumes: ResumeOption[]; initialDrafts: Draft[]; preselected: string[]; startInReview: boolean; ai: AiSettingsProps;
}) {
  const router = useRouter();
  const aiDialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(startInReview && initialDrafts.length ? 2 : 0);
  const [results, setResults] = useState(contacts);
  const [selected, setSelected] = useState(contacts.filter(contact => preselected.includes(contact.id) && !contact.suppressed));
  const [attachments, setAttachments] = useState<Record<string, string>>({});
  const aiProvidersConnected = ai.connections.filter(row => ai.enabled.includes(row.provider));
  const [preferredProvider, setProvider] = useState<AiProvider>();
  const connection = aiProvidersConnected.find(row => row.provider === preferredProvider) ?? aiProvidersConnected[0];
  const provider = connection?.provider ?? "";
  const [confirmedDraft, setConfirmedDraft] = useState("");
  const existingDrafts = new Map(initialDrafts.filter(draft => selected.some(contact => contact.id === draft.contact_id))
    .map(draft => [draft.contact_id, { id: draft.id, revision: draft.revision }]));
  const existingDraftKey = [...existingDrafts.values()].map(draft => `${draft.id}:${draft.revision}`).sort().join(",");
  const [draftBatch, setDraftBatch] = useState<DraftBatch | null>(null);
  const [query, setQuery] = useState("");
  const [batch, setBatch] = useState<string[]>([]);
  const [replacements, setReplacements] = useState<DraftBatchRow["replace"][]>([]);
  const [active, setActive] = useState<string>();
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const queue = batch.length ? initialDrafts.filter(draft => batch.includes(draft.id) &&
    !replacements.some(replaced => replaced?.id === draft.id && replaced.revision === draft.revision)) : initialDrafts;
  const current = queue.find(draft => draft.id === active) ?? queue[0];

  function run(task: () => Promise<void>) {
    setError("");
    start(async () => {
      try { await task(); }
      catch { setError("The request did not finish. Try again."); }
    });
  }

  function generateBatch(job: DraftBatch, retry = false) {
    setDraftBatch({ ...job, rows: job.rows.map(row => retry && row.status === "failed"
      ? { ...row, status: "queued", error: undefined } : row) });
    run(async () => {
      const updateRow = (id: string, change: Partial<DraftBatchRow>) => setDraftBatch(previous => previous && ({
        ...previous, rows: previous.rows.map(row => row.contact.id === id ? { ...row, ...change } : row),
      }));
      for (const row of job.rows) {
        if (row.status !== (retry ? "failed" : "queued")) continue;
        updateRow(row.contact.id, { status: "generating", error: undefined });
        try {
          const result = await createStudioDrafts({
            recipients: [{ id: row.contact.id, version: row.version }],
            objective: job.objective, tone: job.tone, instructions: job.instructions,
            ai: { provider: job.provider, expectedModel: job.model, replace: row.replace },
          });
          if ("error" in result || !result.ids[0]) {
            updateRow(row.contact.id, { status: "failed", error: "error" in result ? result.error : "Couldn’t create this draft." });
          } else {
            updateRow(row.contact.id, { status: "drafted", draftId: result.ids[0] });
          }
        } catch {
          updateRow(row.contact.id, { status: "failed", error: "The request did not finish. Try again." });
        }
      }
      router.refresh();
    });
  }

  function reviewBatch(job: DraftBatch) {
    const ready = job.rows.filter(row => row.status === "drafted" && row.draftId);
    const ids = ready.flatMap(row => row.draftId ?? []);
    setReplacements(ready.map(row => row.replace));
    setBatch(ids);
    setActive(ids[0]);
    setStep(1);
    router.refresh();
  }

  return <>
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-outline pb-4">
      <div><h1 className="font-display text-headline-md">{["Email Studio", "Email Studio · Drafts", "Review & approve drafts"][step]}</h1>
        <p className="text-body-sm text-on-surface-muted">{["Choose recipients and a résumé for each draft.", "Edit the subject, message and exact attachment.", "Check each message and recipient before approving."][step]}</p></div>
      <div className="flex flex-wrap items-center gap-2">
        <Link className={button} href="/app/contacts">Back to Contacts</Link>
        <button type="button" aria-haspopup="dialog" className={primary} disabled={pending} onClick={() => aiDialog.current?.showModal()}>
          Connect AI models
        </button>
      </div>
    </header>
    <dialog ref={aiDialog} aria-labelledby="connect-ai-title"
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-2xl border border-outline bg-surface text-on-surface shadow-xl backdrop:bg-primary/35">
      <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-outline bg-surface p-4 sm:p-6">
        <div>
          <h2 id="connect-ai-title" className="font-display text-headline-sm">Connect AI models</h2>
          <p className="mt-1 text-body-sm text-on-surface-muted">Add a provider, then choose it when you generate an email.</p>
        </div>
        <button type="button" className={button} onClick={() => aiDialog.current?.close()}>Close</button>
      </header>
      <div className="p-4 sm:p-6"><AiSettings {...ai} showHeading={false} /></div>
    </dialog>
    <nav aria-label="Email Studio steps" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {["Setup", "Drafts", "Review"].map((name, index) => <button key={name} type="button" aria-current={step === index ? "step" : undefined}
        className={`${card} px-3 py-2 text-label-md disabled:opacity-50 ${step === index ? "bg-surface-lilac-tint" : ""}`}
        disabled={pending || dirty || (index > 0 && !queue.length)} onClick={() => { setError(""); setStep(index); }}>{index + 1} {name}</button>)}
      <Link className={`${card} px-3 py-2 text-center text-label-md`} href="/app/studio/send"
        onClick={event => { if (dirty || pending) event.preventDefault(); }}>4 Send</Link>
    </nav>
    {error && <p role="alert" className="rounded-md bg-warning-container p-3 text-body-sm text-on-warning-container">{error}</p>}

    {step === 0 && <>
      <section className={`${card} space-y-3 p-4`}>
        <h2 className="font-display text-headline-sm">Select contacts ({selected.length})</h2>
        <form className="flex gap-2" onSubmit={event => {
          event.preventDefault();
          run(async () => {
            const result = await searchStudioContacts(query);
            if ("error" in result) setError(result.error ?? "Couldn’t find contacts.");
            else setResults(result.contacts);
          });
        }}>
          <input type="search" aria-label="Search contacts" className={field} maxLength={120} value={query} onChange={event => setQuery(event.target.value)} placeholder="Search names, companies or email addresses" />
          <button className={button} disabled={pending}>Search</button>
        </form>
        <ul className="max-h-64 divide-y divide-outline overflow-y-auto rounded-md border border-outline">
          {results.map(contact => {
            const checked = selected.some(row => row.id === contact.id);
            return <li key={contact.id}><label className="flex items-start gap-3 p-2.5 text-body-sm">
              <input type="checkbox" className="mt-0.5 accent-primary" disabled={pending || contact.suppressed || (!checked && selected.length === 25)}
                checked={checked} onChange={() => setSelected(checked ? selected.filter(row => row.id !== contact.id) : [...selected, contact])} />
              <span className="min-w-0 break-words">{contactName(contact)}
                <span className="block text-label-sm text-on-surface-muted">{[contact.company_name, contact.email, contact.suppressed ? "Do not contact" : !contact.email ? "Missing email" : ""].filter(Boolean).join(" · ")}</span></span>
            </label></li>;
          })}
          {!results.length && <li className="p-3 text-body-sm text-on-surface-muted">No matching contacts.</li>}
        </ul>
      </section>
      <form className={`${card} space-y-4 p-4`} onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const submitter = (event.nativeEvent as SubmitEvent).submitter;
        const isAi = submitter instanceof HTMLButtonElement && submitter.value === "ai";
        const objective = String(data.get("objective") ?? "");
        const tone = String(data.get("tone") ?? "");
        const instructions = String(data.get("instructions") ?? "");
        if (isAi) {
          if (!provider || !selected.length || selected.length > maxAiDrafts ||
            (existingDraftKey && confirmedDraft !== existingDraftKey)) return;
          generateBatch({ provider, model: aiProviders[provider].model ?? connection?.model ?? undefined,
            objective, tone, instructions,
            rows: selected.map(contact => ({ contact, version: attachments[contact.id] || null,
              replace: existingDrafts.get(contact.id), status: "queued" })),
          });
          return;
        }
        run(async () => {
          const result = await createStudioDrafts({ recipients: selected.map(row => ({ id: row.id, version: attachments[row.id] || null })),
            objective, tone, instructions });
          if ("error" in result) { setError(result.error ?? "Couldn’t create drafts."); return; }
          setReplacements([]);
          setBatch(result.ids);
          setActive(result.ids[0]);
          setStep(1);
          router.refresh();
        });
      }}>
        <fieldset disabled={pending} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={label}>Outreach objective<select name="objective" className={field}>{Object.entries(objectives).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
          <label className={label}>Tone<select name="tone" className={field}>{Object.entries(tones).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
        </div>
        <label className={label}>Writing notes <span className="text-on-surface-muted">(optional)</span><textarea name="instructions" className={field} maxLength={1000} rows={2} /></label>
        {selected.length > 0 && <section className="space-y-2">
          <h2 className="font-display text-headline-sm">Attachments by recipient</h2>
          {selected.map(row => <div key={row.id} className="flex flex-wrap items-end justify-between gap-2 rounded-md border border-outline p-2">
            <div className="min-w-0 break-words text-label-md">{contactName(row)}<span className="block text-label-sm text-on-surface-muted">{row.company_name}</span></div>
            <label className={`${label} w-full sm:max-w-xs`}>Résumé for {contactName(row)}
              <select value={attachments[row.id] ?? ""} onChange={event => setAttachments({ ...attachments, [row.id]: event.target.value })} className={field}>
                <AttachmentOptions resumes={resumes} />
              </select>
            </label>
            <button type="button" className={button} onClick={() => setSelected(selected.filter(contact => contact.id !== row.id))}>Remove</button>
          </div>)}
        </section>}
        {aiProvidersConnected.length > 0 ? <div className="space-y-2 border-t border-outline pt-4">
          <label className={`${label} sm:max-w-sm`}>AI provider
            <span className="relative block">
              {provider && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center"><AiLogo provider={provider} size={18} /></span>}
              <select className={`${field} pl-10`} value={provider} disabled={pending}
                onChange={event => setProvider(event.target.value as AiProvider)}>
                {aiProvidersConnected.map(item => <option key={item.provider} value={item.provider}>{aiProviders[item.provider].label}{item.model ? ` · ${item.model}` : ""}</option>)}
              </select>
            </span>
          </label>
          <p className="text-label-sm text-on-surface-muted">{provider === "ollama"
            ? "The draft uses your selected résumé’s text and contact details on the configured Ollama server."
            : "Generating sends contact and writing details, plus the selected résumé or its text, to the chosen provider."}</p>
          <p className="text-label-sm text-on-surface-muted">{selected.length > maxAiDrafts ? `Remove ${selected.length - maxAiDrafts} contacts to generate this batch.` : `Up to ${maxAiDrafts} recipients per AI batch.`}</p>
          {!!existingDraftKey && <label className="flex items-center gap-2 text-body-sm">
            <input type="checkbox" checked={confirmedDraft === existingDraftKey} disabled={pending}
              onChange={event => setConfirmedDraft(event.target.checked ? existingDraftKey : "")} />
            Replace {existingDrafts.size === 1 ? "1 saved draft" : `${existingDrafts.size} saved drafts`} and review again
          </label>}
        </div> : <p className="text-label-sm text-on-surface-muted">Connect an AI model to generate a personalized email.</p>}
        <div className="flex flex-wrap gap-2">
          <button type="submit" value="template" className={aiProvidersConnected.length ? button : primary} disabled={pending || !selected.length}>
            {pending ? "Creating…" : `Create drafts (${selected.length})`}
          </button>
          {aiProvidersConnected.length > 0 && <button type="submit" value="ai" className={primary}
            disabled={pending || !provider || !selected.length || selected.length > maxAiDrafts || (!!existingDraftKey && confirmedDraft !== existingDraftKey)}>
            {selected.length > 1 ? `Generate ${selected.length} emails` : "Generate email"}
          </button>}
        </div>
        </fieldset>
      </form>
      {draftBatch && <DraftBatchProgress rows={draftBatch.rows} busy={pending}
        onRetry={() => generateBatch(draftBatch, true)} onReview={() => reviewBatch(draftBatch)} />}
    </>}

    {step === 1 && current && <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
      <nav aria-label="Recipient queue" className={`${card} max-h-[65dvh] divide-y divide-outline self-start overflow-y-auto`}>
        <h2 className="p-3 text-label-md">Recipient queue ({queue.length})</h2>
        {queue.map(draft => <button type="button" key={draft.id} disabled={dirty || pending} aria-current={current.id === draft.id || undefined}
          onClick={() => { setActive(draft.id); setError(""); }}
          className={`block w-full break-words px-3 py-2 text-left text-body-sm disabled:opacity-60 ${current.id === draft.id ? "bg-surface-lilac-tint" : "hover:bg-surface-subtle"}`}>
          {contactName(draft.recipient)}<span className="block text-label-sm text-on-surface-muted">{isReviewed(draft, resumes) ? "Approved" : "Draft"}</span>
        </button>)}
      </nav>
      <DraftEditor key={`${current.id}:${current.revision}`} draft={current} resumes={resumes} setDirty={setDirty} onReview={() => setStep(2)} />
    </div>}
    {step === 1 && !current && <p role="status" className="text-body-sm">Loading drafts…</p>}

    {step === 2 && <div className={`${card} overflow-x-auto`}>
      <table className="w-full min-w-[620px] text-left text-body-sm">
        <thead className="bg-surface-subtle"><tr>{["Recipient & email", "Subject", "Attachment", "Checks & approval"].map(name => <th key={name} scope="col" className="p-3 text-label-md">{name}</th>)}</tr></thead>
        <tbody className="divide-y divide-outline">{queue.map(draft => {
          const issue = reviewIssue(draft, resumes);
          const approved = isReviewed(draft, resumes);
          return <tr key={draft.id} className="align-top">
            <td className="break-words p-3">{contactName(draft.recipient)}<p className="text-label-sm text-on-surface-muted">{draft.recipient.email ?? "No email"}</p></td>
            <td className="max-w-xs break-words p-3">{draft.subject || "No subject"}<button type="button" className="mt-1 block underline" onClick={() => { setActive(draft.id); setStep(1); }}>Edit draft</button></td>
            <td className="max-w-xs break-words p-3">{draft.attachment ? `${draft.attachment.filename} · v${draft.attachment.version_no}` : "None"}</td>
            <td className="p-3">
              {issue ? <p className="text-on-warning-container">{issue}</p> : approved ? <span className="rounded-full bg-success-container px-2 py-1 text-label-sm text-on-success-container">Approved</span> :
                <button className={button} disabled={pending} onClick={() => run(async () => {
                  const response = await approveStudioDraft(draft.id, draft.revision);
                  if ("error" in response) setError(response.error ?? "Couldn’t approve draft.");
                  else router.refresh();
                })}>Approve draft</button>}
              {draft.recipient.verification_state === "risky" && <p className="mt-1 text-label-sm text-on-warning-container">Risky email address</p>}
              {!draft.recipient.email && <Link href={`/app/contacts?contact=${draft.contact_id}`} className="mt-1 block underline">Add email in Contacts</Link>}
            </td>
          </tr>;
        })}</tbody>
      </table>
    </div>}
  </>;
}

function AttachmentOptions({ resumes, extra }: { resumes: ResumeOption[]; extra?: Draft["attachment"] }) {
  return <>
    <option value="">No attachment</option>
    {resumes.flatMap(file => file.current ? [<option key={file.current.id} value={file.current.id}>{file.label} · v{file.current.version_no}</option>] : [])}
    {extra && !resumes.some(file => file.current?.id === extra.id) && <option value={extra.id}>{extra.filename} · v{extra.version_no} (saved version)</option>}
  </>;
}

function DraftEditor({ draft, resumes, setDirty, onReview }: { draft: Draft; resumes: ResumeOption[]; setDirty: (next: boolean) => void; onReview: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const [version, setVersion] = useState(draft.version_id ?? "");
  const [preview, setPreview] = useState<string | null>(null);
  const changed = subject !== draft.subject || body !== draft.body || version !== (draft.version_id ?? "");
  const attachmentOwner = version === draft.version_id ? draft.resume_id : resumes.find(file => file.current?.id === version)?.id;

  function track(nextSubject: string, nextBody: string, nextVersion: string) {
    setDirty(nextSubject !== draft.subject || nextBody !== draft.body || nextVersion !== (draft.version_id ?? ""));
  }

  return <form className={`${card} min-w-0 space-y-4 p-4`} onSubmit={event => {
    event.preventDefault();
    setError("");
    start(async () => {
      try {
        const response = await saveStudioDraft({ id: draft.id, revision: draft.revision, subject, body, version: version || null });
        if ("error" in response) setError(response.error ?? "Couldn’t save draft.");
        else { setDirty(false); router.refresh(); }
      } catch { setError("Couldn’t save draft."); }
    });
  }}>
    <header className="border-b border-outline pb-2">
      <h2 className="break-words font-display text-headline-sm">To · {contactName(draft.recipient)}</h2>
      <p className="break-words text-label-sm text-on-surface-muted">{draft.recipient.email || "No email"} {draft.recipient.company_name && `· ${draft.recipient.company_name}`}</p>
    </header>
    {!!draft.instructions && <p className="whitespace-pre-wrap break-words rounded-md bg-surface-subtle p-3 text-body-sm"><strong>Writing notes</strong><br />{draft.instructions}</p>}
    <label className={label}>Subject<input className={field} value={subject} maxLength={200} onChange={event => {
      setSubject(event.target.value); track(event.target.value, body, version);
    }} /></label>
    <label className={label}>Message body<textarea className={field} rows={12} value={body} maxLength={20000} onChange={event => {
      setBody(event.target.value); track(subject, event.target.value, version);
    }} /></label>
    <label className={label}>Exact résumé attachment<select className={field} value={version} onChange={event => {
      setVersion(event.target.value); setPreview(null); track(subject, body, event.target.value);
    }}><AttachmentOptions resumes={resumes} extra={draft.attachment} /></select></label>
    {attachmentOwner && version && <button type="button" className={button} disabled={pending} onClick={() => start(async () => {
      const url = await previewPdf(attachmentOwner, version);
      if (!url) setError("Couldn’t open the PDF.");
      else setPreview(url);
    })}>Preview exact PDF</button>}
    {preview && <a className="block underline underline-offset-4" href={preview} target="_blank" rel="noreferrer">Open private PDF preview</a>}
    {error && <p role="alert" className="text-body-sm text-on-warning-container">{error}</p>}
    <footer className="flex flex-wrap gap-2 border-t border-outline pt-3">
      <button className={primary} disabled={pending || !changed}>Save draft</button>
      {changed && <button type="button" className={button} disabled={pending} onClick={() => {
        setSubject(draft.subject); setBody(draft.body); setVersion(draft.version_id ?? ""); setPreview(null); setDirty(false);
      }}>Discard edits</button>}
      <button type="button" className={button} disabled={changed || pending} onClick={onReview}>Continue to review</button>
    </footer>
  </form>;
}
