"use client";

import { useActionState } from "react";
import { completeOnboarding } from "@/server/onboarding/actions";
import { onboardingHref, type ProfileDraft, type PreferenceDraft } from "@/shared/onboarding";
import { BackLink, NextButton, OnboardingIcon, StepError, panelStyle } from "./ui";

export function ReadyStep({ profile, preferences, files }: { profile: ProfileDraft; preferences: PreferenceDraft; files: number }) {
  const [result, submit, pending] = useActionState(completeOnboarding, null);

  return (
    <form action={submit} className={`${panelStyle} items-center text-center`}>
      <div className="relative grid size-16 place-items-center rounded-full border border-outline bg-surface-lilac-tint text-on-secondary">
        <OnboardingIcon name="check" className="size-7" />
        <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 size-3.5 rounded-full border-2 border-surface-card bg-tertiary" />
      </div>
      <div className="flex max-w-md flex-col gap-2">
        <h1 className="font-display text-headline-lg-mobile text-balance md:text-headline-lg">You’re ready to go beyond.</h1>
        <p className="text-body-md text-pretty text-on-surface-muted">Discover people, personalise your outreach and start building meaningful connections.</p>
      </div>
      <dl className="grid w-full grid-cols-1 gap-gutter-md rounded-md border border-outline bg-surface-subtle p-gutter-md text-left sm:grid-cols-3">
        <div className="min-w-0">
          <dt className="text-label-sm text-on-surface-subtle">Profile</dt>
          <dd className="mt-1 break-words text-label-md">{[profile.full_name, profile.education?.institution].filter(Boolean).join(" · ")}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-label-sm text-on-surface-subtle">Target roles</dt>
          <dd className="mt-1 break-words text-label-md">{preferences.target_roles.join(", ")}</dd>
        </div>
        <div>
          <dt className="text-label-sm text-on-surface-subtle">Resumes</dt>
          <dd className="mt-1 text-label-md">{files ? `${files} uploaded` : "No files uploaded"}</dd>
        </div>
      </dl>
      <NextButton pending={pending}>Open workspace</NextButton>
      <p className="max-w-md text-label-sm text-pretty text-on-surface-subtle">Gmail sending, AI personalisation and contact discovery are optional.</p>
      <StepError message={result?.error} />
      <div className="flex w-full justify-start border-t border-outline pt-gutter-md">
        <BackLink href={onboardingHref("resumes")} />
      </div>
    </form>
  );
}
