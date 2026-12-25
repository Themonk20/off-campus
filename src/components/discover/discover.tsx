"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { EmailFinder } from "./email-finder";
import { WorkspaceIcon } from "@/components/workspace/icons";
import { findCompanies, findPeople, savePeople } from "@/server/discover/actions";
import { sampleCompany, type Company, type Person } from "@/shared/discover";

const card = "rounded-md border border-outline bg-surface-card";
const input = "min-w-0 rounded-[8px] border border-outline-strong bg-surface-card px-3 py-2 text-body-sm focus-visible:outline-2 focus-visible:outline-secondary-accent";
const button = "rounded-full border border-outline-strong px-4 py-2 text-label-md hover:bg-surface-subtle disabled:opacity-50";
const primary = "rounded-full bg-primary px-4 py-2 text-label-md text-on-primary hover:bg-primary-hover disabled:opacity-50";

export function Discover({ live, contactCount, finder }: { live: boolean; contactCount: number | null; finder: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [companies, setCompanies] = useState<Company[] | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [role, setRole] = useState("");
  const [location, setLocation] = useState("");
  const [active, setActive] = useState({ role: "", location: "" });
  const [people, setPeople] = useState<Person[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lookup, setLookup] = useState<{ name?: string; domain?: string }>();
  const [pending, start] = useTransition();
  const selectable = people.filter(person => person.name && !person.saved);

  function run(task: () => Promise<void>) {
    setError("");
    setNotice("");
    start(async () => {
      try { await task(); }
      catch { setError("Something went wrong. Try again."); }
    });
  }

  async function load(target: Company, filters: typeof active, nextPage: number) {
    const result = await findPeople({ companyId: target.id, ...filters, page: nextPage });
    if ("error" in result) { setError(result.error ?? "Couldn’t load people."); return; }
    setCompany(target);
    setPeople(result.people);
    setTotal(result.total);
    setPage(nextPage);
    setActive(filters);
    setSelected([]);
  }

  function confirm(target: Company) {
    setRole("");
    setLocation("");
    run(() => load(target, { role: "", location: "" }, 1));
  }

  function save() {
    if (!company || !selected.length) return;
    run(async () => {
      const result = await savePeople(company.name, people.filter(person => selected.includes(person.ref)));
      if ("error" in result) { setError(result.error ?? "Couldn’t save contacts."); return; }
      setPeople(previous => previous.map(person => selected.includes(person.ref) ? { ...person, saved: true } : person));
      setSelected([]);
      setNotice(result.alreadySaved ? `${result.saved} saved · ${result.alreadySaved} already in Contacts.` : `${result.saved} saved to Contacts.`);
      router.refresh();
    });
  }

  return <>
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-outline pb-4">
      <div><h1 className="font-display text-headline-md">Discover</h1>
        <p className="text-body-sm text-on-surface-muted">Find people at a company and save the ones you want to contact.</p></div>
      <div className="flex flex-wrap gap-2">
        {finder && <button type="button" className={button} aria-expanded={!!lookup} aria-controls="email-finder-panel" onClick={() => setLookup(previous => previous ?? {})}>Email Finder</button>}
        <Link href="/app/contacts" className={button}>View saved Contacts{contactCount !== null ? ` (${contactCount})` : ""}</Link>
      </div>
    </header>
    {lookup && <div id="email-finder-panel"><EmailFinder {...lookup} /></div>}
    <form className={`${card} flex flex-wrap items-end gap-2 p-4`} onSubmit={event => {
      event.preventDefault();
      setCompanies(null);
      setCompany(null);
      setSelected([]);
      run(async () => {
        const result = await findCompanies(query);
        if ("error" in result) setError(result.error ?? "Couldn’t find the company.");
        else setCompanies(result.companies);
      });
    }}>
      <label className="flex min-w-[min(100%,18rem)] flex-1 flex-col gap-1 text-label-md">
        Company name or LinkedIn company URL
        <input className={input} value={query} onChange={event => setQuery(event.target.value)} maxLength={200}
          placeholder="Company name or linkedin.com/company/…" required />
      </label>
      <button type="submit" disabled={pending || !live} className={primary}>{pending && !company ? "Searching…" : "Find employees"}</button>
      {live && <p className="w-full text-label-sm text-on-surface-muted">Company search may use Apollo credits.</p>}
    </form>
    {!live && <section className={`${card} flex flex-wrap items-center justify-between gap-3 p-4`}>
      <p className="text-body-sm text-on-surface-muted">Connect an Apollo API key for live searches. Sample results use fictional people.</p>
      <button type="button" className={button} disabled={pending} onClick={() => confirm(sampleCompany)}>Try sample results</button>
    </section>}
    {error && <p role="alert" className="rounded-md bg-warning-container p-3 text-body-sm text-on-warning-container">{error}</p>}
    {notice && <p role="status" className="text-body-sm text-success">{notice}</p>}

    {companies && !company && <section className={`${card} divide-y divide-outline`} aria-label="Company matches">
      {!companies.length ? <p className="p-4 text-body-sm">No matching company. Try its company name.</p>
        : companies.map(target => <div className="flex flex-wrap items-center justify-between gap-2 p-3" key={target.id}>
          <div><p className="text-label-md">{target.name}</p><p className="text-label-sm text-on-surface-muted">{target.domain}</p></div>
          <button className={button} disabled={pending} onClick={() => confirm(target)}>Select {target.name}</button>
        </div>)}
    </section>}

    {company && <>
      <section className={`${card} flex flex-wrap items-center justify-between gap-3 p-4`}>
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-md bg-surface-lilac-tint text-on-secondary"><WorkspaceIcon name="discover" /></span>
          <div><h2 className="text-label-lg">{company.name}</h2>
            <p className="text-label-sm text-on-surface-muted">{company.demo ? "Sample company · Fictional data" : company.domain || "Selected company"}</p></div>
        </div>
        <button type="button" className={button} disabled={pending} onClick={() => { setCompany(null); setSelected([]); }}>Change company</button>
      </section>
      <form className={`${card} flex flex-wrap items-end gap-3 p-4`} onSubmit={event => { event.preventDefault(); run(() => load(company, { role, location }, 1)); }}>
        <label className="flex min-w-[135px] flex-1 flex-col gap-1 text-label-md">Role
          <input className={input} value={role} onChange={event => setRole(event.target.value)} maxLength={100} placeholder="e.g. Design Engineer" />
        </label>
        <label className="flex min-w-[135px] flex-1 flex-col gap-1 text-label-md">Location
          <input className={input} value={location} onChange={event => setLocation(event.target.value)} maxLength={100} placeholder="e.g. San Francisco" />
        </label>
        <button className={button} disabled={pending}>Apply filters</button>
        <button type="button" className={button} disabled={pending} onClick={() => {
          setRole(""); setLocation(""); run(() => load(company, { role: "", location: "" }, 1));
        }}>Clear</button>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-label-md tabular-nums">{total.toLocaleString()} found · {selected.length} selected</p>
        <div className="flex flex-wrap gap-2">
          {finder && !company.demo && <button type="button" className={button} disabled={selected.length !== 1 || !!lookup}
            onClick={() => setLookup({ name: people.find(person => person.ref === selected[0])?.name, domain: company.domain })}>Find email</button>}
          <button className={primary} disabled={!selected.length || pending} onClick={save}>Save selected ({selected.length})</button>
        </div>
      </div>
      <div role="region" aria-label="People results" tabIndex={0} className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[630px] text-left text-body-sm">
          <thead className="bg-surface-subtle text-label-sm text-on-surface-muted"><tr>
            <th className="w-10 p-3"><input type="checkbox" aria-label="Select people on this page" className="accent-primary"
              checked={selectable.length > 0 && selectable.every(person => selected.includes(person.ref))} disabled={!selectable.length || pending}
              onChange={event => setSelected(event.target.checked ? selectable.map(person => person.ref) : [])} /></th>
            {["Name", "Designation", "Location", "Data source", "Email status"].map(label => <th key={label} scope="col" className="p-3">{label}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-outline">
            {!people.length && <tr><td colSpan={6} className="p-5 text-on-surface-muted">No people match these filters.</td></tr>}
            {people.map(person => <tr key={person.ref} className={selected.includes(person.ref) ? "bg-surface-lilac-tint" : ""}>
              <td className="p-3"><input type="checkbox" aria-label={`Select ${person.name || "unavailable name"}`} className="accent-primary"
                checked={selected.includes(person.ref)} disabled={person.saved || !person.name || pending}
                onChange={event => setSelected(event.target.checked ? [...selected, person.ref] : selected.filter(ref => ref !== person.ref))} /></td>
              <td className="p-3 font-medium">{person.name || "Name unavailable"} {person.saved && <span className="rounded-full bg-success-container px-2 py-0.5 text-label-sm text-on-success-container">Saved</span>}</td>
              <td className="p-3">{person.role || "—"}</td><td className="p-3">{person.location || "—"}</td>
              <td className="p-3">{company.demo ? "Sample data" : "Apollo"}</td><td className="p-3 text-on-surface-muted">Not looked up</td>
            </tr>)}
          </tbody>
        </table>
      </div>
      {!company.demo && <p className="text-label-sm text-on-surface-muted">Apollo may provide partial names and omit individual locations in search results.</p>}
      {total > 8 && <nav aria-label="People result pages" className="flex items-center justify-end gap-2 text-label-md">
        <button className={button} disabled={page === 1 || pending} onClick={() => run(() => load(company, active, page - 1))}>Previous</button>
        Page {page} of {Math.min(500, Math.ceil(total / 8))}
        <button className={button} disabled={page >= 500 || page * 8 >= total || pending} onClick={() => run(() => load(company, active, page + 1))}>Next</button>
      </nav>}
    </>}
  </>;
}
