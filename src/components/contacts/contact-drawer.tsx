"use client";

import Link from "next/link";
import { cloneElement, useEffect, useId, useRef, useState, useTransition, type FormEvent, type ReactElement } from "react";
import { saveContact } from "@/server/contacts/actions";
import { contactName, contactSources, verificationLabels, type Contact, type ContactResult } from "@/shared/contacts";
import { WorkspaceIcon } from "@/components/workspace/icons";

const fieldStyle = "min-w-0 rounded-[8px] border border-outline-strong bg-surface px-3 py-2 text-body-sm text-on-surface focus-visible:outline-2 focus-visible:outline-secondary-accent";
const secondary = "rounded-full border border-outline-strong px-4 py-2 text-label-md hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-secondary-accent disabled:opacity-60";
const primary = "rounded-full bg-primary px-5 py-2 text-label-md text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-accent disabled:opacity-60";

export function VerificationBadge({ state }: { state: Contact["verification_state"] }) {
  const tone = state === "verified" ? "bg-success-container text-on-success-container"
    : state === "risky" || state === "invalid" ? "bg-warning-container text-on-warning-container"
    : "bg-surface-subtle text-on-surface-muted";
  return <span className={`inline-block rounded-full px-2 py-0.5 text-label-sm ${tone}`}>{verificationLabels[state]}</span>;
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: ReactElement<{ id?: string }> }) {
  const id = useId();
  return <div className={`flex min-w-0 flex-col gap-1 ${wide ? "col-span-2" : ""}`}>
    <label htmlFor={id} className="text-label-sm text-on-surface-muted">{label}</label>
    {cloneElement(children, { id })}
  </div>;
}

