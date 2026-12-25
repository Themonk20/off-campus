"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { companyQuery, sampleCompany, samplePeople, type Company, type Person } from "@/shared/discover";
import { publicProfileRef } from "./curated-profiles";
import { linkedinProfileUrl } from "@/shared/public-discover";
import { verifiedOnboardingAccount } from "@/server/onboarding/data";

const key = () => process.env.APOLLO_API_KEY?.trim();
const providerId = z.string().regex(/^[a-z0-9]{12,64}$/i);
const message = (error: unknown) => error instanceof Error ? error.message : "Discovery is temporarily unavailable.";

async function apollo(path: string, params: Record<string, string | number>) {
  const token = key();
  if (!token) throw new Error("Live discovery needs an Apollo API key.");
  const url = new URL(path, "https://api.apollo.io");
  for (const [name, value] of Object.entries(params)) if (value) url.searchParams.set(name, String(value));
  let response: Response;
  try {
    response = await fetch(url, { method: "POST", headers: { "x-api-key": token, Accept: "application/json" },
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12000) });
  } catch { throw new Error("Couldn’t reach Apollo. Try again."); }
  if (response.status === 429) throw new Error("Apollo’s request limit was reached. Try again later.");
  if (response.status === 401 || response.status === 403) throw new Error("Check the Apollo key and its Company Search and People Search permissions.");
  if (!response.ok) throw new Error("Apollo couldn’t complete this search.");
  try { return await response.json(); } catch { throw new Error("Apollo returned an unreadable response."); }
}

export async function findCompanies(input: string) {
  if (!await verifiedOnboardingAccount()) return { error: "Sign in to search." };
  const query = typeof input === "string" && companyQuery(input);
  if (!query) return { error: "Enter a company name or a LinkedIn company URL." };
  try {
    const data = await apollo("/api/v1/mixed_companies/search", { q_organization_name: query.name, per_page: 20 });
    const parsed = z.object({ organizations: z.array(z.object({
      id: providerId, name: z.string(), primary_domain: z.string().nullish(), linkedin_url: z.string().nullish(),
    })) }).safeParse(data);
    if (!parsed.success) return { error: "Apollo returned company data in an unexpected format." };
    const companies: Company[] = parsed.data.organizations
      .filter(company => !query.slug || (company.linkedin_url && companyQuery(company.linkedin_url)?.slug === query.slug))
      .map(company => ({ id: company.id, name: company.name.slice(0,160), domain: company.primary_domain ?? "" }));
    return { companies };
  } catch (error) { return { error: message(error) }; }
}

export async function findPeople(input: { companyId: string; role: string; location: string; page: number }) {
  const account = await verifiedOnboardingAccount();
  if (!account) return { error: "Sign in to search." };
  const query = z.object({ companyId: z.union([providerId, z.literal(sampleCompany.id)]), role: z.string().trim().max(100),
    location: z.string().trim().max(100), page: z.number().int().min(1).max(500) }).safeParse(input);
  if (!query.success) return { error: "Check your search filters." };
  const { companyId, role, location, page } = query.data;
  let people: Omit<Person, "saved">[];
  let total: number;
  try {
    if (companyId === sampleCompany.id) {
      people = samplePeople.filter(person => person.role.toLowerCase().includes(role.toLowerCase()) && person.location.toLowerCase().includes(location.toLowerCase()));
      total = people.length;
    } else {
      const parsed = z.object({ total_entries: z.number(), people: z.array(z.object({
        id: providerId, first_name: z.string().nullish(), last_name_obfuscated: z.string().nullish(), title: z.string().nullish(),
        city: z.string().nullish(), state: z.string().nullish(), country: z.string().nullish(),
      })) }).safeParse(await apollo("/api/v1/mixed_people/api_search", {
        "organization_ids[]": companyId, "person_titles[]": role, "person_locations[]": location, page, per_page: 8,
      }));
      if (!parsed.success) return { error: "Apollo returned people data in an unexpected format." };
      total = parsed.data.total_entries;
      people = parsed.data.people.map(person => ({ ref: `apollo:${person.id}`, name: [person.first_name, person.last_name_obfuscated].filter(Boolean).join(" ").slice(0,160),
        role: person.title?.slice(0,160) ?? "", location: [person.city, person.state, person.country].filter(Boolean).join(", ").slice(0,160) }));
    }
    let saved: string[] = [];
    if (people.length) {
      const lookup = await account.client.from("contacts").select("discovery_ref").eq("user_id", account.user.id).in("discovery_ref", people.map(person => person.ref));
      if (lookup.error) return { error: "Couldn’t check saved Contacts. Try again." };
      saved = lookup.data.map(row => row.discovery_ref);
    }
    return { total, people: people.map(person => ({ ...person, saved: saved.includes(person.ref) })) };
  } catch (error) { return { error: message(error) }; }
}

export async function savePeople(companyName: string, selection: (Person & { profileUrl?: string; department?: string })[]) {
  const account = await verifiedOnboardingAccount(true);
  if (!account) return { error: "Sign in before saving contacts." };
  const parsed = z.object({ companyName: z.string().trim().min(1).max(160), selection: z.array(z.object({
    ref: z.string().regex(/^(?:apollo:[a-z0-9]{12,64}|demo:[a-z]+|wikidata:Q[1-9][0-9]*|linkedin:[0-9a-f]{64})$/i),
    name: z.string().trim().min(1).max(160), role: z.string().max(160), location: z.string().max(160),
    profileUrl: z.string().max(500).optional(), department: z.string().max(100).optional(),
  })).min(1).max(8) }).safeParse({ companyName, selection });
  if (!parsed.success) return { error: "Select up to eight named people." };

  const profileId = (url: string | undefined) => /^https:\/\/www\.linkedin\.com\/in\/([^/]+)\/$/.exec(url ?? "")?.[1] ?? "";
  if (parsed.data.selection.some(person => {
    const url = linkedinProfileUrl(profileId(person.profileUrl));
    return (person.ref.startsWith("wikidata:") && !url) ||
      (person.ref.startsWith("linkedin:") && (!url || person.ref !== publicProfileRef(url)));
  })) {
    return { error: "Check the selected LinkedIn profile links." };
  }
  const records = [...new Map(parsed.data.selection.map(person => [person.ref, person])).values()].map(person => ({
    user_id: account.user.id, discovery_ref: person.ref, source_kind: "discovery", full_name: person.name,
    company_name: parsed.data.companyName, title: person.role || null, location: person.location || null,
    ...(/^(wikidata|linkedin):/.test(person.ref) ? {
      profile_url: linkedinProfileUrl(profileId(person.profileUrl)), department: person.department || null,
    } : {}),
    notes: person.ref.startsWith("demo:") ? "Sample Discover result. This person is fictional." :
      person.ref.startsWith("wikidata:") ? `Source: https://www.wikidata.org/wiki/${person.ref.slice(9)}` : null,
  }));
  const { data, error } = await account.client.from("contacts")
    .upsert(records, { onConflict: "user_id,discovery_ref", ignoreDuplicates: true }).select("id");
  if (error) return { error: "Couldn’t save selected contacts. Try again." };
  revalidatePath("/app");
  revalidatePath("/app/contacts");
  return { saved: data.length, alreadySaved: records.length - data.length };
}
