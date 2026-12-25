import Image from "next/image";
import Link from "next/link";
import { HeroComputer } from "./hero-computer";
import { LegalNotice } from "@/components/ui/legal-notice";

export function Hero() {
  return (
    <section className="relative pt-section-sm lg:pt-section-md pb-section-sm lg:pb-section-md overflow-x-clip">
      <div className="hero-graph-grid absolute inset-0 pointer-events-none" aria-hidden="true" />
      <div className="relative z-10 max-w-5xl mx-auto px-gutter-lg lg:px-gutter-xl text-center flex flex-col items-center gap-gutter-lg">
        <h1 className="font-display text-display-hero-mobile lg:text-display-hero text-on-surface text-balance">
          Your career, beyond campus
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-tertiary ml-0.5 align-baseline" aria-hidden="true" />
        </h1>
        <p className="font-body text-body-lg text-on-surface-muted max-w-xl text-pretty">Discover the right people, make meaningful connections, and create opportunities beyond the job board.</p>
        <div className="flex flex-wrap items-center justify-center gap-gutter-md pt-gutter-xs">
          <a href="#product-showcase" className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-primary text-on-primary px-gutter-lg lg:px-gutter-xl py-3.5 transition-colors duration-state-change ease-state-change hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-accent focus-visible:ring-offset-2">
            <span className="text-label-lg">Find your people</span>
          </a>
          <a href="#how-it-works" className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-surface-card text-on-surface border border-outline-strong px-gutter-lg lg:px-gutter-xl py-3.5 transition-colors duration-state-change ease-state-change hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-accent focus-visible:ring-offset-2">
            <span className="text-label-lg">See how it works</span>
          </a>
        </div>
      </div>
      <HeroComputer />
    </section>
  );
}

