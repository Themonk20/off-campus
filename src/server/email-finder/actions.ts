"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { verifiedOnboardingAccount } from "@/server/onboarding/data";

const identifier = z.union([z.string(), z.number()]).transform(String).pipe(z.string().min(1).max(128));
const responseSchema = z.object({ success: z.boolean().optional(), code: z.union([z.string(), z.number()]).optional(), data: z.unknown().optional(), has_next: z.boolean().optional() });
const emailSchema = z.object({ id: identifier, email: z.email(), other_matches_count: z.number().int().nonnegative().optional() });
const taskSchema = z.object({ task_id: identifier });
type FindResult =
  | { status: "found"; email: string; otherMatches: number }
  | { status: "not-found" }
  | { status: "pending"; ticket: string }
  | { status: "error"; message: string };

const knownLists = new Map<string, number>();
const tasks = new Map<string, { remoteId: string; expires: number; nextCheck: number; running: boolean }>();
let queue = Promise.resolve();
let nextRequest = 0;
let nextListRequest = 0;

async function requireKey() {
  const auth = await verifiedOnboardingAccount();
  const owner = process.env.GROWTHTOOLKIT_OWNER_EMAIL?.trim().toLowerCase();
  const key = process.env.GROWTHTOOLKIT_API_KEY?.trim();
  if (!owner || !key) throw new Error("Configure GrowthToolkit to use Email Finder.");
  if (!auth || auth.user.email.toLowerCase() !== owner) throw new Error("Email Finder is available to the configured workspace owner.");
  return key;
}

async function callProvider(key: string, pathname: string, params: Record<string, string> = {}, listing = false) {
  const url = new URL(pathname, "https://api.appconnector.pro");
  url.search = new URLSearchParams(params).toString();

  // A single local server shares one request queue across lists, lookups and task polling.
  const result = queue.then(async () => {
    const delay = Math.max(0, nextRequest - Date.now(), listing ? nextListRequest - Date.now() : 0);
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    nextRequest = Date.now() + 525;
    if (listing) nextListRequest = Date.now() + 1050;
    try {
      const response = await fetch(url, { headers: { "x-api-key": key, Accept: "application/json" },
        cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000) });
      const data = responseSchema.parse(await response.json());
      const code = String(data.code ?? response.status);
      if (code === "401") throw new Error("GrowthToolkit rejected the API key.");
      if (code === "407") throw new Error("GrowthToolkit credits are too low for this lookup.");
      if (code === "429") throw new Error("GrowthToolkit is rate limiting requests. Wait briefly and try again.");
      if (!response.ok) throw new Error("GrowthToolkit couldn’t complete the request.");
      return data;
    } catch (error) {
      if (error instanceof z.ZodError || error instanceof SyntaxError) throw new Error("GrowthToolkit returned an unreadable response.");
      if (error instanceof TypeError || (error instanceof Error && error.name === "TimeoutError")) {
        throw new Error("Couldn’t reach GrowthToolkit. Check the list before repeating a lookup that may have started.");
      }
      throw error;
    }
  });
  queue = result.then(() => {}, () => {});
  return result;
}

function failure(error: unknown) {
  return error instanceof Error ? error.message : "GrowthToolkit couldn’t complete the request.";
}

export async function listFinderLists(query: string, page: number) {
  try {
    const key = await requireKey();
    const input = z.object({ query: z.string().trim().max(100), page: z.number().int().min(1).max(1000) }).parse({ query, page });
    const response = await callProvider(key, "/email-finder/list/", {
      q: input.query, page: String(input.page), page_size: "20", detailed: "0",
    }, true);
    if (response.success === false) throw new Error("Couldn’t load your GrowthToolkit lists.");
    const lists = z.array(z.object({ id: identifier, name: z.string(), count: z.number().optional() })).parse(response.data);
    for (const [id, expiry] of knownLists) if (expiry < Date.now()) knownLists.delete(id);
    for (const list of lists) knownLists.set(list.id, Date.now() + 30 * 60000);
    return { lists, hasNext: response.has_next ?? false };
  } catch (error) { return { error: failure(error) }; }
}

function terminal(response: z.infer<typeof responseSchema>): FindResult {
  if (response.success === false && response.code === "resource_not_found") return { status: "not-found" };
  const data = emailSchema.safeParse(response.data);
  if (response.success === true && data.success) {
    return { status: "found", email: data.data.email, otherMatches: data.data.other_matches_count ?? 0 };
  }
  return { status: "error", message: "GrowthToolkit did not return a recognizable email result." };
}

export async function startEmailFinder(input: { firstName: string; lastName: string; domain: string; listId: string }): Promise<FindResult> {
  try {
    const key = await requireKey();
    const parsed = z.object({
      firstName: z.string().trim().min(1).max(100).regex(/^[\p{L}\p{M} .’'-]+$/u),
      lastName: z.string().trim().min(1).max(100).regex(/^[\p{L}\p{M} .’'-]+$/u),
      domain: z.string().trim().toLowerCase().max(253).regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/),
      listId: identifier,
    }).safeParse(input);
    if (!parsed.success) throw new Error("Enter the full first and last names and a company domain such as example.com.");
    const { firstName, lastName, domain, listId } = parsed.data;
    if ((knownLists.get(listId) ?? 0) < Date.now()) throw new Error("Load your GrowthToolkit lists and choose a destination again.");
    const response = await callProvider(key, "/email-finder/", { first_name: firstName, last_name: lastName, domain, list_id: listId });
    const queued = taskSchema.safeParse(response.data);
    if (queued.success) {
      for (const [ticket, task] of tasks) if (task.expires < Date.now()) tasks.delete(ticket);
      const ticket = randomUUID();
      tasks.set(ticket, { remoteId: queued.data.task_id, expires: Date.now() + 30 * 60000, nextCheck: Date.now() + 3000, running: false });
      return { status: "pending", ticket };
    }
    return terminal(response);
  } catch (error) { return { status: "error", message: failure(error) }; }
}

export async function pollEmailFinder(ticket: string): Promise<FindResult> {
  try {
    const key = await requireKey();
    const task = tasks.get(ticket);
    if (!task || task.expires < Date.now()) throw new Error("This lookup can no longer be checked here. Check the selected GrowthToolkit list.");
    if (task.running || task.nextCheck > Date.now()) return { status: "pending", ticket };
    task.running = true;
    try {
      const response = await callProvider(key, `/tasks/status/${encodeURIComponent(task.remoteId)}/`);
      if (response.success === false) return terminal(response);
      const data = z.object({ status: z.string(), result: z.unknown().optional(), data: z.unknown().optional() }).passthrough().safeParse(response.data);
      if (!data.success) throw new Error("GrowthToolkit returned an unreadable task status.");
      if (["failed", "error", "cancelled"].includes(data.data.status)) throw new Error("GrowthToolkit couldn’t finish the lookup. Check the selected list.");
      if (data.data.status !== "finished") return { status: "pending", ticket };
      const payload = data.data.result ?? data.data.data ?? data.data;
      const envelope = responseSchema.safeParse(payload);
      const output = envelope.success && envelope.data.success !== undefined
        ? terminal(envelope.data) : terminal({ success: true, data: payload });
      tasks.delete(ticket);
      return output;
    } finally {
      task.running = false;
      task.nextCheck = Date.now() + 3000;
    }
  } catch (error) { return { status: "error", message: failure(error) }; }
}
