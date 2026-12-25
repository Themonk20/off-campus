"use client";

import { useId, useRef, type ReactNode } from "react";

const notices = {
  "Privacy Policy": "The privacy policy will be available before Off Campus opens for registration.",
  "Terms of Service": "The terms of service will be available before Off Campus opens for registration.",
};

type Props = {
  label: keyof typeof notices;
  className?: string;
  children: ReactNode;
};

export function LegalNotice({ label, className, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        {children}
      </button>
      <dialog ref={dialog} aria-labelledby={titleId} className="legal-dialog border border-outline bg-surface-card text-on-surface">
        <h2 id={titleId} className="font-headline text-headline-sm">{label}</h2>
        <p className="mt-2 text-body-sm text-on-surface-muted">{notices[label]}</p>
        <form method="dialog" className="mt-5">
          <button className="rounded-full bg-primary px-5 py-2 text-label-lg text-on-primary">Close</button>
        </form>
      </dialog>
    </>
  );
}
