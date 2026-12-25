export type Company = { id: string; name: string; domain: string; demo?: boolean };
export type Person = { ref: string; name: string; role: string; location: string; saved: boolean };

export function companyQuery(input: string) {
  const value = input.trim();
  if (!value || value.length > 200) return null;
  if (!/linkedin\.com|:\/\/|\//i.test(value)) return { name: value, slug: "" };
  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    const slug = /^\/company\/([a-z0-9_-]+)\/?$/i.exec(url.pathname)?.[1]?.toLowerCase();
    if (!slug || !["http:", "https:"].includes(url.protocol) || !/^(?:[a-z]{2,3}\.)?linkedin\.com$/i.test(url.hostname) || url.username || url.password || url.port) return null;
    return { name: slug.replace(/[-_]+/g, " "), slug };
  } catch {
    return null;
  }
}

export const sampleCompany = { id: "northstar-demo", name: "Northstar Labs", domain: "northstar.example", demo: true };
export const samplePeople: Omit<Person, "saved">[] = [
  { ref: "demo:devon", name: "Devon Brooks", role: "Staff Frontend Engineer", location: "San Francisco, US" },
  { ref: "demo:sonia", name: "Sonia Alvarez", role: "Product Manager", location: "Remote" },
  { ref: "demo:kenji", name: "Kenji Sato", role: "Design Engineer", location: "New York, US" },
  { ref: "demo:hannah", name: "Hannah Okafor", role: "Technical Recruiter", location: "San Francisco, US" },
];
