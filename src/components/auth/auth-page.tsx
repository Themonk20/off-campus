import Image from "next/image";
import Link from "next/link";
import { LegalNotice } from "@/components/ui/legal-notice";
import type { AuthMode, AuthState } from "@/shared/auth";
import { AuthForm } from "./auth-form";
import { AuthMessage } from "./auth-message";

const content = {
  signup: {
    title: "Your next chapter starts here.",
    introduction: "Discover relevant professionals, personalise your outreach, and build meaningful career connections beyond the job board.",
    accountQuestion: "Already have an account?",
    accountLink: "Log in",
    accountHref: "/login",
    artworkHeading: "Skip the black hole. Say hello to real humans.",
    artworkCopy: "Organise contacts, match the right resume, and review every email before it ever leaves your inbox.",
    captions: ["No mass blasts. No auto-sending.", "You stay in control"],
  },
  login: {
    title: "Welcome back",
    introduction: "Sign in to continue your outreach, review drafts, and track conversations.",
    accountQuestion: "New to Off Campus?",
    accountLink: "Create an account",
    accountHref: "/signup",
    artworkHeading: "Your outreach workspace, ready when you are.",
    artworkCopy: "Pick up saved contacts, resume recommendations, and personal email drafts without the clutter.",
    captions: ["Gmail access stays optional", "You stay in control"],
  },
};

export function AuthPage({ mode, notice = null }: { mode: AuthMode; notice?: AuthState }) {
  const copy = content[mode];

  return (
    <div className="grid min-h-dvh grid-cols-1 bg-surface text-on-surface antialiased lg:grid-cols-2">
      <main className="flex min-w-0 flex-col justify-between px-gutter-lg py-gutter-lg sm:px-gutter-xl md:px-section-sm lg:px-section-md lg:py-gutter-xl">
        <header className="mx-auto w-full max-w-md">
          <Link href="/" aria-label="Off Campus home" className="inline-flex rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-secondary-accent">
            <Image src="/landing/wordmark.webp" alt="" width={320} height={94} preload className="h-8 w-auto object-contain" />
          </Link>
        </header>

        <section className="mx-auto my-section-sm flex w-full max-w-md flex-col gap-gutter-lg" aria-labelledby="auth-heading">
          <div className="flex flex-col gap-gutter-sm">
            <h1 id="auth-heading" className="font-display text-headline-lg-mobile text-balance md:text-headline-lg">{copy.title}</h1>
            <p className="text-body-md text-pretty text-on-surface-muted">{copy.introduction}</p>
          </div>

          <AuthMessage state={notice} />
          <AuthForm mode={mode} />

          <p className="text-center text-body-sm text-on-surface-muted">
            {copy.accountQuestion}{" "}
            <Link href={copy.accountHref} className="rounded-sm font-medium text-on-surface underline decoration-outline-strong underline-offset-4 hover:decoration-on-surface">
              {copy.accountLink}
            </Link>
          </p>
        </section>

        <footer className="mx-auto w-full max-w-md border-t border-outline pt-gutter-md text-center text-label-sm text-balance text-on-surface-subtle">
          {mode === "signup" ? (
            <p>
              By creating an account, you agree to our{" "}
              <LegalNotice label="Terms of Service" className="cursor-pointer underline underline-offset-2 hover:text-on-surface">Terms of Service</LegalNotice>
              {" "}and{" "}
              <LegalNotice label="Privacy Policy" className="cursor-pointer underline underline-offset-2 hover:text-on-surface">Privacy Policy</LegalNotice>.
            </p>
          ) : <p>You approve every outreach email before it’s sent.</p>}
        </footer>
      </main>

      <aside className="hidden flex-col justify-between gap-gutter-xl border-l border-outline bg-surface-subtle p-gutter-xl lg:flex" aria-label="About Off Campus">
        <div className="flex justify-end">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-outline bg-surface-lilac-tint px-3 py-1 text-label-sm text-on-secondary">
            <span className="size-1.5 rounded-full bg-tertiary" aria-hidden="true" />
            Personal Career Outreach
          </span>
        </div>

        <div className="mx-auto my-auto flex w-full max-w-lg flex-col gap-gutter-lg">
          <div className="overflow-hidden rounded-lg border border-outline bg-surface-card shadow-sm">
            <Image src="/auth/world-beyond.webp" alt="Lilac ceramic arch wrapped in a flowing tangerine ribbon" width={1000} height={747}
              unoptimized loading="eager" className="block aspect-4/3 w-full object-cover" />
          </div>
          <div className="flex flex-col gap-gutter-xs px-gutter-xs">
            <h2 className="font-display text-headline-sm text-balance">{copy.artworkHeading}</h2>
            <p className="text-body-sm text-pretty text-on-surface-muted">{copy.artworkCopy}</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-outline pt-gutter-md text-label-sm text-on-surface-subtle">
          {copy.captions.map((caption) => <span key={caption}>{caption}</span>)}
        </div>
      </aside>
    </div>
  );
}
