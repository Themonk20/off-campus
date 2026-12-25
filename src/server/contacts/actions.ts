"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ContactResult } from "@/shared/contacts";
import { verifiedOnboardingAccount } from "@/server/onboarding/data";

const optionalText = (max: number) => z.string().trim().max(max).transform((value) => value || null);
const contactForm = z.object({
  full_name: optionalText(160),
  company_name: optionalText(160),
  title: optionalText(160),
  department: optionalText(100),
  location: optionalText(160),
  email: z.string().trim().max(254).pipe(z.union([z.literal(""), z.email()])).transform((value) => value || null),
  profile_url: z.string().trim().max(500).pipe(z.union([z.literal(""), z.url({ protocol: /^https?$/ })])).transform((value) => value || null),
  notes: optionalText(2000),
  suppressed: z.boolean(),
}).refine((value) => value.full_name || value.email, "Enter a name or a professional email.");

export async function saveContact(editing: { id: string; revision: number } | null, form: FormData): Promise<ContactResult> {
  const account = await verifiedOnboardingAccount(true);
  if (!account) return { ok: false, message: "Sign in again to save this contact." };
  const { client, user } = account;

  const data = contactForm.safeParse({ ...Object.fromEntries(form), suppressed: form.get("suppressed") === "on" });
  if (!data.success) {
    const field = data.error.issues[0]?.path[0];
    const message = field === "email" ? "Enter a valid professional email."
      : field === "profile_url" ? "Use an http or https link for the profile URL."
      : !field ? "Enter a name or a professional email." : "Check that each field is within its length limit.";
    return { ok: false, message };
  }

  if (editing && !z.object({ id: z.uuid(), revision: z.number().int().positive() }).safeParse(editing).success) {
    return { ok: false, message: "Reopen this contact and try again." };
  }

  const contacts = client.from("contacts");
  const mutation = editing
    ? contacts.update(data.data).eq("user_id", user.id).eq("id", editing.id).eq("revision", editing.revision)
    : contacts.insert({ ...data.data, user_id: user.id });
  const { data: saved, error } = await mutation.select("id").maybeSingle<{ id: string }>();

  if (error?.code === "23505" && data.data.email) {
    const duplicate = await client.from("contacts").select("id").eq("user_id", user.id)
      .eq("email_normalized", data.data.email.toLowerCase()).maybeSingle<{ id: string }>();
    return { ok: false, message: "A contact with this email already exists in your workspace.", duplicateId: duplicate.data?.id };
  }
  if (error) return { ok: false, message: "We couldn’t save this contact. Please try again." };
  if (!saved) return { ok: false, message: "This contact changed while you were editing. Close and reopen it to see the latest version." };

  revalidatePath("/app/contacts");
  revalidatePath("/app");
  return { ok: true, id: saved.id };
}

export async function suppressContacts(ids: string[]) {
  const selected = z.array(z.uuid()).min(1).max(25).safeParse(ids);
  if (!selected.success) return "Select contacts on the current page.";
  const account = await verifiedOnboardingAccount(true);
  if (!account) return "Sign in again to update contacts.";
  const { error } = await account.client.from("contacts").update({ suppressed: true })
    .eq("user_id", account.user.id).in("id", selected.data).eq("suppressed", false);
  if (error) return "We couldn’t update the selected contacts. Try again.";
  revalidatePath("/app/contacts");
  revalidatePath("/app");
  return null;
}
