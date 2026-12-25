"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { WorkspaceIcon } from "@/components/workspace/icons";
import { fields, fieldKeys, mapRows, maxBytes, maxRows, parseCsv, reviewRows, suggestMapping, updateFields,
  type Choice, type Draft, type Duplicate, type Field } from "@/features/contacts/csv";

const card = "rounded-md border border-outline bg-surface-card";
const button = "inline-flex min-h-9 items-center justify-center rounded-full border border-outline-strong px-4 py-2 text-label-md hover:bg-surface-subtle disabled:opacity-50";
const primary = "inline-flex min-h-9 items-center justify-center rounded-full bg-primary px-4 py-2 text-label-md text-on-primary hover:bg-primary-hover disabled:opacity-50";
const input = "w-full min-w-0 rounded-[8px] border border-outline-strong bg-surface-card px-2.5 py-2 text-body-sm focus-visible:outline-2 focus-visible:outline-secondary-accent";
const steps = ["Upload file", "Map columns", "Review & fix", "Summary"];
const titles = ["Import contacts", "Map CSV columns", "Review & fix contacts", "Import complete"];
const pageSize = 25;
type Outcome = { line: number; outcome: "imported" | "updated" | "conflict" };
type Summary = { imported: number; updated: number; skipped: number; unresolved: number; leftovers: { row: Draft; reason: string }[] };
type Reviewed = ReturnType<typeof reviewRows>[number];

async function runImport(payload: object) {
  const response = await fetch("/api/contacts/import", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "The import request failed.");
  return result;
}

