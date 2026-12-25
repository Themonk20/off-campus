import "server-only";

import { z } from "zod";
import { filterPublicProfiles, linkedinProfileUrl, type PublicFilters, type PublicProfile } from "@/shared/public-discover";

const binding = z.record(z.string(), z.object({ value: z.string() }));
const payload = z.object({ results: z.object({ bindings: z.array(binding) }) });
const fetchCap = 80;
const endpoint = "https://query.wikidata.org/sparql";

async function query(sparql: string) {
  const url = new URL(endpoint);
  url.searchParams.set("query", sparql);
  url.searchParams.set("format", "json");
  const response = await fetch(url, {
    headers: { Accept: "application/sparql-results+json", "User-Agent": "OffCampusDiscovery/1.0 (public profile discovery)" },
    next: { revalidate: 3600 }, redirect: "error", signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(response.status === 429 ? "Wikidata is rate-limiting searches. Try again later." :
    "The public profile index is temporarily unavailable.");
  return payload.parse(await response.json()).results.bindings;
}

const entityId = (uri: string) => /^https?:\/\/www\.wikidata\.org\/entity\/(Q[1-9]\d*)$/.exec(uri)?.[1];

export async function resolvePublicCompany(linkedinId: string) {
  const slug = JSON.stringify(linkedinId);
  const match = /^\d+$/.test(linkedinId)
    ? `{ ?company wdt:P14756 ${slug}. } UNION { ?company p:P4264/pq:P14756 ${slug}. } UNION { ?company wdt:P4264 ${slug}. }`
    : `?company wdt:P4264 ${slug}.`;
  const rows = await query(`SELECT DISTINCT ?company ?companyLabel WHERE {
    ${match}
    OPTIONAL { ?company rdfs:label ?companyLabel. FILTER(LANG(?companyLabel)="en") }
  } LIMIT 3`);
  const companies = [...new Map(rows.flatMap(({ company, companyLabel }) => {
    const id = entityId(company?.value ?? "");
    return id ? [[id, { id, name: (companyLabel?.value || id).slice(0, 160) }] as const] : [];
  })).values()];
  if (companies.length > 1) throw new Error("This ID matches more than one public company record. Try its exact LinkedIn company URL.");
  const company = companies[0];
  if (company && company.name === company.id) {
    const metadata = await entities([company.id], false);
    return { ...company, name: entityLabel(metadata[company.id])?.slice(0, 160) || linkedinId };
  }
  return company;
}

const seniorityPatterns: [string, RegExp][] = [
  ["Executive", /\b(?:chief|ceo|cto|cfo|coo|cmo|cpo|cio|founder|managing director|president)\b/i],
  ["Director", /\bdirector\b/i],
  ["Senior manager", /\b(?:senior manager|head of|general manager)\b/i],
  ["Manager", /\bmanager\b/i],
  ["Senior individual contributor", /\b(?:senior|staff|principal|lead|distinguished)\b/i],
  ["Intern", /\b(?:intern|trainee|apprentice)\b/i],
  ["Individual contributor", /\b(?:engineer|analyst|designer|recruiter|specialist|researcher|scientist|developer|associate|consultant)\b/i],
];
const departments: [string, RegExp][] = [
  ["Engineering", /\b(?:engineer(?:ing)?|developer|software|technology|cto)\b/i],
  ["Product", /\b(?:product|cpo)\b/i],
  ["Design", /\b(?:design(?:er)?|ux|ui)\b/i],
  ["People", /\b(?:recruit(?:er|ing|ment)?|talent|people operations|human resources|hr)\b/i],
  ["Sales", /\b(?:sales|account executive|business development)\b/i],
  ["Marketing", /\b(?:marketing|growth|cmo)\b/i],
  ["Finance", /\b(?:financ(?:e|ial)|account(?:ing|ant)|cfo|treasury)\b/i],
  ["Operations", /\b(?:operations|coo|logistics)\b/i],
  ["Data & Analytics", /\b(?:data|analytics)\b/i],
];

const snak = z.object({ datavalue: z.object({ value: z.unknown() }).optional() });
const claim = z.object({
  rank: z.string().optional(), mainsnak: snak, qualifiers: z.record(z.string(), z.array(snak)).optional(),
});
const entity = z.object({
  labels: z.record(z.string(), z.object({ value: z.string() })).optional(),
  claims: z.record(z.string(), z.array(claim)).optional(),
});
type Entity = z.infer<typeof entity>;
type Claim = z.infer<typeof claim>;

function entityLabel(record: Entity | undefined) {
  return record?.labels?.en?.value ?? record?.labels?.mul?.value;
}

async function entities(ids: string[], withClaims: boolean) {
  const batches = Array.from({ length: Math.ceil(ids.length / 50) }, (_, i) => ids.slice(i * 50, i * 50 + 50));
  const records: Record<string, Entity> = {};
  for (const batch of batches) {
    const url = new URL("https://www.wikidata.org/w/api.php");
    url.search = new URLSearchParams({ action: "wbgetentities", format: "json", ids: batch.join("|"),
      languages: "en|mul", props: withClaims ? "labels|claims" : "labels" }).toString();
    const response = await fetch(url, { headers: { "User-Agent": "OffCampusDiscovery/1.0 (public profile discovery)" },
      next: { revalidate: 3600 }, redirect: "error", signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error("The public profile index is temporarily unavailable.");
    const parsed = z.object({ entities: z.record(z.string(), entity) }).safeParse(await response.json());
    if (!parsed.success) throw new Error("The public profile index is temporarily unavailable.");
    Object.assign(records, parsed.data.entities);
  }
  return records;
}

function ids(values: (z.infer<typeof snak> | undefined)[]) {
  return values.flatMap(value => {
    const parsed = z.object({ id: z.string().regex(/^Q[1-9]\d*$/) }).safeParse(value?.datavalue?.value);
    return parsed.success ? [parsed.data.id] : [];
  });
}

function active(claim: Claim, today: string) {
  const qualifiers = claim.qualifiers ?? {};
  const past = (entry: z.infer<typeof snak>) => {
    const value = entry.datavalue?.value;
    const time = typeof value === "object" && value && "time" in value && typeof value.time === "string" ? value.time : "";
    return /^\+\d{4}-\d{2}-\d{2}T/.test(time) ? time.slice(1, 11) <= today : null;
  };
  return claim.rank !== "deprecated" && !(qualifiers.P582 ?? []).some(snak => past(snak) !== false) &&
    !(qualifiers.P580 ?? []).some(snak => past(snak) === false);
}

export async function publicEmployees(company: string, filters: PublicFilters) {
  if (!/^Q[1-9]\d*$/.test(company)) throw new Error("Invalid public company.");
  const candidates = await query(`SELECT DISTINCT ?person ?linkedin WHERE {
    ?person wdt:P108 wd:${company}; wdt:P6634 ?linkedin.
  } LIMIT ${fetchCap + 1}`);
  const profilesById = new Map<string, string>();
  for (const candidate of candidates.slice(0, fetchCap)) {
    const id = entityId(candidate.person?.value ?? "");
    const url = linkedinProfileUrl(candidate.linkedin?.value ?? "");
    if (id && url && !profilesById.has(id)) profilesById.set(id, url);
  }
  const records = await entities([...profilesById.keys()], true);
  const today = new Date().toISOString().slice(0, 10);
  const facts = [...profilesById].flatMap(([id, profileUrl]) => {
    const name = entityLabel(records[id])?.trim().slice(0, 160);
    const claims = records[id]?.claims ?? {};
    const employers = (claims.P108 ?? []).filter(row => active(row, today) && ids([row.mainsnak]).includes(company));
    if (!name || !employers.length) return [];
    const positions = (claims.P39 ?? []).filter(row => active(row, today) &&
      ids([...(row.qualifiers?.P108 ?? []), ...(row.qualifiers?.P642 ?? [])]).includes(company));
    return [{
      id, name, profileUrl,
      roles: ids([...positions.map(row => row.mainsnak), ...employers.flatMap(row => row.qualifiers?.P2868 ?? [])]),
      places: ids([...(claims.P937 ?? []).filter(row => active(row, today)).map(row => row.mainsnak),
        ...employers.flatMap(row => row.qualifiers?.P276 ?? [])]),
      schools: ids((claims.P69 ?? []).filter(row => row.rank !== "deprecated").map(row => row.mainsnak)),
    }];
  });
  const metadata = await entities([...new Set(facts.flatMap(person => [...person.roles, ...person.places, ...person.schools]))], false);
  const labels = (ids: string[]) => [...new Set(ids.flatMap(id => entityLabel(metadata[id]) ?? []))];
  const profiles: Omit<PublicProfile, "saved">[] = facts.map(person => {
    const role = labels(person.roles).join(" · ").slice(0, 160);
    const location = labels(person.places).join(" · ").slice(0, 160);
    const institutions = labels(person.schools);
    const seniority = /\b(?:vice president|vp|svp|evp)\b/i.test(role) ? "Vice president" :
      seniorityPatterns.find(([, pattern]) => pattern.test(role))?.[0] ?? "";
    const department = departments.find(([, pattern]) => pattern.test(role))?.[0] ?? "";
    return { ref: `wikidata:${person.id}`, name: person.name, role, location, department, seniority, institutions,
      profileUrl: person.profileUrl, sourceUrl: `https://www.wikidata.org/wiki/${person.id}` };
  }).sort((a, b) => a.name.localeCompare(b.name));
  return {
    indexed: profiles.length,
    limited: candidates.length > fetchCap,
    profiles: filterPublicProfiles(profiles, filters),
  };
}
