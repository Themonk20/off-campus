"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { WorkspaceAction } from "@/components/workspace/workspace-actions";
import { WorkspaceIcon } from "@/components/workspace/icons";
import { suppressContacts } from "@/server/contacts/actions";
import { contactName, contactSources, type Contact } from "@/shared/contacts";
import { ContactDrawer, VerificationBadge } from "./contact-drawer";

const button = "inline-flex min-h-9 items-center justify-center rounded-full border border-outline-strong bg-surface-card px-4 py-2 text-label-md hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-secondary-accent disabled:opacity-50";
const addButton = "inline-flex min-h-9 items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-label-md text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-secondary-accent";
const filter = "min-h-9 min-w-0 rounded-[8px] border border-outline-strong bg-surface-card px-3 py-2 text-body-sm focus-visible:outline-2 focus-visible:outline-secondary-accent";

type Props = {
  rows: Contact[];
  count: number | null;
  requested: Contact | null;
  requestedId: string | null;
  filters: { q: string; source: string; status: string; page: number };
  pageSize: number;
};

export function ContactsList({ rows, count, requested, requestedId, filters, pageSize }: Props) {
  const router = useRouter();
  const [drawer, setDrawer] = useState<Contact | null | undefined>(requested ?? undefined);
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const filtered = !!(filters.q || filters.source || filters.status);
  const allSelected = !!rows.length && rows.every(({ id }) => selected.includes(id));
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));

  function listHref(page: number) {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.source) params.set("source", filters.source);
    if (filters.status) params.set("status", filters.status);
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    return query ? `/app/contacts?${query}` : "/app/contacts";
  }

  function closeDrawer() {
    setDrawer(undefined);
    if (requestedId) window.history.replaceState(null, "", listHref(filters.page));
  }

  function saved() {
    setNotice("Contact saved.");
  }

  function markSelected() {
    start(async () => {
      setError("");
      try {
        const issue = await suppressContacts(selected);
        if (issue) setError(issue);
        else {
          setNotice("Selected contacts marked Do not contact.");
          setSelected([]);
          router.refresh();
        }
      } catch {
        setError("We couldn’t update the selected contacts.");
      }
    });
  }

  function select(id: string) {
    setSelected((previous) => previous.includes(id) ? previous.filter((selectedId) => selectedId !== id) : [...previous, id]);
  }

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-outline pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-headline-md">Contacts</h1>
            {count !== null && <span className="rounded-full border border-outline bg-surface-subtle px-2.5 py-0.5 text-label-sm text-on-surface-muted">
              {count} {filtered ? "matching" : "saved"}
            </span>}
          </div>
          <p className="mt-1 text-body-sm text-on-surface-muted">Your professional network, in one place.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <WorkspaceAction tool="import" className={button}>Import contacts</WorkspaceAction>
          <button type="button" onClick={() => setDrawer(null)} className={addButton}><WorkspaceIcon name="contactAdd" />Add contact</button>
        </div>
      </header>

      <form action="/app/contacts" className="flex flex-wrap gap-2" aria-label="Filter contacts">
        <input type="search" name="q" aria-label="Search contacts" placeholder="Search by name, company, role or email"
          maxLength={120} defaultValue={filters.q} className={`${filter} min-w-[min(100%,18rem)] flex-1`} />
        <select name="source" aria-label="Source" defaultValue={filters.source} className={filter}>
          <option value="">All sources</option>
          {Object.entries(contactSources).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select>
        <select name="status" aria-label="Outreach restriction" defaultValue={filters.status} className={filter}>
          <option value="">All restrictions</option>
          <option value="available">No restriction</option>
          <option value="suppressed">Do not contact</option>
        </select>
        <button className={button} type="submit">Search</button>
        {filtered && <Link href="/app/contacts" className={button}>Clear filters</Link>}
      </form>

      {notice && <p role="status" className="text-body-sm text-success">{notice}</p>}
      {error && <p role="alert" className="text-body-sm text-on-warning-container">{error}</p>}
      {requestedId && !requested && <p role="alert" className="text-body-sm text-on-warning-container">This contact is unavailable.</p>}

      {selected.length > 0 && <div className="flex flex-wrap items-center gap-3 rounded-md border border-outline bg-surface-lilac-tint px-3 py-2">
        <span aria-live="polite" className="text-label-md">{selected.length} selected</span>
        <Link href={`/app/studio?contacts=${selected.join(",")}`} className={button}>Prepare outreach</Link>
        <button type="button" className={button} onClick={markSelected} disabled={pending}>Mark as Do not contact</button>
        <button type="button" className={button} onClick={() => setSelected([])} disabled={pending}>Clear selection</button>
      </div>}

      {count === null ? <p role="alert" className="rounded-md border border-outline bg-surface-card p-6 text-body-sm">Contacts couldn’t load. Refresh to try again.</p>
        : rows.length === 0 ? (
          <section className="flex flex-col items-center gap-2 rounded-md border border-outline bg-surface-card p-8 text-center">
            <span className="grid size-10 place-items-center rounded-full bg-surface-lilac-tint text-on-secondary"><WorkspaceIcon name="contactAdd" /></span>
            <h2 className="text-label-lg">{filtered ? "No matching contacts" : "No contacts saved yet"}</h2>
            <p className="text-body-sm text-on-surface-muted">{filtered ? "Try a different search or clear your filters." : "Add someone you’d like to get in touch with."}</p>
            {filtered ? <Link className={button} href="/app/contacts">Clear filters</Link>
              : <button type="button" className={addButton} onClick={() => setDrawer(null)}>Add your first contact</button>}
          </section>
        ) : (
          <div role="region" aria-label="Contacts table" tabIndex={0} className="overflow-x-auto rounded-md border border-outline bg-surface-card focus-visible:outline-2 focus-visible:outline-secondary-accent">
            <table className="w-full min-w-[730px] text-left text-body-sm">
              <thead className="border-b border-outline bg-surface-subtle text-label-sm text-on-surface-muted">
                <tr>
                  <th scope="col" className="w-10 px-3 py-2"><input type="checkbox" aria-label="Select all contacts on this page" checked={allSelected}
                    onChange={() => setSelected(allSelected ? [] : rows.map(({ id }) => id))} className="size-4 accent-primary" /></th>
                  {["Full name", "Company", "Designation", "Professional email", "Verification"].map((label) => <th key={label} scope="col" className="px-3 py-2">{label}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {rows.map((row) => {
                  const checked = selected.includes(row.id);
                  return <tr key={row.id} className={checked ? "bg-surface-lilac-tint" : "hover:bg-surface-subtle"}>
                    <td className="px-3 py-2.5"><input type="checkbox" checked={checked} aria-label={`Select ${contactName(row)}`}
                      onChange={() => select(row.id)} className="size-4 accent-primary" /></td>
                    <td className="max-w-64 whitespace-normal break-words px-3 py-2.5 font-medium">
                      <button type="button" className="rounded-sm text-left underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-secondary-accent"
                        aria-haspopup="dialog" onClick={() => setDrawer(row)}>{contactName(row)}</button>
                    </td>
                    <td className="px-3 py-2.5">{row.company_name || "—"}</td>
                    <td className="px-3 py-2.5 text-on-surface-muted">{row.title || "—"}</td>
                    <td className="max-w-64 break-words px-3 py-2.5">{row.email || "—"}</td>
                    <td className="px-3 py-2.5"><div className="flex flex-wrap gap-1">
                      <VerificationBadge state={row.verification_state} />
                      {row.suppressed && <span className="rounded-full bg-warning-container px-2 py-0.5 text-label-sm text-on-warning-container">Do not contact</span>}
                    </div></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        )}

      {totalPages > 1 && <nav className="flex flex-wrap items-center justify-end gap-2" aria-label="Contacts pages">
        {filters.page > 1 && <Link href={listHref(filters.page - 1)} className={button}>Previous</Link>}
        <span className="px-2 text-label-sm text-on-surface-muted">Page {filters.page} of {totalPages}</span>
        {filters.page < totalPages && <Link href={listHref(filters.page + 1)} className={button}>Next</Link>}
      </nav>}

      {drawer !== undefined && <ContactDrawer contact={drawer} onClose={closeDrawer} onSaved={saved} />}
    </>
  );
}
