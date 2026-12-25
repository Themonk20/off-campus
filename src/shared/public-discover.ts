export const seniorityOptions = [
  "Executive", "Vice president", "Director", "Senior manager", "Manager", "Senior individual contributor", "Individual contributor", "Intern",
] as const;

export type PublicFilters = { location: string; department: string; seniority: string; institution: string };
export const emptyPublicFilters: PublicFilters = { location: "", department: "", seniority: "", institution: "" };

export type PublicProfile = {
  ref: string;
  name: string;
  role: string;
  location: string;
  department: string;
  seniority: string;
  institutions: string[];
  profileUrl: string;
  sourceUrl: string;
  sourceLabel?: string;
  saved: boolean;
};

export function linkedinCompanyId(input: string) {
  const value = input.trim();
  if (value.length > 200) return null;
  if (/^[a-z\d][a-z\d_-]{0,99}$/i.test(value)) return value.toLowerCase();
  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    const match = /^\/company\/([a-z\d][a-z\d_-]{0,99})(?:\/(?:people|about|jobs|posts|life))?\/?$/i.exec(url.pathname);
    if (!match || !["https:", "http:"].includes(url.protocol) || !/^(?:[a-z]{2,3}\.)?linkedin\.com$/i.test(url.hostname) ||
      url.username || url.password || url.port) return null;
    return match[1].toLowerCase();
  } catch {
    return null;
  }
}

export function linkedinProfileUrl(id: string) {
  if (!id || id.length > 160) return null;
  try {
    const slug = decodeURIComponent(id);
    return /^[\p{L}\p{N}][\p{L}\p{N}_.-]*$/u.test(slug) ? `https://www.linkedin.com/in/${encodeURIComponent(slug)}/` : null;
  } catch {
    return null;
  }
}

export function parseLinkedinProfileUrl(input: string) {
  const value = input.trim();
  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    const slug = /^\/in\/([^/]+)\/?$/i.exec(url.pathname)?.[1];
    if (!slug || !["http:", "https:"].includes(url.protocol) || !/^(?:[a-z]{2,3}\.)?linkedin\.com$/i.test(url.hostname) ||
        url.username || url.password || url.port) return null;
    return linkedinProfileUrl(slug);
  } catch {
    return null;
  }
}

export function filterPublicProfiles<T extends Omit<PublicProfile, "saved">>(profiles: T[], filters: PublicFilters) {
  const normalized = (value: string) => value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  const includes = (value: string, filter: string) => !filter || normalized(value).includes(normalized(filter));
  return profiles.filter(profile => includes(profile.location, filters.location) &&
    includes(`${profile.department} ${profile.role}`, filters.department) &&
    (!filters.seniority || profile.seniority === filters.seniority) &&
    includes(profile.institutions.join(" · "), filters.institution));
}
