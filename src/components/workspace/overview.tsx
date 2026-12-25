import Link from "next/link";
import { contactName, type ContactSummary } from "@/shared/contacts";
import type { ResumeDraft } from "@/shared/onboarding";
import { WorkspaceIcon, type WorkspaceIconName } from "./icons";
import { WorkspaceAction, type WorkspaceTool } from "./workspace-actions";

const card = "rounded-md border border-outline bg-surface-card";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-accent";
const surfaceButton = `inline-flex min-h-9 items-center justify-center gap-2 rounded-[8px] border border-outline-strong bg-surface-card px-4 py-2 text-label-md hover:bg-surface-subtle ${focus}`;
const primaryButton = `inline-flex min-h-9 items-center justify-center gap-2 rounded-[8px] bg-primary px-4 py-2 text-label-md text-on-primary hover:bg-primary-hover ${focus}`;
const textButton = `w-fit rounded-sm text-label-md text-on-surface-muted underline decoration-outline-strong underline-offset-4 hover:text-on-surface ${focus}`;

const metrics = [
  ["Contacts saved", "contacts"], ["Drafts ready", "studio"], ["Emails sent", "outreach"],
  ["Replies received", "replies"], ["Interviews", "calendar"],
] as const;

const tasks = [
  { label: "Complete your profile" },
  { label: "Upload your first resume", tool: "resumes" },
  { label: "Discover or import contacts", href: "/app/contacts" },
  { label: "Connect Gmail", tool: "settings" },
  { label: "Prepare your first outreach", tool: "studio" },
] as const satisfies ReadonlyArray<{ label: string; tool?: WorkspaceTool | "resumes" | "studio"; href?: string }>;

const quickActions = [
  { label: "Discover people", description: "Search by company or LinkedIn URL", tool: "discover", icon: "discover" },
  { label: "Import CSV", description: "Extract names and emails into your table", tool: "import", icon: "upload" },
  { label: "Upload a resume", description: "Add a tailored PDF for role matching", tool: "resumes", icon: "resumes" },
] as const satisfies ReadonlyArray<{ label: string; description: string; tool: WorkspaceTool | "discover" | "resumes"; icon: WorkspaceIconName }>;

const integrations = [
  ["Gmail sending", "Not connected", "Connect"],
  ["Employee discovery", "Not configured", "Set up"],
  ["Email discovery credits", "Usage unavailable", "Configure"],
  ["AI writing assistant", "Not configured", "Set up"],
] as const;