export function ContactDrawer({ contact, onClose, onSaved }: {
  contact: Contact | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "add">(contact ? "view" : "add");
  const [result, setResult] = useState<Extract<ContactResult, { ok: false }> | null>(null);
  const [pending, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const departments = useId();
  const record = mode === "add" ? null : contact;
  const readonly = mode === "view";

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  function dismiss() {
    dialog.current?.close();
    onClose();
  }

  function changeMode(next: typeof mode) {
    setResult(null);
    setMode(next);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readonly || pending) return;
    const data = new FormData(event.currentTarget);
    start(async () => {
      try {
        const response = await saveContact(record ? { id: record.id, revision: record.revision } : null, data);
        if (!response.ok) setResult(response);
        else {
          dismiss();
          onSaved();
        }
      } catch {
        setResult({ ok: false, message: "We couldn’t save this contact. Please try again." });
      }
    });
  }

  return (
    <dialog ref={dialog} aria-labelledby={title} onCancel={(event) => {
        event.preventDefault();
        if (!pending) dismiss();
      }}
      className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-full max-w-[480px] border-l border-outline bg-surface-card text-on-surface backdrop:bg-primary/25">
      <form onSubmit={save} method="post" className="flex h-full min-h-0 flex-col">
        <header className="shrink-0 space-y-2 border-b border-outline px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h2 id={title} className="min-w-0 break-all font-display text-headline-sm">{record ? contactName(record) : "Add contact"}</h2>
              {record && <VerificationBadge state={record.verification_state} />}
              {record?.suppressed && <span className="rounded-full bg-warning-container px-2 py-0.5 text-label-sm text-on-warning-container">Do not contact</span>}
            </div>
            <button type="button" aria-label="Close contact drawer" disabled={pending} onClick={dismiss}
              className="grid size-9 shrink-0 place-items-center rounded-sm text-on-surface-muted hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-secondary-accent">
              <WorkspaceIcon name="close" />
            </button>
          </div>
          {contact && <div role="group" aria-label="Drawer mode" className="inline-flex flex-wrap gap-0.5 rounded-[8px] border border-outline bg-surface p-0.5">
            {([["view", "View"], ["edit", "Edit contact"], ["add", "+ New contact"]] as const).map(([target, label]) => (
              <button key={target} type="button" aria-pressed={mode === target} disabled={pending}
                onClick={() => changeMode(target)}
                className={`rounded-sm px-3 py-1 text-label-sm hover:text-on-surface ${mode === target ? "bg-surface-card font-medium shadow-sm" : "text-on-surface-muted"}`}>
                {label}
              </button>
            ))}
          </div>}
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-6">
          {result && <div role="alert" className="rounded-md border border-[#c28856] bg-warning-container p-3 text-on-warning-container">
            {result.duplicateId && <p className="text-label-md">Duplicate email detected</p>}
            <p className="text-body-sm">{result.message}</p>
            {result.duplicateId && <Link href={`/app/contacts?contact=${result.duplicateId}`} onClick={(event) => {
                if (contact?.id === result.duplicateId) {
                  event.preventDefault();
                  changeMode("view");
                }
              }}
              className="mt-1 inline-block text-label-md underline underline-offset-4">Open existing contact</Link>}
          </div>}

          <fieldset key={mode} disabled={pending} className="grid min-w-0 grid-cols-2 gap-x-2 gap-y-3">
            <legend className="sr-only">Professional information</legend>
            <Field label="Full name" wide><input name="full_name" maxLength={160} readOnly={readonly} defaultValue={record?.full_name ?? ""} className={fieldStyle} /></Field>
            <Field label="Company"><input name="company_name" maxLength={160} readOnly={readonly} defaultValue={record?.company_name ?? ""} className={fieldStyle} /></Field>
            <Field label="Designation"><input name="title" maxLength={160} readOnly={readonly} defaultValue={record?.title ?? ""} className={fieldStyle} /></Field>
            <Field label="Department">
              <input name="department" list={readonly ? undefined : departments} maxLength={100} readOnly={readonly} defaultValue={record?.department ?? ""} className={fieldStyle} />
            </Field>
            <datalist id={departments}>{["Design", "Product", "Engineering", "Analytics", "Operations", "HR / Talent", "Marketing"].map((name) => <option value={name} key={name} />)}</datalist>
            <Field label="Location"><input name="location" maxLength={160} readOnly={readonly} defaultValue={record?.location ?? ""} className={fieldStyle} /></Field>
            <Field label="Professional email" wide><input name="email" type="email" maxLength={254} readOnly={readonly}
              defaultValue={record?.email ?? ""} aria-invalid={!!result?.duplicateId} className={fieldStyle} /></Field>
            <Field label="LinkedIn / Profile URL" wide><input name="profile_url" type="url" maxLength={500} readOnly={readonly} defaultValue={record?.profile_url ?? ""} className={fieldStyle} /></Field>
            <Field label="Notes" wide><textarea name="notes" rows={3} maxLength={2000} readOnly={readonly} defaultValue={record?.notes ?? ""} className={`${fieldStyle} resize-y`} /></Field>
            <label className="col-span-2 flex items-start justify-between gap-3 rounded-md border border-outline bg-surface p-3.5">
              <span>
                <span className="block text-label-md">Mark as Do not contact</span>
                <span className="block text-label-sm text-on-surface-muted">Flags this contact for exclusion from outreach.</span>
              </span>
              <input name="suppressed" type="checkbox" disabled={readonly || pending} defaultChecked={record?.suppressed ?? false}
                aria-label="Mark as Do not contact" className="mt-0.5 size-4 shrink-0 accent-primary" />
            </label>
          </fieldset>

          {record && <p className="border-t border-outline pt-2 text-label-sm text-on-surface-subtle">Source · {contactSources[record.source_kind]}</p>}
        </div>

        <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-outline bg-surface px-4 py-4 sm:px-6">
          <button type="button" disabled={pending} className={secondary} onClick={dismiss}>{readonly ? "Close" : "Cancel"}</button>
          {readonly ? <button key="edit" type="button" className={primary} onClick={() => changeMode("edit")}>Edit contact</button>
            : <button key="save" type="submit" className={primary} disabled={pending}>{pending ? "Saving…" : record ? "Save changes" : "Save contact"}</button>}
        </footer>
      </form>
    </dialog>
  );
}
