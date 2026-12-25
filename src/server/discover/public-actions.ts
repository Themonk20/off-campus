"use server";

import { z } from "zod";
import { verifiedOnboardingAccount } from "@/server/onboarding/data";
import { filterPublicProfiles, linkedinCompanyId, parseLinkedinProfileUrl, seniorityOptions } from "@/shared/public-discover";
import { publicDirectories, publicProfileRef } from "./curated-profiles";
import { savePeople } from "./actions";
import { publicEmployees, resolvePublicCompany } from "./wikidata";

const textFilter = z.string().trim().max(100);
const searchSchema = z.object({
  company: z.string().trim().min(1).max(200),
  filters: z.object({
    location: textFilter,
    department: textFilter,
    seniority: z.union([z.literal(""), z.enum(seniorityOptions)]),
    institution: textFilter,
  }),
});

export async function searchPublicProfiles(input: unknown) {
  const account = await verifiedOnboardingAccount();
  if (!account) return { error: "Sign in to search profiles." };
  const parsed = searchSchema.safeParse(input);
  if (!parsed.success) return { error: "Check the company link and search filters." };
  const companyId = linkedinCompanyId(parsed.data.company);
  if (!companyId) return { error: "Enter a LinkedIn company URL, page slug, or numeric company ID." };

  try {
    const directory = Object.hasOwn(publicDirectories, companyId) ? publicDirectories[companyId] : undefined;
    const company = directory ? { id: companyId, name: directory.name } : await resolvePublicCompany(companyId);
    if (!company) return { company: null, people: [], indexed: 0, limited: false };
    const result = directory ? {
      profiles: filterPublicProfiles(directory.people, parsed.data.filters), indexed: directory.people.length, limited: false,
    } : await publicEmployees(company.id, parsed.data.filters);
    const refs = result.profiles.map(person => person.ref);
    const saved = refs.length ? await account.client.from("contacts").select("discovery_ref")
      .eq("user_id", account.user.id).in("discovery_ref", refs) : null;
    if (saved?.error) return { error: "Couldn’t check your saved contacts. Try again." };
    const known = new Set(saved?.data.map(row => row.discovery_ref));
    return {
      company, indexed: result.indexed, limited: result.limited,
      people: result.profiles.map(person => ({ ...person, saved: known.has(person.ref) })),
    };
  } catch (error) {
    const safe = error instanceof Error && /^(The public profile index|Wikidata is rate-limiting|This ID matches)/.test(error.message);
    return { error: safe ? (error as Error).message : "The public profile index couldn’t complete this search. Try again or search the web." };
  }
}

export async function saveLinkedinProfile(form: FormData) {
  const data = z.object({
    name: z.string().trim().min(1).max(160),
    company: z.string().trim().min(1).max(160),
    role: z.string().trim().max(160),
    profile: z.string().trim().max(500),
  }).safeParse(Object.fromEntries(form));
  if (!data.success) return { error: "Enter the person's name, company and LinkedIn profile link." };
  const profileUrl = parseLinkedinProfileUrl(data.data.profile);
  if (!profileUrl) return { error: "Enter a LinkedIn person URL, like linkedin.com/in/name." };
  return savePeople(data.data.company, [{
    ref: publicProfileRef(profileUrl), name: data.data.name, role: data.data.role, location: "", saved: false, profileUrl,
  }]);
}
