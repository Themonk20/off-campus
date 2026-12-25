import "server-only";

import { createHash } from "node:crypto";
import { linkedinProfileUrl, type PublicProfile } from "@/shared/public-discover";

export function publicProfileRef(url: string) {
  return `linkedin:${createHash("sha256").update(url.toLowerCase()).digest("hex")}`;
}

type Entry = [name: string, role: string, location: string, seniority: string, department: string,
  linkedInId: string, institutions: string[], sourceUrl: string];

export const publicDirectories: Record<string, { name: string; people: Omit<PublicProfile, "saved">[] }> = {
  spinny: {
    name: "Spinny",
    people: ([
      ["Niraj Singh", "Founder and CEO", "Delhi NCR, India", "Executive", "", "niraj-singh-67159715", [],
        "https://www.spinny.com/blog/used-car-retailing-platform-spinny-raises-usd-65-million-in-series-c-round-led-by-general-catalyst/"],
      ["Ramanshu Mahaur", "Co-founder and CTO", "Gurugram, Haryana, India", "Executive", "Engineering", "ramanshu-mahaur-76678053", [],
        "https://www.theofficialboard.com/org-chart/spinny"],
      ["Mohit Gupta", "Co-founder", "Gurugram, Haryana, India", "Executive", "", "mohit-gupta-389ba328",
        ["Institute of Management Technology, Ghaziabad"], "https://www.spinny.com/blog/the-story-behind-spinny/"],
      ["Bhumit Shokeen", "Vice President of Engineering", "New Delhi, India", "Vice president", "Engineering", "bhumit-shokeen-94862649",
        ["Netaji Subhas Institute of Technology"], "https://inc42.com/company/spinny/people/"],
    ] satisfies Entry[]).map(([name, role, location, seniority, department, id, institutions, sourceUrl]) => {
      const profileUrl = linkedinProfileUrl(id)!;
      return {
        ref: publicProfileRef(profileUrl), name, role, location,
        seniority, department, profileUrl,
        institutions, sourceUrl, sourceLabel: "Public source",
      };
    }),
  },
};