export function CsvImport() {
  const router = useRouter();
  const picker = useRef<HTMLInputElement>(null);
  const operation = useRef(false);
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<{ name: string; size: number; data: ReturnType<typeof parseCsv> }>();
  const [mapping, setMapping] = useState<(Field | "")[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [matches, setMatches] = useState<Duplicate[]>([]);
  const [choices, setChoices] = useState<Record<number, Choice>>({});
  const [filter, setFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<number>();
  const [stale, setStale] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<Summary>();
  const [attempt, setAttempt] = useState<{ action: "save"; id: string; filename: string;
    rows: (Draft & { id?: string; revision?: number; updates?: Field[] })[] }>();

  const reviewed = useMemo(() => reviewRows(drafts, matches), [drafts, matches]);
  const visible = reviewed.filter(row => filter === "All" || row.status === filter);
  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const currentPage = Math.min(page, pages);
  const selected = reviewed.filter(row => !row.invalid && !row.repeated && (
    row.duplicate ? !!choices[row.line]?.updates?.some(key => row.values[key].trim()) : choices[row.line]?.include !== false
  ));

  async function perform(callback: () => Promise<void>) {
    if (operation.current) return;
    operation.current = true;
    setBusy(true);
    setError("");
    try { await callback(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Something went wrong. Try again."); }
    finally { operation.current = false; setBusy(false); }
  }

  function chooseFile(next?: File) {
    if (!next) return;
    void perform(async () => {
      if (!next.name.toLowerCase().endsWith(".csv")) throw new Error("Choose a .csv spreadsheet.");
      if (next.size > maxBytes) throw new Error("Choose a CSV up to 10 MB.");
      const data = parseCsv(await next.text());
      setFile({ name: next.name, size: next.size, data });
      setMapping(suggestMapping(data.headers));
    });
  }

  function checkRows(next: Draft[]) {
    void perform(async () => {
      const result = await runImport({ action: "review", emails: next.flatMap(row => row.values.email.trim().length <= 254 ? [row.values.email.trim()] : []) });
      setDrafts(next);
      setMatches(result.matches);
      setStale(false);
      setStep(2);
      setPage(1);
    });
  }

  function changeField(row: Reviewed, key: Field, value: string) {
    setDrafts(previous => previous.map(item => item.line === row.line ? { ...item, values: { ...item.values, [key]: value } } : item));
    if (key === "email") {
      setStale(true);
      setChoices(previous => ({ ...previous, [row.line]: {} }));
    }
  }

  function confirm() {
    if (!file || stale || !consent || !selected.length) return;
    const request = attempt ?? {
      action: "save" as const, id: crypto.randomUUID(), filename: file.name,
      rows: selected.map(({ line, values, duplicate }) => ({
        line, values, id: duplicate?.id, revision: duplicate?.revision,
        updates: duplicate ? choices[line]?.updates : undefined,
      })),
    };
    setAttempt(request);
    void perform(async () => {
      const response = await runImport(request);
      const saved = new Map<number, Outcome["outcome"]>((response.results as Outcome[]).map(result => [result.line, result.outcome]));
      const leftovers = reviewed.flatMap(row => {
        const outcome = saved.get(row.line);
        if (outcome === "imported" || outcome === "updated") return [];
        return [{ row, reason: outcome === "conflict" ? "Contact changed during review" : row.invalid || (row.repeated ? "Repeated in this file" : row.duplicate ? "Duplicate skipped" : "Excluded during review") }];
      });
      setSummary({ imported: [...saved.values()].filter(value => value === "imported").length,
        updated: [...saved.values()].filter(value => value === "updated").length,
        skipped: leftovers.filter(({ row }) => !row.invalid && saved.get(row.line) !== "conflict").length,
        unresolved: leftovers.filter(({ row }) => row.invalid || saved.get(row.line) === "conflict").length, leftovers });
      setStep(3);
      setPage(1);
      router.refresh();
    });
  }

  const back = () => {
    if (busy || attempt) return;
    setError("");
    setStep(step - 1);
  };

  return <>
    <header className="space-y-2 border-b border-outline pb-4">
      {step === 0 || step === 3 ? <Link href="/app/contacts" className="text-label-md underline underline-offset-4">Back to Contacts</Link>
        : <button type="button" onClick={back} disabled={busy || !!attempt} className="text-label-md underline underline-offset-4 disabled:opacity-50">Back to {step === 1 ? "Upload" : "Mapping"}</button>}
      <h1 className="font-display text-headline-md">{titles[step]}</h1>
      <p className="text-body-sm text-on-surface-muted">{step === 0 ? "Upload a CSV spreadsheet to add contacts to your workspace."
        : step === 1 ? `Match columns from ${file?.name} to contact fields.`
          : `${drafts.length} records from ${file?.name}`}</p>
    </header>
    <ol aria-label="Import progress" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {steps.map((label, index) => <li key={label} aria-current={index === step ? "step" : undefined}
        className={`${card} flex items-center gap-2 p-2 text-label-sm ${index === step ? "border-secondary-accent bg-surface-lilac-tint" : "text-on-surface-muted"}`}>
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-subtle">{index < step ? <WorkspaceIcon name="check" /> : index + 1}</span>{label}
      </li>)}
    </ol>
    {error && <div role="alert" className="rounded-md border border-[#c28856] bg-warning-container p-3 text-body-sm text-on-warning-container">{error}</div>}

    {step === 0 && <>
      <div onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
        onDrop={event => { event.preventDefault(); setDragging(false); chooseFile(event.dataTransfer.files[0]); }}
        className={`flex flex-col items-center gap-3 rounded-md border border-dashed p-8 text-center ${dragging ? "border-secondary-accent bg-surface-lilac-tint" : "border-outline-strong bg-surface-card"}`}>
        <span className="grid size-10 place-items-center rounded-full bg-surface-lilac-tint"><WorkspaceIcon name="upload" /></span>
        <h2 className="text-label-lg">Drop your CSV file here</h2>
        <p className="text-body-sm text-on-surface-muted">Up to 10 MB and {maxRows.toLocaleString()} data rows. Include a header row.</p>
        <input ref={picker} type="file" accept=".csv,text/csv" aria-label="CSV file" className="sr-only" tabIndex={-1}
          onChange={event => { chooseFile(event.target.files?.[0]); event.target.value = ""; }} />
        <button type="button" className={button} disabled={busy} onClick={() => picker.current?.click()}>Browse files</button>
      </div>
      {file && <div className={`${card} flex items-center gap-3 p-4`}>
        <WorkspaceIcon name="resumes" />
        <div className="min-w-0"><p className="break-all text-label-md">{file.name}</p>
          <p className="text-label-sm text-on-surface-muted">{Math.max(1, Math.round(file.size / 1024))} KB · {file.data.rows.length} rows detected</p></div>
      </div>}
      <footer className="flex flex-wrap justify-end gap-2"><Link href="/app/contacts" className={button}>Cancel</Link>
        <button type="button" disabled={!file || busy} className={primary} onClick={() => setStep(1)}>Continue to column mapping</button></footer>
    </>}

    {step === 1 && file && <>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[570px] table-fixed text-left text-body-sm">
          <thead className="bg-surface-subtle text-label-sm text-on-surface-muted"><tr>
            <th className="p-3">Detected CSV column</th><th className="p-3">Sample values</th><th className="p-3">Off Campus field</th>
          </tr></thead>
          <tbody className="divide-y divide-outline">{file.data.headers.map((header, index) => (
            <tr key={index}>
              <td className="break-all p-3 font-medium">{header || `Column ${index + 1}`}</td>
              <td className="break-all p-3 text-on-surface-muted">{file.data.rows.slice(0, 2).map(row => row.cells[index]?.slice(0, 100)).filter(Boolean).join(" · ") || "—"}</td>
              <td className="p-3"><select aria-label={`Map column ${index + 1} ${header}`} className={input} value={mapping[index]}
                onChange={event => {
                  const next = event.target.value as Field | "";
                  setMapping(previous => previous.map((value, column) => column === index ? next : next && value === next ? "" : value));
                }}>
                <option value="">Skip column</option>
                {fieldKeys.map(key => <option key={key} value={key}>{fields[key]}</option>)}
              </select></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <footer className="flex flex-wrap justify-between gap-2"><button className={button} disabled={busy} onClick={back}>Back</button>
        <button className={primary} disabled={busy || (!mapping.includes("email") && !mapping.includes("full_name"))}
          onClick={() => { setChoices({}); setConsent(false); checkRows(mapRows(file.data.rows, mapping)); }}>
          {busy ? "Checking contacts…" : `Review ${file.data.rows.length} records`}
        </button></footer>
    </>}

    {step === 2 && <>
      <div className="flex flex-wrap gap-2">{["All", "Ready", "Duplicate", "Invalid"].map(item => (
        <button key={item} type="button" aria-pressed={filter === item} className={`${button} ${filter === item ? "border-secondary-accent bg-surface-lilac-tint" : ""}`}
          onClick={() => { setFilter(item); setPage(1); }}>{item} ({item === "All" ? reviewed.length : reviewed.filter(row => row.status === item).length})</button>
      ))}</div>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[720px] table-fixed text-left text-body-sm">
          <thead className="bg-surface-subtle text-label-sm text-on-surface-muted"><tr>
            <th className="w-16 p-3">Save</th><th className="w-36 p-3">Full name</th><th className="w-36 p-3">Company &amp; role</th>
            <th className="w-44 p-3">Professional email</th><th className="w-20 p-3">Source</th><th className="p-3">Status &amp; resolution</th>
          </tr></thead>
          <tbody className="divide-y divide-outline">
            {!visible.length && <tr><td colSpan={6} className="p-4 text-on-surface-muted">No rows match this filter.</td></tr>}
            {visible.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(row => {
              const updates = choices[row.line]?.updates ?? [];
              return <tr key={row.line} className="align-top">
                <td className="p-3"><input type="checkbox" aria-label={`Save row ${row.line}`} className="size-4 accent-primary"
                  checked={row.status === "Ready" ? choices[row.line]?.include !== false : updates.some(key => !!row.values[key].trim())}
                  disabled={row.status !== "Ready" || busy || !!attempt}
                  onChange={event => setChoices(previous => ({ ...previous, [row.line]: { include: event.target.checked } }))} /></td>
                <td className="break-all p-3">{row.values.full_name || "—"}</td>
                <td className="break-all p-3">{row.values.company_name || "—"}<p className="text-label-sm text-on-surface-muted">{row.values.title}</p></td>
                <td className="break-all p-3">{row.values.email || "—"}</td>
                <td className="p-3 text-label-sm">Row {row.line}</td>
                <td className="space-y-2 p-3">
                  <span className={`inline-block rounded-full px-2 py-0.5 text-label-sm ${row.status === "Ready" ? "bg-success-container text-on-success-container" : "bg-warning-container text-on-warning-container"}`}>{row.status}</span>
                  {row.invalid && <p className="text-label-sm">{row.invalid}</p>}
                  {row.repeated && <p className="text-label-sm">Repeated email in this file.</p>}
                  {row.duplicate && <fieldset disabled={busy || !!attempt} className="space-y-1">
                    <legend className="mb-1 text-label-sm">Existing contact{row.duplicate.full_name ? ` · ${row.duplicate.full_name}` : ""}</legend>
                    <p className="text-label-sm text-on-surface-muted">{updates.length ? "Update selected fields" : "Skip duplicate"}</p>
                    {updateFields.filter(key => !!row.values[key].trim()).map(key => <label key={key} className="flex items-center gap-1 text-label-sm">
                      <input type="checkbox" className="accent-primary" checked={updates.includes(key)} onChange={event => {
                        const next = event.target.checked ? [...updates, key] : updates.filter(item => item !== key);
                        setChoices(previous => ({ ...previous, [row.line]: { updates: next } }));
                      }} />{fields[key]}
                    </label>)}
                  </fieldset>}
                  <button type="button" className="text-label-sm underline underline-offset-4" aria-expanded={expanded === row.line}
                    onClick={() => setExpanded(expanded === row.line ? undefined : row.line)}>{expanded === row.line ? "Hide fields" : "Edit row"}</button>
                  {expanded === row.line && <div className="space-y-2">{fieldKeys.map(key => <label key={key} className="block text-label-sm">
                    {fields[key]}<input className={input} value={row.values[key]} disabled={busy || !!attempt}
                      onChange={event => changeField(row, key, event.target.value)} />
                  </label>)}</div>}
                </td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
      {pages > 1 && <div className="flex items-center justify-end gap-2 text-label-sm">
        <button className={button} disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
        Page {currentPage} of {pages}
        <button className={button} disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}>Next</button>
      </div>}
      <div className={`${card} flex flex-wrap items-center justify-between gap-3 p-4`}>
        <div className="space-y-2">
          <p className="text-label-md" aria-live="polite">{selected.length} selected · {selected.filter(row => row.duplicate).length} updates</p>
          <label className="flex gap-2 text-label-sm"><input type="checkbox" checked={consent} disabled={busy || !!attempt} onChange={event => setConsent(event.target.checked)} className="accent-primary" />
            I have permission to use these contact details.
          </label>
        </div>
        {stale ? <button type="button" className={primary} disabled={busy} onClick={() => checkRows(drafts)}>Recheck duplicates</button>
          : <button type="button" className={primary} disabled={busy || !selected.length || !consent} onClick={confirm}>
            {busy ? "Saving…" : attempt ? "Retry confirmation" : `Confirm import (${selected.length})`}
          </button>}
      </div>
    </>}

    {step === 3 && summary && <>
      <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {([["Imported", summary.imported], ["Updated", summary.updated], ["Skipped", summary.skipped], ["Unresolved", summary.unresolved]] as const)
          .map(([label, value]) => <div key={label} className={`${card} p-4`}><dt className="text-label-md text-on-surface-muted">{label}</dt><dd className="font-display text-headline-md">{value}</dd></div>)}
      </dl>
      {!!summary.leftovers.length && <section className={`${card} space-y-3 p-4`}>
        <h2 className="font-display text-headline-sm">Records not imported ({summary.leftovers.length})</h2>
        <ul className="max-h-80 divide-y divide-outline overflow-y-auto">{summary.leftovers.map(({ row, reason }) =>
          <li key={row.line} className="break-words py-2 text-body-sm">Row {row.line} · {row.values.full_name || row.values.email || "Unnamed contact"} · {reason}</li>)}</ul>
      </section>}
      <footer className="flex flex-wrap justify-end gap-2">
        <button className={button} onClick={() => { setStep(0); setFile(undefined); setSummary(undefined); setDrafts([]); setChoices({}); setMatches([]); setAttempt(undefined); setConsent(false); setFilter("All"); }}>Import another file</button>
        <Link href="/app/contacts" className={primary}>Return to Contacts</Link>
      </footer>
    </>}
  </>;
}
