"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { uploadResume } from "@/features/resumes/upload";
import { resumeCategories, type ResumeDraft } from "@/shared/onboarding";
import { WorkspaceIcon } from "./icons";

export function ResumeLibraryPanel({ resumes }: { resumes: ResumeDraft[] }) {
  const picker = useRef<HTMLInputElement>(null);
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, refresh] = useTransition();
  const router = useRouter();

  async function addFiles(files: File[]) {
    if (!files.length || lock.current) return;
    lock.current = true;
    setBusy(true);
    setFeedback("");
    setErrors([]);
    try {
      const failed: string[] = [];
      for (const file of files) {
        const error = await uploadResume(file);
        if (error) failed.push(`${file.name}: ${error}`);
      }
      setErrors(failed);
      const saved = files.length - failed.length;
      if (saved > 0) {
        setFeedback(`${saved} ${saved === 1 ? "PDF uploaded" : "PDFs uploaded"}.`);
        refresh(() => router.refresh());
      }
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  return (
    <div className="mt-4 space-y-4">
      <div className="rounded-md border border-dashed border-outline-strong bg-surface-subtle p-4">
        <input type="file" ref={picker} accept=".pdf,application/pdf" multiple className="sr-only" tabIndex={-1} aria-label="Select PDF resumes"
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            event.currentTarget.value = "";
            void addFiles(files);
          }} />
        <button type="button" onClick={() => picker.current?.click()} disabled={busy || pending}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-label-md text-on-primary hover:bg-primary-hover disabled:opacity-60">
          <WorkspaceIcon name="upload" />
          {busy ? "Uploading…" : "Browse PDF files"}
        </button>
        <p className="mt-2 text-label-sm text-on-surface-muted">PDF format up to 10 MB each.</p>
      </div>
      {feedback && <p role="status" className="text-body-sm text-success">{feedback}</p>}
      {errors.map((error, index) => <p role="alert" className="text-body-sm text-[#912018]" key={index}>{error}</p>)}
      {resumes.length ? (
        <ul aria-label="Uploaded resumes" className="max-h-64 divide-y divide-outline overflow-y-auto rounded-md border border-outline">
          {resumes.map((resume) => (
            <li key={resume.id} className="flex items-start gap-2 p-3">
              <WorkspaceIcon name="resumes" className="mt-0.5 size-4 shrink-0 text-on-surface-subtle" />
              <div className="min-w-0">
                <p className="break-words text-label-md">{resume.label}</p>
                <p className="text-label-sm text-on-surface-muted">{resumeCategories[resume.category]}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="text-body-sm text-on-surface-muted">No resumes uploaded yet.</p>}
    </div>
  );
}
