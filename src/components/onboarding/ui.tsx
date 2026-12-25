import Link from "next/link";
import type { ReactNode } from "react";

export const inputStyle = "min-w-0 w-full rounded-[8px] border border-outline-strong bg-surface-card px-gutter-md py-2.5 text-body-md focus-visible:border-secondary-accent focus-visible:outline-2 focus-visible:outline-secondary-accent/45";
export const panelStyle = "flex flex-col gap-gutter-lg rounded-lg border border-outline bg-surface-card p-gutter-lg shadow-sm sm:p-gutter-xl";
export const primaryStyle = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-gutter-lg py-2.5 text-label-lg text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-accent disabled:opacity-60";
export const secondaryStyle = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-outline-strong bg-surface-card px-4 py-2 text-label-md hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-accent disabled:opacity-60";

export function OnboardingIcon({ name, className = "size-4" }: { name: "back" | "next" | "upload" | "document" | "remove" | "check"; className?: string }) {
  const paths = {
    back: "m15 18-6-6 6-6",
    next: "M5 12h14m-7-7 7 7-7 7",
    upload: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m14-7-5-5-5 5m5-5v12",
    document: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm0 0v6h6",
    remove: "M3 6h18m-2 0-1 14H6L5 6m4 0V3h6v3",
    check: "m20 6-11 11-5-5",
  };

  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d={paths[name]} />
  </svg>;
}

export function StepHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <h1 className="font-display text-headline-lg-mobile text-balance md:text-headline-lg">{title}</h1>
      <p className="text-body-md text-pretty text-on-surface-muted">{children}</p>
    </div>
  );
}

export function Field({ id, label, optional = false, children }: { id: string; label: string; optional?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-gutter-xs">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-label-md">{label}</label>
        {optional && <span className="text-label-sm text-on-surface-subtle">Optional</span>}
      </div>
      {children}
    </div>
  );
}

export function BackLink({ href }: { href: string }) {
  return <Link href={href} className="inline-flex min-h-11 items-center gap-1.5 rounded-sm px-2 text-label-lg text-on-surface-muted hover:bg-surface-subtle hover:text-on-surface">
    <OnboardingIcon name="back" />
    Back
  </Link>;
}

export function NextButton({ pending, children = "Continue" }: { pending: boolean; children?: ReactNode }) {
  return <button type="submit" disabled={pending} className={primaryStyle}>{children}<OnboardingIcon name="next" /></button>;
}

export function StepError({ message }: { message?: string }) {
  return message ? <p role="alert" className="rounded-md border border-[#ba1a00]/25 bg-[#fff0ed] px-4 py-3 text-body-sm text-[#410002]">{message}</p> : null;
}
