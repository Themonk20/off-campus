"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { EmailFinder } from "./email-finder";
import { saveLinkedinProfile, searchPublicProfiles } from "@/server/discover/public-actions";
import { savePeople } from "@/server/discover/actions";
import { emptyPublicFilters, linkedinCompanyId, seniorityOptions, type PublicProfile } from "@/shared/public-discover";

const card = "rounded-md border border-outline bg-surface-card";
const field = "w-full rounded-md border border-outline-strong bg-surface-card px-3 py-2 text-body-sm focus-visible:outline-2 focus-visible:outline-secondary-accent";
const button = "rounded-full border border-outline-strong px-4 py-2 text-label-md hover:bg-surface-subtle disabled:opacity-50";
const primary = "rounded-full bg-primary px-4 py-2 text-label-md text-on-primary hover:bg-primary-hover disabled:opacity-50";
const maxSelection = 8;

export function PublicDiscover({ apollo, finder }: { apollo: boolean; finder: boolean }) {
  const router = useRouter();
  const [showFinder, setShowFinder] = useState(false);
  const [company, setCompany] = useState("");
  const [filters, setFilters] = useState(emptyPublicFilters);
  const [result, setResult] = useState<{
    company: { id: string; name: string } | null; people: PublicProfile[]; indexed: number; limited: boolean;
  }>();
  const [searchUrl, setSearchUrl] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [manual, setManual] = useState(false);
  const [pending, start] = useTransition();

  function search() {
    setError("");
    setNotice("");
    setResult(undefined);
    setSelected([]);
    const id = linkedinCompanyId(company);
    if (!id) { setSearchUrl(""); setError("Enter a LinkedIn company URL, page slug, or numeric company ID."); return; }
    const terms = [`site:linkedin.com/in `, id.replace(/[-_]/g, " "), ...Object.values(filters).map(value => value.trim()).filter(Boolean)];
    setSearchUrl(`https://www.google.com/search?${new URLSearchParams({ q: terms.join(" ").trim() })}`);
    start(async () => {
      try {
        const data = await searchPublicProfiles({ company, filters });
        if ("error" in data) setError(data.error ?? "Couldn’t search public profiles.");
        else {
          setResult(data);
          if (data.company) {
            terms[1] = data.company.name;
            setSearchUrl(`https://www.google.com/search?${new URLSearchParams({ q: terms.join(" ").trim() })}`);
          }
        }
      } catch { setError("The search didn’t finish. Try again or search the web."); }
    });
  }

  function save() {
    if (!result?.company || !selected.length) return;
    setError("");
    const target = result;
    const name = result.company.name;
    start(async () => {
      try {
        const saved = await savePeople(name, target.people.filter(person => selected.includes(person.ref)));
        if ("error" in saved) { setError(saved.error ?? "Couldn’t save selected contacts."); return; }
        setResult({ ...target, people: target.people.map(person => selected.includes(person.ref) ? { ...person, saved: true } : person) });
        setSelected([]);
        setNotice(`Saved ${saved.saved} to Contacts${saved.alreadySaved ? ` · ${saved.alreadySaved} already saved` : ""}.`);
        router.refresh();
      } catch { setError("Couldn’t save selected contacts. Try again."); }
    });
  }

  return <>
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-outline pb-4">
      <div>
        <h1 className="font-display text-headline-md">Discover</h1>
        <p className="text-body-sm text-on-surface-muted">Find publicly indexed LinkedIn profiles and save them to Contacts.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/app/contacts" className={button}>View Contacts</Link>
        {finder && <button type="button" className={button} aria-expanded={showFinder}
          onClick={() => setShowFinder(!showFinder)}>Email Finder</button>}
        {apollo && <Link href="/app/discover?source=apollo" className={button}>Apollo search</Link>}
      </div>
    </header>
    {showFinder && <EmailFinder />}

    <form className={`${card} space-y-4 p-4`} onSubmit={event => { event.preventDefault(); search(); }}>
      <fieldset disabled={pending} className="space-y-4">
        <label className="block space-y-1 text-label-md">LinkedIn company URL or ID
          <input className={field} value={company} onChange={event => setCompany(event.target.value)}
            placeholder="linkedin.com/company/microsoft" required maxLength={200} />
        </label>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {([["location", "Location", "e.g. London"], ["department", "Department", "e.g. Engineering"],
            ["institution", "Institution", "e.g. IIT Roorkee"]] as const).map(([key, label, placeholder]) => (
            <label key={key} className="block space-y-1 text-label-md">{label}
              <input className={field} placeholder={placeholder} maxLength={100} value={filters[key]}
                onChange={event => setFilters({ ...filters, [key]: event.target.value })} />
            </label>
          ))}
          <label className="block space-y-1 text-label-md">Seniority
            <select className={field} value={filters.seniority} onChange={event => setFilters({ ...filters, seniority: event.target.value })}>
              <option value="">Any seniority</option>
              {seniorityOptions.map(item => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={primary} disabled={pending}>{pending ? "Working…" : "Search profiles"}</button>
          <button type="button" className={button} onClick={() => setFilters(emptyPublicFilters)}>Clear filters</button>
        </div>
      </fieldset>
      <p className="text-label-sm text-on-surface-muted">All filters are optional. Results come from Wikidata and selected public company sources. Coverage is limited. Check each profile for current details.</p>
    </form>

    {error && <p role="alert" className="rounded-md bg-warning-container p-3 text-body-sm text-on-warning-container">{error}</p>}
    {notice && <p role="status" className="text-body-sm text-on-success-container">{notice}</p>}
    {result && <section aria-labelledby="profile-results" className={`${card} space-y-3 p-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 id="profile-results" className="font-display text-headline-sm">{result.company?.name ?? "Public profile results"}</h2>
          <p className="text-body-sm text-on-surface-muted">{result.people.length} matches · {selected.length} selected</p></div>
        {!!result.people.length && <button type="button" className={primary} disabled={pending || !selected.length} onClick={save}>
          Save selected ({selected.length})
        </button>}
      </div>
      {result.people.length ? <>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Profile matches">
          <table className="w-full min-w-[680px] text-left text-body-sm">
            <thead className="bg-surface-subtle text-label-sm"><tr>
              <th scope="col" className="p-3"><span className="sr-only">Select profile</span></th>
              {["Name", "Role and seniority", "Department", "Work location", "Institutions", "Source"].map(label =>
                <th scope="col" key={label} className="p-3">{label}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-outline">{result.people.map(person => (
              <tr key={person.ref} className={selected.includes(person.ref) ? "bg-surface-lilac-tint" : ""}>
                <td className="p-3"><input aria-label={`Select ${person.name}`} type="checkbox" checked={selected.includes(person.ref)}
                  disabled={pending || person.saved || (!selected.includes(person.ref) && selected.length >= maxSelection)}
                  onChange={event => setSelected(event.target.checked ? [...selected, person.ref] : selected.filter(ref => ref !== person.ref))} /></td>
                <td className="p-3"><a href={person.profileUrl} target="_blank" rel="noreferrer" className="font-medium underline">{person.name}</a>
                  {person.saved && <span className="ml-1 rounded-full bg-success-container px-2 text-label-sm">Saved</span>}</td>
                <td className="p-3">{person.role || "—"}{person.seniority && <p className="text-label-sm text-on-surface-muted">{person.seniority}</p>}</td>
                <td className="p-3">{person.department || "—"}</td>
                <td className="p-3">{person.location || "—"}</td>
                <td className="p-3">{person.institutions.join(" · ") || "—"}</td>
                <td className="p-3"><a href={person.sourceUrl} target="_blank" rel="noreferrer" className="underline">{person.sourceLabel ?? "Wikidata"}</a></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <p className="text-label-sm text-on-surface-muted">Save up to {maxSelection} at once. Department and seniority are inferred from listed role titles. Missing fields don’t match active filters.</p>
      </> : <p className="text-body-sm text-on-surface-muted">{!result.company ? "This company isn’t in the public index. Search the web, then add a profile you find." :
        result.indexed ? "None of the indexed profiles match these filters." : "The public index has no LinkedIn profiles for this company. Search the web, then add a profile you find."}</p>}
      {result.limited && <p className="text-label-sm text-on-surface-muted">Showing matches from up to 80 indexed profiles.</p>}
    </section>}
    {searchUrl && !pending && <div className="flex flex-wrap gap-2">
      <a className={button} href={searchUrl} target="_blank" rel="noreferrer">Search LinkedIn profiles on the web</a>
      <button className={button} type="button" aria-expanded={manual} onClick={() => setManual(!manual)}>Add a LinkedIn profile</button>
    </div>}
    {manual && <form className={`${card} grid gap-3 p-4 sm:grid-cols-2`} onSubmit={event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      setError("");
      setNotice("");
      start(async () => {
        try {
          const saved = await saveLinkedinProfile(form);
          if ("error" in saved) { setError(saved.error ?? "Couldn’t save the profile."); return; }
          setNotice(saved.saved ? "Profile saved to Contacts." : "This profile is already in Contacts.");
          setManual(false);
          router.refresh();
        } catch { setError("Couldn’t save the profile. Try again."); }
      });
    }}>
      <h2 className="font-display text-headline-sm sm:col-span-2">Add a LinkedIn profile</h2>
      <label className="space-y-1 text-label-md">Full name<input className={field} name="name" required maxLength={160} /></label>
      <label className="space-y-1 text-label-md">Company<input className={field} name="company" required maxLength={160}
        defaultValue={result?.company?.name ?? (linkedinCompanyId(company)?.replace(/[-_]/g, " ") || "")} /></label>
      <label className="space-y-1 text-label-md">LinkedIn profile URL<input className={field} name="profile" required maxLength={500} /></label>
      <label className="space-y-1 text-label-md">Role (optional)<input className={field} name="role" maxLength={160} /></label>
      <div className="sm:col-span-2"><button className={primary} disabled={pending}>Save profile</button></div>
    </form>}
  </>;
}
