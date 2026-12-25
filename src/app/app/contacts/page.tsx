import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ContactsList } from "@/components/contacts/contacts-list";
import { contactsPageSize, getContact, listContacts, parseContactsFilters } from "@/server/contacts/data";
import { getWorkspace } from "@/server/workspace";

export const metadata: Metadata = { title: "Contacts | Off Campus" };

export default async function ContactsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const workspace = await getWorkspace();
  if (!workspace) return null;

  const { client, user } = workspace;
  const params = await searchParams;
  const filters = parseContactsFilters(params);
  const requestedId = z.uuid().safeParse(params.contact).data ?? null;
  const [result, requested] = await Promise.all([
    listContacts(client, user.id, filters),
    requestedId ? getContact(client, user.id, requestedId) : null,
  ]);

  if (filters.page > 1 && !result.error && (!result.data || !result.data.length)) {
    const query = new URLSearchParams();
    if (filters.q) query.set("q", filters.q);
    if (filters.source) query.set("source", filters.source);
    if (filters.status) query.set("status", filters.status);
    if (requestedId) query.set("contact", requestedId);
    redirect(query.size ? `/app/contacts?${query}` : "/app/contacts");
  }

  return <ContactsList key={JSON.stringify([filters, requestedId])} rows={result.data ?? []}
    count={result.count} requested={requested?.data ?? null} requestedId={requestedId} filters={filters} pageSize={contactsPageSize} />;
}
