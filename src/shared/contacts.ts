export const contactSources = {
  manual: "Manual entry", csv: "CSV import", pdf: "PDF import", discovery: "Employee discovery",
} as const;

export const verificationLabels = {
  not_searched: "Not searched", found: "Found", verified: "Verified", unverified: "Unverified",
  risky: "Risky", invalid: "Invalid", not_found: "Not found", manually_added: "Manually added",
} as const;

export type Contact = {
  id: string;
  full_name: string | null;
  company_name: string | null;
  title: string | null;
  department: string | null;
  location: string | null;
  email: string | null;
  profile_url: string | null;
  notes: string | null;
  suppressed: boolean;
  source_kind: keyof typeof contactSources;
  verification_state: keyof typeof verificationLabels;
  revision: number;
};

export type ContactInput = Pick<Contact, "full_name" | "company_name" | "title" | "department" | "location" | "email" | "profile_url" | "notes" | "suppressed">;
export type ContactSummary = Pick<Contact, "id" | "full_name" | "company_name" | "title" | "email" | "suppressed">;

export type ContactResult = { ok: true; id: string } | { ok: false; message: string; duplicateId?: string };

export function contactName(contact: Pick<Contact, "full_name" | "email">) {
  return contact.full_name || contact.email || "Unnamed contact";
}
