"use client";

import { useRouter } from "next/navigation";
import { useActionState, useRef, useState, useTransition } from "react";
import { archiveOnboardingResume, reviewResumes } from "@/server/onboarding/actions";
import { onboardingHref, resumeCategories, type ResumeDraft } from "@/shared/onboarding";
import { uploadResume } from "@/features/resumes/upload";
import { BackLink, NextButton, OnboardingIcon, StepError, StepHeading, inputStyle, panelStyle, secondaryStyle } from "./ui";

export function ResumesStep({ files }: { files: ResumeDraft[] }) {
  const input = useRef<HTMLInputElement>(null);
  const lock = useRef(false);
  const router = useRouter();
  const [result, submit, saving] = useActionState(reviewResumes, null);
  const [busy, setBusy] = useState(false);
  const [refreshing, refresh] = useTransition();
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const pending = busy || refreshing || saving;

  async function upload(selected: FileList | null) {
    if (!selected?.length || lock.current || pending) return;
    const queue = Array.from(selected);
    lock.current = true;
    setBusy(true);
    setErrors([]);
    const failures: string[] = [];

    try {
      for (const file of queue) {
        const error = await uploadResume(file);
        if (error) failures.push(`${file.name}: ${error}`);
      }
    } finally {
      lock.current = false;
      setBusy(false);
      setErrors(failures);
      refresh(() => router.refresh());
    }
  }

  function remove(id: string) {
    refresh(async () => {
      try {
        const response = await archiveOnboardingResume(id);
        setErrors(response?.error ? [response.error] : []);
      } catch {
        setErrors(["We couldn’t remove this résumé from setup. Please try again."]);
      }
    });
  }

  return (
    <>
      <StepHeading title="Add your resumes">
        Add PDFs tailored to different roles. You can upload them now or continue without a résumé.
      </StepHeading>
      <form action={submit} className={panelStyle} aria-busy={pending}>
        <div className={`flex flex-col items-center gap-gutter-sm rounded-md border border-dashed p-gutter-lg text-center ${dragging ? "border-secondary-accent bg-surface-lilac-tint" : "border-outline-strong bg-surface-subtle"}`}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => { event.preventDefault(); setDragging(false); void upload(event.dataTransfer.files); }}>
          <span className="grid size-10 place-items-center rounded-full border border-outline bg-surface-lilac-tint text-on-secondary">
            <OnboardingIcon name="upload" className="size-5" />
          </span>
          <p className="text-label-lg">Drop PDF resumes here</p>
          <p className="text-body-sm text-on-surface-muted">PDF format up to 10 MB each.</p>
          <input ref={input} aria-label="PDF resumes" tabIndex={-1} type="file" accept=".pdf,application/pdf" multiple className="sr-only"
            onChange={(event) => {
              void upload(event.currentTarget.files);
              event.currentTarget.value = "";
            }} />
          <button type="button" disabled={pending} className={secondaryStyle} onClick={() => input.current?.click()}>Browse PDF files</button>
          {busy && <p role="status" className="text-label-sm text-on-surface-muted">Uploading PDFs…</p>}
        </div>

        <section aria-label="Uploaded resumes" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-label-md">Uploaded files</h2>
            <span aria-live="polite" className="text-label-sm text-on-surface-subtle">{files.length} {files.length === 1 ? "file" : "files"}</span>
          </div>
          {!files.length && <p className="text-body-sm text-on-surface-muted">No files uploaded yet.</p>}
          {files.map((file) => (
            <article key={file.id} className="flex flex-col gap-gutter-sm rounded-md border border-outline p-gutter-md">
              <div className="flex items-start gap-gutter-sm">
                <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-surface-lilac-tint text-on-secondary"><OnboardingIcon name="document" /></span>
                <div className="min-w-0 flex-1">
                  <p className="break-all text-label-md">{file.label}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-label-sm text-on-surface-subtle">
                    <span className="rounded-full bg-success-container px-2 py-0.5 text-on-success-container">Uploaded</span>
                    {file.current ? `${Math.max(1, Math.round(file.current.size_bytes / 1024))} KB` : ""}
                  </p>
                </div>
                <button type="button" disabled={pending} className="grid size-9 shrink-0 place-items-center rounded-sm text-on-surface-muted hover:bg-surface-subtle"
                  aria-label={`Remove ${file.label} from setup`} onClick={() => remove(file.id)}>
                  <OnboardingIcon name="remove" />
                </button>
              </div>
              <div className="flex flex-col gap-1 border-t border-outline pt-2 sm:flex-row sm:items-center sm:gap-4">
                <label htmlFor={`category-${file.id}`} className="shrink-0 text-label-sm text-on-surface-muted">Target role category</label>
                <select id={`category-${file.id}`} name={`category:${file.id}`} defaultValue={file.category} className={`${inputStyle} text-body-sm`}>
                  {Object.entries(resumeCategories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
            </article>
          ))}
        </section>
        {errors.map((error, index) => <StepError key={index} message={error} />)}
        <StepError message={result?.error} />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline pt-gutter-md">
          <BackLink href={onboardingHref("preferences")} />
          <div className="flex flex-wrap items-center gap-2">
            <button name="intent" value="skip" type="submit" disabled={pending} className="min-h-11 rounded-sm px-2 text-label-lg text-on-surface-muted hover:bg-surface-subtle disabled:opacity-60">Skip for now</button>
            <NextButton pending={pending} />
          </div>
        </div>
      </form>
    </>
  );
}
