import type { Metadata } from "next";
import { CsvImport } from "@/components/contacts/csv-import";
import { getWorkspace } from "@/server/workspace";

export const metadata: Metadata = { title: "Import contacts | Off Campus" };

export default async function ImportContactsPage() {
  return await getWorkspace() ? <CsvImport /> : null;
}
