"use client";

import { useActionState } from "react";
import { saveAbout } from "@/server/onboarding/actions";
import { careerStages, type ProfileDraft } from "@/shared/onboarding";
import { BackLink, Field, NextButton, StepError, StepHeading, inputStyle, panelStyle } from "./ui";

export function AboutStep({ profile, email, year }: { profile: ProfileDraft | null; email: string; year: number }) {
  const [result, submit, pending] = useActionState(saveAbout, null);
  const years = [...new Set([
    ...(profile?.graduation_year ? [profile.graduation_year] : []),
    ...Array.from({ length: 18 }, (_, index) => year + 8 - index),
  ])].sort((a, b) => b - a);

  return (
    <>
      <StepHeading title="Let’s get to know you.">
        Share a few basics so Off Campus can personalise your workspace and draft outreach that sounds like you.
      </StepHeading>
      <form action={submit} className={`${panelStyle} gap-gutter-md`}>
        <Field id="full-name" label="Full name">
          <input id="full-name" name="fullName" autoComplete="name" required maxLength={120} defaultValue={profile?.full_name ?? ""} placeholder="Maya Lin" className={inputStyle} />
        </Field>
        <Field id="professional-email" label="Professional email">
          <input id="professional-email" name="professionalEmail" type="email" autoComplete="email" required maxLength={254}
            defaultValue={profile?.professional_email ?? email} aria-describedby="professional-email-hint" className={inputStyle} />
          <p id="professional-email-hint" className="text-label-sm text-on-surface-subtle">Used for your sender profile. You can connect Gmail later when you’re ready to send.</p>
        </Field>
        <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Field id="university" label="University or institution" optional>
              <input id="university" name="university" autoComplete="organization" maxLength={160} defaultValue={profile?.education?.institution ?? ""} placeholder="UC Berkeley" className={inputStyle} />
            </Field>
          </div>
          <Field id="grad-year" label="Grad year" optional>
            <select id="grad-year" name="graduationYear" defaultValue={profile?.graduation_year ?? ""} className={inputStyle}>
              <option value="">Select year</option>
              {years.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </Field>
        </div>
        <Field id="career-stage" label="Current career stage" optional>
          <select id="career-stage" name="careerStage" defaultValue={profile?.experience?.stage ?? ""} className={inputStyle}>
            <option value="">Select your current stage</option>
            {careerStages.map((stage) => <option key={stage}>{stage}</option>)}
          </select>
        </Field>
        <StepError message={result?.error} />
        <div className="flex items-center justify-between gap-3 border-t border-outline pt-gutter-md">
          <BackLink href="/" />
          <NextButton pending={pending} />
        </div>
      </form>
    </>
  );
}
