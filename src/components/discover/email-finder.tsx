"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { listFinderLists, pollEmailFinder, startEmailFinder } from "@/server/email-finder/actions";

type List = { id: string; name: string; count?: number };
const button = "rounded-full border border-outline-strong px-4 py-2 text-label-md hover:bg-surface-subtle disabled:opacity-50";
const primary = "rounded-full bg-primary px-4 py-2 text-label-md text-on-primary hover:bg-primary-hover disabled:opacity-50";
const input = "w-full rounded-[8px] border border-outline-strong bg-surface-card px-3 py-2 text-body-sm";
const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export function EmailFinder({ name, domain }: { name?: string; domain?: string }) {
  const [busy, transition] = useTransition();
  const [lists, setLists] = useState<List[] | null>(null);
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [list, setList] = useState<List | null>(null);
  const [ticket, setTicket] = useState<string | null>(null);
  const [result, setResult] = useState<{ email: string; otherMatches: number } | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const locked = useRef(false);
  const parts = name?.includes("*") ? [] : (name?.trim().split(/\s+/) ?? []);

  function run(task: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setError("");
    transition(async () => {
      try { await task(); }
      catch { setError("The request was interrupted. Check your GrowthToolkit list before submitting again."); }
      finally { locked.current = false; }
    });
  }

  function loadLists(nextPage: number) {
    run(async () => {
      const response = await listFinderLists(filter, nextPage);
      if ("error" in response) { setError(response.error ?? "Couldn’t load lists."); return; }
      setLists(response.lists);
      setHasNext(response.hasNext);
      setPage(nextPage);
    });
  }

  async function waitForResult(id: string) {
    setTicket(id);
    setNotice("GrowthToolkit is finding the email…");
    for (let count = 0; count < 15; count++) {
      await sleep(3000);
      const output = await pollEmailFinder(id);
      if (output.status === "pending") continue;
      if (output.status === "error") {
        setNotice("");
        setError(output.message);
        return;
      }
      setTicket(null);
      if (output.status === "found") {
        setResult(output);
        setNotice("Result filed in the selected GrowthToolkit list.");
      } else setNotice("No email was found.");
      return;
    }
    setNotice("Still in progress. Check again to continue polling this lookup.");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!list || ticket) return;
    const data = new FormData(event.currentTarget);
    run(async () => {
      setNotice("");
      setResult(null);
      const output = await startEmailFinder({
        firstName: String(data.get("firstName") ?? ""), lastName: String(data.get("lastName") ?? ""),
        domain: String(data.get("domain") ?? ""), listId: list.id,
      });
      if (output.status === "pending") await waitForResult(output.ticket);
      else if (output.status === "found") {
        setResult(output);
        setNotice("Result filed in the selected GrowthToolkit list.");
      } else if (output.status === "not-found") setNotice("No email was found.");
      else setError(output.message);
    });
  }

  return <section className="space-y-4 rounded-md border border-outline bg-surface-card p-4" aria-label="GrowthToolkit Email Finder">
    <h2 className="font-display text-headline-sm">GrowthToolkit Email Finder</h2>
    <form onSubmit={event => { event.preventDefault(); loadLists(1); }} className="flex flex-wrap items-end gap-2">
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-label-md">Search your lists
        <input className={input} value={filter} maxLength={100} onChange={event => setFilter(event.target.value)} placeholder="List name" disabled={busy || !!ticket} />
      </label>
      <button type="submit" className={button} disabled={busy || !!ticket}>{lists ? "Search lists" : "Load my lists"}</button>
    </form>
    {lists && <div className="space-y-2">
      {lists.length ? <label className="block text-label-md">Destination list
        <select className={input} value={list?.id ?? ""} disabled={busy || !!ticket} onChange={event => setList(lists.find(item => item.id === event.target.value) ?? null)}>
          <option value="">Choose by name</option>
          {list && !lists.some(item => item.id === list.id) && <option value={list.id}>{list.name}</option>}
          {lists.map(item => <option value={item.id} key={item.id}>{item.name}{item.count !== undefined ? ` (${item.count})` : ""}</option>)}
        </select>
      </label> : <p className="text-body-sm">No lists match. Try another name or create a list in GrowthToolkit.</p>}
      {(page > 1 || hasNext) && <div className="flex items-center gap-2 text-label-sm">
        <button type="button" className={button} onClick={() => loadLists(page - 1)} disabled={busy || !!ticket || page === 1}>Previous</button>
        Page {page}
        <button type="button" className={button} onClick={() => loadLists(page + 1)} disabled={busy || !!ticket || !hasNext}>Next</button>
      </div>}
    </div>}
    <form onSubmit={submit} className="space-y-3">
      <fieldset className="grid gap-2 sm:grid-cols-3" disabled={busy || !!ticket}>
        <label className="text-label-md">First name<input name="firstName" className={input} defaultValue={parts[0] ?? ""} maxLength={100} required /></label>
        <label className="text-label-md">Last name<input name="lastName" className={input} defaultValue={parts.slice(1).join(" ")} maxLength={100} required /></label>
        <label className="text-label-md">Company domain<input name="domain" className={input} defaultValue={domain} placeholder="example.com" maxLength={253} required /></label>
      </fieldset>
      <p className="text-label-sm text-on-surface-muted">Confirm the person’s full name and destination list. Lookups may use GrowthToolkit credits.</p>
      {ticket ? <button type="button" className={button} disabled={busy} onClick={() => run(() => waitForResult(ticket))}>Check lookup status</button>
        : <button type="submit" className={primary} disabled={!list || busy}>Find work email</button>}
    </form>
    {notice && <p role="status" className="text-body-sm">{notice}</p>}
    {error && <p role="alert" className="rounded-md bg-warning-container p-3 text-body-sm text-on-warning-container">{error}</p>}
    {result && <div className="flex flex-wrap items-center gap-2 rounded-md border border-outline bg-surface-subtle p-3">
      <span className="break-all text-label-lg">{result.email}</span>
      {!!result.otherMatches && <span className="text-label-sm text-on-surface-muted">{result.otherMatches} other matches</span>}
      <button type="button" className={button} onClick={async () => {
        try { await navigator.clipboard.writeText(result.email); setNotice("Email copied."); }
        catch { setError("Select the email to copy it."); }
      }}>Copy email</button>
    </div>}
  </section>;
}