function GettingStarted({ hasResume, hasContacts, statusAvailable }: { hasResume: boolean; hasContacts: boolean; statusAvailable: boolean }) {
  return (
    <section aria-labelledby="getting-started-title" className={`${card} flex flex-col gap-gutter-md p-gutter-md`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="getting-started-title" className="text-label-md">Getting started</h2>
          {statusAvailable && <span className="rounded-full bg-surface-lilac-tint px-2.5 py-0.5 text-label-sm text-on-secondary tabular-nums">
            {1 + Number(hasResume) + Number(hasContacts)} of {tasks.length} complete
          </span>}
        </div>
        <span className="hidden text-label-sm text-on-surface-subtle sm:inline">Complete at your own pace</span>
      </div>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-5">
        {tasks.map(({ label, ...task }, index) => {
          const tool = "tool" in task ? task.tool : undefined;
          const done = index === 0 || (index === 1 && hasResume) || (index === 2 && hasContacts);
          const next = index === (!hasResume ? 1 : hasContacts ? 3 : 2);
          const item = `flex min-h-10 w-full items-center gap-2 rounded-[8px] border px-2 py-2.5 text-left text-label-sm ${done
            ? "border-outline bg-surface-subtle text-on-surface-muted"
            : next ? "border-secondary-accent bg-surface-lilac-tint font-medium text-on-secondary"
              : "border-outline bg-surface-card"}`;
          return (
            <li key={label}>
              {done ? (
                <div className={item}>
                  <WorkspaceIcon name="check" className="size-4 shrink-0 text-success" />
                  <span className="sr-only">Complete: </span><span className="line-through">{label}</span>
                </div>
              ) : "href" in task ? (
                <Link href={task.href} className={`${item} hover:border-secondary-accent ${focus}`}>
                  <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full border border-outline-strong bg-surface-card" />
                  {label}
                </Link>
              ) : tool && (
                <WorkspaceAction tool={tool} className={`${item} hover:border-secondary-accent ${focus}`}>
                  <span className={`size-3.5 shrink-0 rounded-full border bg-surface-card ${next ? "border-secondary-accent" : "border-outline-strong"}`} aria-hidden="true" />
                  {label}
                </WorkspaceAction>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function RecentActivity({ resumes, unavailable }: { resumes: ResumeDraft[]; unavailable: boolean }) {
  const uploads = [...resumes].reverse().slice(0, 5);
  const formatDate = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <section aria-labelledby="activity-title" className="flex min-w-0 flex-col gap-2 xl:col-span-2">
      <h2 id="activity-title" className="font-display text-headline-sm">Recent outreach activity</h2>
      {uploads.length > 0 ? (
        <ul className={`${card} divide-y divide-outline`}>
          {uploads.map((resume) => (
            <li className="flex flex-wrap items-center justify-between gap-2 p-gutter-md" key={resume.id}>
              <div className="flex min-w-0 items-start gap-2">
                <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-surface-lilac-tint text-on-secondary"><WorkspaceIcon name="resumes" /></span>
                <div className="min-w-0">
                  <p className="text-label-md">Resume uploaded</p>
                  <p className="break-all text-label-sm text-on-surface-muted">{resume.label}</p>
                </div>
              </div>
              <time dateTime={resume.created_at} className="text-label-sm text-on-surface-subtle">{formatDate.format(new Date(resume.created_at))}</time>
            </li>
          ))}
        </ul>
      ) : (
        <div className={`${card} flex flex-col items-center gap-1 p-gutter-lg text-center sm:p-gutter-xl`}>
          <p className="text-label-md">{unavailable ? "Resume activity is temporarily unavailable" : "Your timeline is quiet for now"}</p>
          <p className="max-w-md text-body-sm text-pretty text-on-surface-muted">
            {unavailable ? "Refresh the overview to try again." : "Imported contacts, uploaded resumes, drafted emails, and replies will appear here in chronological order."}
          </p>
        </div>
      )}
    </section>
  );
}

export function WorkspaceOverview({ firstName, resumes, resumeStatusAvailable, contacts, contactCount }: {
  firstName: string;
  resumes: ResumeDraft[];
  resumeStatusAvailable: boolean;
  contacts: ContactSummary[];
  contactCount: number | null;
}) {
  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-gutter-md border-b border-outline pb-gutter-md">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-label-md break-words text-on-surface-muted">Welcome, {firstName}.</p>
          <h1 className="font-display text-headline-md text-balance">Your outreach workspace</h1>
          <p className="text-body-sm text-on-surface-muted">Make your next connection count.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <WorkspaceAction tool="import" className={`${surfaceButton} rounded-full`}><WorkspaceIcon name="upload" />Import contacts</WorkspaceAction>
          <WorkspaceAction tool="discover" className={`${primaryButton} rounded-full`}><WorkspaceIcon name="discover" />Discover people</WorkspaceAction>
        </div>
      </header>

      <GettingStarted hasResume={resumes.length > 0} hasContacts={!!contactCount} statusAvailable={resumeStatusAvailable && contactCount !== null} />

      <section aria-label="Outreach overview metrics">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-outline bg-outline xl:grid-cols-5">
          {metrics.map(([label, icon]) => (
            <div key={label} className="relative flex flex-col gap-0.5 bg-surface-card px-gutter-md py-3 first:rounded-tl-md last:col-span-2 xl:last:col-span-1">
              <dt className="pr-4 text-label-sm text-on-surface-muted">{label}</dt>
              <dd className="font-display text-headline-md text-on-surface-subtle tabular-nums">{icon === "contacts" ? contactCount ?? "—" : 0}</dd>
              <WorkspaceIcon name={icon} className="absolute right-4 top-1/2 size-4 -translate-y-1/2 text-on-surface-subtle" />
            </div>
          ))}
        </dl>
      </section>

      <section aria-label="Quick actions" className="grid grid-cols-1 gap-gutter-md xl:grid-cols-3">
        {quickActions.map(({ label, description, tool, icon }) => (
          <WorkspaceAction key={tool} tool={tool} className={`${card} flex min-w-0 items-center justify-between gap-3 p-gutter-md text-left hover:border-secondary-accent hover:bg-surface-lilac-tint ${focus}`}>
            <div className="flex min-w-0 items-center gap-2">
              <span className="grid size-9 shrink-0 place-items-center rounded-sm bg-surface-lilac-tint text-on-secondary"><WorkspaceIcon name={icon} /></span>
              <div>
                <p className="text-label-md">{label}</p>
                <p className="text-body-sm text-on-surface-muted">{description}</p>
              </div>
            </div>
            <WorkspaceIcon name="chevron" className="size-4 shrink-0 text-on-surface-subtle" />
          </WorkspaceAction>
        ))}
      </section>

      <section aria-labelledby="recent-contacts-title" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="recent-contacts-title" className="font-display text-headline-sm">Recent contacts</h2>
          <Link href="/app/contacts" className={textButton}>View all contacts</Link>
        </div>
        {contacts.length > 0 ? <ul className={`${card} divide-y divide-outline`}>
          {contacts.map((contact) => (
            <li key={contact.id}>
              <Link href={`/app/contacts?contact=${contact.id}`} className={`flex flex-wrap items-center justify-between gap-2 rounded-md px-4 py-3 hover:bg-surface-subtle ${focus}`}>
                <div className="min-w-0">
                  <p className="break-all text-label-md">{contactName(contact)}</p>
                  <p className="text-label-sm text-on-surface-muted">{[contact.title, contact.company_name].filter(Boolean).join(" · ")}</p>
                </div>
                {contact.suppressed && <span className="rounded-full bg-warning-container px-2 py-0.5 text-label-sm text-on-warning-container">Do not contact</span>}
              </Link>
            </li>
          ))}
        </ul> : contactCount === null ? <p className={`${card} p-6 text-body-sm`} role="alert">Recent contacts couldn’t load. Refresh to try again.</p> : (
        <div className={`${card} flex flex-col items-center gap-2 p-gutter-lg text-center sm:p-gutter-xl`}>
          <span className="grid size-10 place-items-center rounded-full bg-surface-lilac-tint text-on-secondary">
            <WorkspaceIcon name="contactAdd" className="size-5" />
          </span>
          <p className="text-label-lg">No contacts saved yet</p>
          <p className="max-w-md text-body-sm text-pretty text-on-surface-muted">
            Add someone you’d like to get in touch with or discover people at companies you admire.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <WorkspaceAction tool="discover" className={primaryButton}>Discover people</WorkspaceAction>
            <Link href="/app/contacts" className={surfaceButton}>Open contacts</Link>
          </div>
        </div>
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-gutter-lg xl:grid-cols-3">
        <RecentActivity resumes={resumes} unavailable={!resumeStatusAvailable} />
        <section aria-labelledby="integrations-title" className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="integrations-title" className="font-display text-headline-sm">Integrations &amp; usage</h2>
            <WorkspaceAction tool="settings" className={textButton}>Settings</WorkspaceAction>
          </div>
          <dl className={`${card} divide-y divide-outline`}>
            {integrations.map(([name, status, label]) => (
              <div key={name} className="relative flex flex-col gap-0.5 p-gutter-md pr-[96px]">
                <dt className="text-label-md">{name}</dt>
                <dd className="flex items-center gap-1.5 text-label-sm text-on-surface-muted">
                  {status !== "Usage unavailable" && <span className="size-1.5 rounded-full bg-outline-strong" aria-hidden="true" />}
                  {status}
                </dd>
                <WorkspaceAction tool="settings" label={`${label} ${name}`}
                  className={`absolute right-4 top-1/2 -translate-y-1/2 rounded-[8px] border border-outline-strong px-2.5 py-1 text-label-sm hover:bg-surface-subtle ${focus}`}>
                  {label}
                </WorkspaceAction>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
