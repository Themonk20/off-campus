import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Contact, ContactSummary } from "@/shared/contacts";

export const contactsPageSize = 25;
const fields = "id,full_name,company_name,title,department,location,email,profile_url,notes,suppressed,source_kind,verification_state,revision";
const sourceFilter = z.enum(["manual", "csv", "pdf", "discovery"]);
const statusFilter = z.enum(["available", "suppressed"]);
export type ContactsFilters = { q: string; source: string; status: string; page: number };

export function parseContactsFilters(params: Record<string, string | string[] | undefined>): ContactsFilters {
  const search = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  const parsedPage = z.coerce.number().int().min(1).max(1000000).safeParse(params.page ?? 1);
  return {
    q: search,
    source: sourceFilter.safeParse(params.source).data ?? "",
    status: statusFilter.safeParse(params.status).data ?? "",
    page: parsedPage.data ?? 1,
  };
}

export function listContacts(client: SupabaseClient, ownerId: string, filters: ContactsFilters) {
  const offset = (filters.page - 1) * contactsPageSize;
  let query = client.from("contacts").select(fields, { count: "exact" }).eq("user_id", ownerId);
  if (filters.q) query = query.ilike("search_text", `%${filters.q.replace(/[\\%_*]/g, "\\$&")}%`);
  if (filters.source) query = query.eq("source_kind", filters.source);
  if (filters.status) query = query.eq("suppressed", filters.status === "suppressed");
  return query.order("created_at", { ascending: false }).order("id", { ascending: false })
    .range(offset, offset + contactsPageSize - 1).returns<Contact[]>();
}

export function getContact(client: SupabaseClient, ownerId: string, id: string) {
  return client.from("contacts").select(fields).eq("user_id", ownerId).eq("id", id).maybeSingle<Contact>();
}

export function recentContacts(client: SupabaseClient, ownerId: string) {
  return client.from("contacts").select("id,full_name,company_name,title,email,suppressed", { count: "exact" })
    .eq("user_id", ownerId).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(5)
    .returns<ContactSummary[]>();
}
