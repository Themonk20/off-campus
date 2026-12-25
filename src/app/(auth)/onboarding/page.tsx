import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AboutStep } from "@/components/onboarding/about-step";
import { PreferencesStep } from "@/components/onboarding/preferences-step";
import { ResumesStep } from "@/components/onboarding/resumes-step";
import { ReadyStep } from "@/components/onboarding/ready-step";
import { getPreferences, getProfile, getResumes, verifiedOnboardingAccount } from "@/server/onboarding/data";
import { onboardingHref, onboardingSteps, type OnboardingStep } from "@/shared/onboarding";

export const metadata: Metadata = { title: "Set up your workspace | Off Campus" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const account = await verifiedOnboardingAccount();
  if (!account) redirect("/login");

  const { client, user } = account;
  const [profileResult, preferencesResult, resumeResult, params] = await Promise.all([
    getProfile(client, user.id), getPreferences(client, user.id), getResumes(client, user.id), searchParams,
  ]);
  const profile = profileResult.data;
  const preferences = preferencesResult.data;
  const files = resumeResult.data ?? [];

  if (profileResult.error || preferencesResult.error || resumeResult.error) {
    return <main className="mx-auto max-w-xl px-gutter-lg py-section-sm">
      <h1 className="font-display text-headline-lg-mobile">We couldn’t load your setup.</h1>
      <p className="my-3 text-body-md text-on-surface-muted">Your progress is saved. Please try again.</p>
      <a href="/onboarding" className="underline underline-offset-4">Reload onboarding</a>
    </main>;
  }

  if (profile?.onboarding_completed_at) redirect("/app");
  const nextStep: OnboardingStep = !profile ? "about"
    : !preferences?.target_roles.length ? "preferences"
    : !profile.resumes_reviewed_at ? "resumes"
    : "ready";
  const requested = onboardingSteps.find((step) => step === params.step);
  const step = requested ?? nextStep;

  if (onboardingSteps.indexOf(step) > onboardingSteps.indexOf(nextStep)) redirect(onboardingHref(nextStep));

  const index = onboardingSteps.indexOf(step);
  return (
    <div className="flex min-h-dvh flex-col bg-surface text-on-surface antialiased">
      <header className="border-b border-outline">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-gutter-lg py-gutter-md">
          <Link href="/" aria-label="Off Campus home" className="shrink-0 rounded-sm">
            <Image src="/landing/wordmark.webp" width={320} height={94} alt="" className="h-8 w-auto" />
          </Link>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <span className="text-label-sm text-on-surface-muted">Step {index + 1} of {onboardingSteps.length}</span>
            <div aria-hidden="true" className="flex gap-1">
              {onboardingSteps.map((item, position) => (
                <span key={item} className={`h-1.5 w-4 rounded-full sm:w-6 ${position === index ? "bg-primary" : position < index ? "bg-secondary-accent" : "bg-outline"}`} />
              ))}
            </div>
          </div>
        </div>
      </header>
      <main className="flex flex-1 flex-col justify-center px-gutter-lg py-section-sm">
        <div className="mx-auto flex w-full max-w-xl flex-col gap-gutter-lg">
          {step === "about" && <AboutStep profile={profile} email={user.email} year={new Date().getUTCFullYear()} />}
          {step === "preferences" && <PreferencesStep preferences={preferences} />}
          {step === "resumes" && <ResumesStep files={files} />}
          {step === "ready" && profile && preferences && <ReadyStep profile={profile} preferences={preferences} files={files.length} />}
        </div>
      </main>
    </div>
  );
}