export function Introduction() {
  return (
    <section className="py-section-sm lg:py-section-lg border-t border-outline">
      <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-xl-mobile lg:text-headline-xl text-on-surface text-balance">There is no single path to where you want to be.</h2>
          <p className="text-body-lg text-on-surface-muted max-w-xl text-pretty">Most meaningful roles never start with a cold application form. They begin with a thoughtful introduction, a shared curiosity, or a conversation with someone already doing the work.</p>
        </div>
        <div className="lg:col-span-5 flex flex-col gap-gutter-md pt-gutter-lg border-t lg:pt-0 lg:pl-gutter-xl lg:border-t-0 lg:border-l border-outline">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-secondary-accent" aria-hidden="true" />
            <span className="text-label-md text-on-surface">From possibility to action</span>
          </div>
          <p className="text-body-md text-on-surface-muted text-pretty">Off Campus brings employee discovery, your own contact lists, tailored resumes, and personal Gmail outreach into one calm workspace — without turning your search into mass automation.</p>
          <div className="flex items-center gap-gutter-sm pt-gutter-xs">
            <span className="inline-flex items-center rounded-full bg-surface-lilac-tint text-on-secondary px-3 py-1">
              <span className="text-label-sm">Personal workspace</span>
            </span>
            <span className="inline-flex items-center rounded-full bg-surface-tangerine-tint text-on-warning-container px-3 py-1">
              <span className="text-label-sm">You approve every send</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-section-sm lg:py-section-lg border-t border-outline">
      <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-xl flex flex-col gap-section-sm">
        <div className="max-w-2xl flex flex-col gap-gutter-sm">
          <span className="text-label-md text-on-surface-muted">How it works</span>
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">Three quiet steps from curiosity to conversation.</h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch">
          <div className="lg:col-span-4 bg-surface-card border border-outline rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <span className="text-label-md text-on-secondary tabular-nums">01 — Discover</span>
              <h3 className="font-headline text-headline-sm text-on-surface">Find the people behind the teams.</h3>
              <p className="text-body-sm text-on-surface-muted text-pretty">Find relevant professionals at companies you want to work with. Search by company, department and location, or import your own contacts.</p>
            </div>
            <div className="bg-surface border border-outline rounded-md p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm bg-surface-card border border-outline rounded-sm px-3 py-2">
                <div className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-[16px] text-on-surface-muted" aria-hidden="true">search</span>
                  <span className="text-ui-table text-on-surface">Notion · Product Design</span>
                </div>
                <span className="text-ui-caption text-on-surface-subtle">38 found</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-full bg-surface-lilac-tint text-on-secondary px-2.5 py-0.5 text-label-sm">San Francisco</span>
                <span className="rounded-full bg-surface-subtle text-on-surface-muted px-2.5 py-0.5 text-label-sm">Design</span>
                <span className="rounded-full bg-surface-subtle text-on-surface-muted px-2.5 py-0.5 text-label-sm">Manager+</span>
              </div>
            </div>
          </div>
          <div className="lg:col-span-4 bg-surface-card border border-outline rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <span className="text-label-md text-on-secondary tabular-nums">02 — Personalise</span>
              <h3 className="font-headline text-headline-sm text-on-surface">Pair the right resume with real context.</h3>
              <p className="text-body-sm text-on-surface-muted text-pretty">Upload your resumes and generate thoughtful, individual outreach emails using AI.</p>
            </div>
            <div className="bg-surface border border-outline rounded-md p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between bg-surface-lilac-tint border border-secondary-accent rounded-sm px-3 py-2">
                <div className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-[16px] text-on-secondary" aria-hidden="true">description</span>
                  <span className="text-ui-table text-on-secondary font-medium">Product_Resume_v3.pdf</span>
                </div>
                <span className="text-ui-caption text-on-secondary">AI match</span>
              </div>
              <p className="text-ui-caption text-on-surface-muted">Draft tailored for Staff Product Designer · no fabricated claims</p>
            </div>
          </div>
          <div className="lg:col-span-4 bg-surface-card border border-outline rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <span className="text-label-md text-on-secondary tabular-nums">03 — Connect</span>
              <h3 className="font-headline text-headline-sm text-on-surface">Review, send via Gmail, and follow through.</h3>
              <p className="text-body-sm text-on-surface-muted text-pretty">Review your messages, send them through Gmail and track the conversations that follow.</p>
            </div>
            <div className="bg-surface border border-outline rounded-md p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="text-ui-table text-on-surface font-medium">Maya Lin · Figma</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-success-container text-on-success-container px-2.5 py-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                  <span className="text-label-sm">Replied</span>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ui-table text-on-surface font-medium">Daniel Park · Linear</span>
                <span className="inline-flex items-center rounded-full bg-surface-lilac-tint text-on-secondary px-2.5 py-0.5">
                  <span className="text-label-sm">Referred</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function BrandStatement() {
  return (
    <section className="py-section-sm lg:py-section-lg border-t border-outline">
      <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <div className="lg:col-span-6 flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-xl-mobile lg:text-headline-xl text-on-surface text-balance">
            Good opportunities begin with human connections
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-tertiary ml-0.5 align-baseline" aria-hidden="true" />
          </h2>
          <p className="text-body-lg text-on-surface-muted max-w-lg text-pretty">You don’t need a hundred automated blasts. You need a thoughtful way to reach the people whose work inspires you.</p>
        </div>
        <div className="lg:col-span-6">
          <Image src="/landing/sculpture.webp" alt="Interlocking matte ceramic rings in soft lilac and warm ivory beside a satin tangerine ribbon and frosted glass sphere" className="w-full h-auto object-contain hero-sculpture-blend select-none pointer-events-none" width={1000} height={747} loading="lazy" />
        </div>
      </div>
    </section>
  );
}

export function FinalCallToAction() {
  return (
    <section id="get-started" className="py-section-sm lg:py-section-lg border-t border-outline">
      <div className="max-w-4xl mx-auto px-gutter-lg lg:px-gutter-xl text-center flex flex-col items-center gap-gutter-md">
        <h2 className="font-headline text-headline-xl-mobile lg:text-headline-xl text-on-surface text-balance">Your next opportunity starts with a conversation.</h2>
        <p className="text-body-lg text-on-surface-muted max-w-md text-pretty">Find the people who can help you take the next step.</p>
        <div className="pt-gutter-sm">
          <Link href="/signup" className="inline-flex items-center justify-center rounded-full bg-primary text-on-primary px-gutter-lg lg:px-gutter-xl py-3.5 transition-colors duration-state-change ease-state-change hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-accent focus-visible:ring-offset-2">
            <span className="text-label-lg">Get started</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export function MarketingFooter() {
  return (
    <footer className="relative bg-tertiary text-on-tertiary pt-section-sm lg:pt-section-lg pb-section-sm lg:pb-section-md overflow-hidden">
      <div className="relative z-10 max-w-7xl mx-auto px-gutter-lg lg:px-gutter-xl flex flex-col gap-section-sm lg:gap-section-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <p className="font-display text-headline-md text-on-tertiary max-w-sm text-balance">Thoughtful outreach, one conversation at a time.</p>
            <p className="text-body-sm text-on-tertiary/85 max-w-xs text-pretty">A personal career outreach workspace for discovering people, tailoring your story, and starting real conversations.</p>
          </div>
          <div className="lg:col-span-3 flex flex-col gap-gutter-sm">
            <span className="text-label-sm text-on-tertiary/75">Product</span>
            <a href="#how-it-works" className="text-body-sm text-on-tertiary hover:text-primary transition-colors duration-state-change">How it works</a>
            <a href="#features" className="text-body-sm text-on-tertiary hover:text-primary transition-colors duration-state-change">Features</a>
            <Link href="/login" className="w-fit text-body-sm text-on-tertiary hover:text-primary transition-colors duration-state-change">Log in</Link>
          </div>
          <div className="lg:col-span-4 flex flex-col gap-gutter-sm">
            <span className="text-label-sm text-on-tertiary/75">Legal &amp; Contact</span>
            <LegalNotice className="w-fit text-left text-body-sm text-on-tertiary hover:text-primary transition-colors duration-state-change" label="Privacy Policy">Privacy Policy</LegalNotice>
            <LegalNotice className="w-fit text-left text-body-sm text-on-tertiary hover:text-primary transition-colors duration-state-change" label="Terms of Service">Terms of Service</LegalNotice>
            <a href="mailto:hello@offcampus.app" className="text-body-sm text-on-tertiary hover:text-primary transition-colors duration-state-change">Contact</a>
          </div>
        </div>
        <div className="pt-gutter-xl border-t border-on-tertiary/15 flex items-center justify-between text-label-sm text-on-tertiary/80">
          <span>© 2026 Off Campus</span>
          <span>Built for meaningful career conversations</span>
        </div>
      </div>
      <div className="pointer-events-none select-none absolute inset-x-0 bottom-0 z-0 flex justify-center overflow-hidden" aria-hidden="true">
        <p className="w-full text-center whitespace-nowrap font-display font-extrabold text-on-primary/25 leading-[0.76] tracking-[-0.055em] footer-watermark">
          Off campus
          <span className="inline-block w-[0.13em] h-[0.13em] rounded-full bg-on-primary/25 ml-1 align-baseline" />
        </p>
      </div>
    </footer>
  );
}
