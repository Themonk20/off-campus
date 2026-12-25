"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { WorkspaceIcon } from "@/components/workspace/icons";
import { uploadResume } from "@/features/resumes/upload";
import { editResume, previewPdf } from "@/server/resumes/actions";
import { resumeCategories } from "@/shared/onboarding";

type Version = { id: string; version_no: number; size_bytes: number; created_at: string; filename: string; parse_state: string; extracted_text: string | null };
export type LibraryResume = {
  id: string; label: string; category: keyof typeof resumeCategories; revision: number;
  current_version_id: string; versions: Version[];
};
const categories = Object.entries(resumeCategories);
const date = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const button = "rounded-full border border-outline-strong px-3 py-2 text-label-md hover:bg-surface-subtle disabled:opacity-50";
const primary = "rounded-full bg-primary px-4 py-2 text-label-md text-on-primary hover:bg-primary-hover disabled:opacity-50";
const input = "w-full rounded-md border border-outline-strong bg-surface-card px-3 py-2 text-body-sm";

export function ResumeLibrary({ files }: { files: LibraryResume[] }) {
  const router = useRouter();
  const picker = useRef<HTMLInputElement>(null);
  const target = useRef<string | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [category, setCategory] = useState("all");
  const [active, setActive] = useState<string>();
  const [tab, setTab] = useState<"pdf" | "info" | "versions" | "edit" | "remove">("pdf");
  const [preview, setPreview] = useState<{ url: string; versionId: string } | null>(null);
  const selected = files.find(file => file.id === active);
  const original = selected?.versions.find(version => version.id === selected.current_version_id);
  const visible = files.filter(file => category === "all" || file.category === category);

  function run(task: () => Promise<void>) {
    if (pending) return;
    setError("");
    setNotice("");
    start(async () => {
      try { await task(); }
      catch { setError("The request didn’t finish. Refresh and try again."); }
    });
  }

  function choose(id?: string) {
    target.current = id;
    picker.current?.click();
  }

  function upload(file: File, id?: string) {
    run(async () => {
      const issue = await uploadResume(file, id);
      if (issue) { setError(issue); return; }
      setNotice(id ? "New version uploaded. Previous versions are preserved." : "PDF uploaded.");
      setPreview(null);
      router.refresh();
    });
  }

  async function loadPreview(id: string, versionId: string) {
    setPreview(null);
    const url = await previewPdf(id, versionId);
    if (!url) { setError("Couldn’t open this PDF. Try again."); return; }
    setPreview({ url, versionId });
  }

  function open(file: LibraryResume, next: typeof tab) {
    setActive(file.id);
    setTab(next);
    setPreview(null);
    if (!dialog.current?.open) dialog.current?.showModal();
    if (next === "pdf" && file.current_version_id) run(() => loadPreview(file.id, file.current_version_id));
  }

  function change(file: LibraryResume, values: { label?: string; category?: string; restore?: string; archive?: boolean }) {
    run(async () => {
      const issue = await editResume({ id: file.id, revision: file.revision, ...values });
      if (issue) { setError(issue); return; }
      setPreview(null);
      if (values.archive) dialog.current?.close();
      setNotice(values.archive ? "Résumé removed from the active library." : "Résumé updated.");
      router.refresh();
    });
  }

  return <>
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-outline pb-4">
      <div><h1 className="font-display text-headline-md">Resume Library</h1>
        <p className="text-body-sm text-on-surface-muted">{files.length} {files.length === 1 ? "résumé" : "résumés"} · Original PDFs are preserved.</p></div>
      <button className={primary} disabled={pending} onClick={() => choose()}>Upload PDF resume</button>
    </header>
    <input ref={picker} type="file" accept=".pdf,application/pdf" aria-label="Select resume PDF" className="sr-only" tabIndex={-1}
      onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) upload(file, target.current); }} />
    <section className="rounded-md border border-dashed border-outline-strong bg-surface-card p-6 text-center"
      onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); const file = event.dataTransfer.files[0]; if (file) upload(file); }}>
      <span className="mx-auto mb-2 grid size-10 place-items-center rounded-full bg-surface-lilac-tint"><WorkspaceIcon name="upload" /></span>
      <h2 className="text-label-lg">Drop a PDF resume here</h2>
      <p className="mb-3 text-label-sm text-on-surface-muted">PDF only · Up to 10 MB</p>
      <button className={button} disabled={pending} onClick={() => choose()}>{pending ? "Working…" : "Choose PDF"}</button>
    </section>
    {notice && <p role="status" className="text-body-sm text-success">{notice}</p>}
    {error && <p role="alert" className="text-body-sm text-on-warning-container">{error}</p>}
    <nav className="flex flex-wrap gap-2" aria-label="Resume categories">
      {[["all", "All"], ...categories].map(([key, label]) => <button key={key} className={`${button} ${key === category ? "bg-surface-lilac-tint" : ""}`}
        aria-pressed={key === category} onClick={() => setCategory(key)}>{label} ({key === "all" ? files.length : files.filter(file => file.category === key).length})</button>)}
    </nav>
    <div className="grid gap-3 md:grid-cols-2">
      {!visible.length && <p className="rounded-md border border-outline bg-surface-card p-5 text-body-sm text-on-surface-muted">
        {files.length ? "No resumes in this category." : "Upload your first PDF to start your library."}
      </p>}
      {visible.map(file => {
        const current = file.versions.find(version => version.id === file.current_version_id);
        return <article className="space-y-3 rounded-md border border-outline bg-surface-card p-4" key={file.id}>
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-md bg-surface-lilac-tint"><WorkspaceIcon name="resumes" /></span>
            <div className="min-w-0">
              <button type="button" className="break-all text-left text-label-lg underline-offset-4 hover:underline" onClick={() => open(file, "pdf")}>{file.label}</button>
              <p className="text-label-sm text-on-surface-muted">{resumeCategories[file.category]}{current && ` · v${current.version_no} · ${Math.max(1, Math.round(current.size_bytes / 1024))} KB · ${date.format(new Date(current.created_at))}`}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={button} disabled={pending} onClick={() => open(file, "edit")}>Rename / Categorise</button>
            <button className={button} disabled={pending} onClick={() => choose(file.id)}>Replace PDF</button>
            <button className={button} disabled={pending} onClick={() => open(file, "versions")}>Version history ({file.versions.length})</button>
            <button className={button} disabled={pending} onClick={() => open(file, "remove")}>Remove</button>
          </div>
        </article>;
      })}
    </div>
    <dialog ref={dialog} aria-label="Resume details" className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-full max-w-xl overflow-y-auto border-l border-outline bg-surface-card p-5 text-on-surface backdrop:bg-primary/25">
      {selected && <>
        <header className="mb-4 flex items-start justify-between gap-3 border-b border-outline pb-3">
          <h2 className="break-all font-display text-headline-sm">{selected.label}</h2>
          <button type="button" aria-label="Close resume details" className={button} onClick={() => dialog.current?.close()}><WorkspaceIcon name="close" /></button>
        </header>
        {error && <p role="alert" className="mb-3 rounded-md bg-warning-container p-3 text-body-sm">{error}</p>}
        {tab === "edit" ? <form className="space-y-3" key={selected.id} onSubmit={event => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          change(selected, { label: String(data.get("label")), category: String(data.get("category")) });
        }}>
          <label className="block text-label-md">Resume name<input name="label" className={input} defaultValue={selected.label} maxLength={160} required /></label>
          <label className="block text-label-md">Category<select name="category" className={input} defaultValue={selected.category}>
            {categories.map(([key, label]) => <option value={key} key={key}>{label}</option>)}
          </select></label>
          <button className={primary} disabled={pending}>Save changes</button>
          {notice && <p role="status" className="text-body-sm text-success">{notice}</p>}
        </form> : tab === "remove" ? <div className="space-y-3">
          <p className="text-body-sm">Remove this résumé from the active library? Its PDF versions will be preserved privately.</p>
          <button className={primary} disabled={pending} onClick={() => change(selected, { archive: true })}>Remove from library</button>
        </div> : <>
          <div className="mb-4 flex flex-wrap gap-2">
            <button className={button} aria-pressed={tab === "pdf"} onClick={() => open(selected, "pdf")}>Original PDF</button>
            <button className={button} aria-pressed={tab === "info"} onClick={() => setTab("info")}>Extracted info</button>
            <button className={button} aria-pressed={tab === "versions"} onClick={() => setTab("versions")}>Versions ({selected.versions.length})</button>
          </div>
          {tab === "pdf" && <div className="space-y-2">
            {preview ? <>
              <a href={preview.url} target="_blank" rel="noreferrer" className="text-label-md underline underline-offset-4">Open original PDF</a>
              <iframe src={preview.url} title="Private original resume PDF" referrerPolicy="no-referrer" className="h-[66dvh] w-full rounded-md border border-outline" />
            </> : <p className="text-body-sm text-on-surface-muted">{pending ? "Loading PDF…" : "Select Original PDF to load a fresh preview."}</p>}
          </div>}
          {tab === "info" && <p className="whitespace-pre-wrap break-words text-body-sm text-on-surface-muted">{original?.extracted_text || "Extracted text is not available yet. You can still open the original PDF."}</p>}
          {tab === "versions" && <ul className="divide-y divide-outline rounded-md border border-outline">
            {[...selected.versions].sort((a, b) => b.version_no - a.version_no).map(version => <li key={version.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="min-w-0"><p className="break-all text-label-md">v{version.version_no} · {version.filename}</p>
                <p className="text-label-sm text-on-surface-muted">{date.format(new Date(version.created_at))}{version.id === selected.current_version_id ? " · Current" : ""}</p></div>
              <div className="flex flex-wrap gap-2">
                <button className={button} disabled={pending} onClick={() => { setTab("pdf"); run(() => loadPreview(selected.id, version.id)); }}>Preview v{version.version_no}</button>
                {version.id !== selected.current_version_id && <button className={button} disabled={pending}
                  onClick={() => change(selected, { restore: version.id })}>Restore v{version.version_no}</button>}
              </div>
            </li>)}
          </ul>}
        </>}
      </>}
    </dialog>
  </>;
}
