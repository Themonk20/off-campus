"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { openToken } from "@/server/credential-token";
import { aiConfig } from "@/server/ai/connections";
import { aiProviderIds, aiProviders } from "@/shared/ai";
import { generateAiDraft, generateCustomAiDraft } from "@/server/ai/provider";
import { getPreferences } from "@/server/onboarding/data";
import { getWorkspace } from "@/server/workspace";
import { objectives, tones, isReviewed, reviewIssue, type Draft, type Recipient, type ResumeOption } from "@/shared/studio";
import { draftFields, loadRecipients, loadResumeOptions, recipientFields } from "./data";

const invalid = { error: "Check your draft details and try again." };
const unavailable = { error: "Couldn’t access Email Studio. Try again." };
const updateFailed = { error: "The draft changed or couldn’t be saved. Refresh and try again." };

export async function searchStudioContacts(query: string) {
  const workspace = await getWorkspace();
  if (!workspace) return unavailable;
  if (typeof query !== "string" || query.length > 120) return invalid;
  const { data, error } = await loadRecipients(workspace.client, workspace.user.id, query.trim());
  return error ? unavailable : { contacts: data };
}

const setup = z.object({
  recipients: z.array(z.object({ id: z.uuid(), version: z.uuid().nullable() })).min(1).max(25),
  objective: z.enum(Object.keys(objectives) as (keyof typeof objectives)[]),
  tone: z.enum(Object.keys(tones) as (keyof typeof tones)[]),
  instructions: z.string().trim().max(1000),
  ai: z.object({
    provider: z.enum(aiProviderIds),
    expectedModel: z.string().max(160).optional(),
    replace: z.object({ id: z.uuid(), revision: z.number().int().positive() }).optional(),
  }).optional(),
});

function starter(contact: Recipient, sender: string, objective: keyof typeof objectives, tone: keyof typeof tones, attachment: boolean) {
  const first = contact.full_name?.trim().split(/\s+/)[0];
  const team = contact.company_name ? ` at ${contact.company_name}` : "";
  const ask = {
    chat: `Would you be open to a short conversation about your work${team}?`,
    referral: `Would you be comfortable sharing how referrals work${team}?`,
    opportunity: `Could you share any advice on exploring opportunities${team}?`,
  }[objective];
  return {
    subject: { chat: "Quick career chat", referral: "Question about referrals", opportunity: "Question about career opportunities" }[objective],
    body: [first ? `Hi ${first},` : "Hello,", tone === "warm" ? "I hope your week is going well." : "", ask,
      attachment ? "I’ve attached my résumé for context." : "", `Best,\n${sender}`].filter(Boolean).join("\n\n"),
  };
}

export async function createStudioDrafts(input: unknown) {
  const parsed = setup.safeParse(input);
  if (!parsed.success) return invalid;
  const workspace = await getWorkspace();
  if (!workspace) return unavailable;
  const { client, user, profile } = workspace;
  const values = parsed.data;
  const choices = [...new Map(values.recipients.map(row => [row.id, row])).values()];
  const [contactResult, resumes] = await Promise.all([
    client.from("contacts").select(recipientFields).eq("user_id", user.id).in("id", choices.map(row => row.id)).returns<Recipient[]>(),
    loadResumeOptions(client, user.id),
  ]);
  if (contactResult.error || resumes.error) return unavailable;
  const contacts = new Map(contactResult.data.map(contact => [contact.id, contact]));
  const attachments = new Map(resumes.data.filter(file => file.current).map(file => [file.current!.id, file.id]));
  if (choices.some(row => !contacts.has(row.id) || contacts.get(row.id)?.suppressed || (row.version && !attachments.has(row.version)))) {
    return { error: "A recipient or attachment changed. Refresh your selection and try again." };
  }

  if (values.ai && choices.length !== 1) return { error: "Select one recipient to generate an AI draft." };
  const entries = choices.map(row => ({
    user_id: user.id, contact_id: row.id, resume_id: row.version ? attachments.get(row.version) : null, version_id: row.version,
    objective: values.objective, tone: values.tone, instructions: values.instructions,
    ...starter(contacts.get(row.id)!, profile.full_name, values.objective, values.tone, !!row.version),
  }));
  if (values.ai) {
    const { provider, replace, expectedModel } = values.ai;
    const config = aiConfig();
    if (!config) return { error: "AI connections are unavailable." };
    const entry = entries[0];
    const contact = contacts.get(entry.contact_id)!;
    const [connection, existing, preferences] = await Promise.all([
      config.admin.from("ai_connections").select("encrypted_key,model").eq("user_id", user.id).eq("provider", provider).maybeSingle(),
      client.from("outreach_drafts").select("id,revision").eq("user_id", user.id).eq("contact_id", contact.id).maybeSingle(),
      getPreferences(client, user.id),
    ]);
    if (!connection.data) return { error: "Connect this AI provider in Settings first." };
    if (expectedModel && expectedModel !== (aiProviders[provider].model ?? connection.data.model)) {
      return { error: "This provider’s model changed. Start a new batch with the updated model." };
    }
    if (existing.error || preferences.error) return unavailable;
    if (existing.data && (replace?.id !== existing.data.id || replace?.revision !== existing.data.revision)) {
      return { error: "This recipient has a draft. Refresh and confirm replacement before generating." };
    }
    if (replace && !existing.data) return updateFailed;
    try {
      let pdf: { filename: string; bytes: Uint8Array } | undefined;
      if (entry.version_id) {
        const version = await client.from("resume_versions").select("storage_path,filename")
          .eq("user_id", user.id).eq("resume_id", entry.resume_id).eq("id", entry.version_id).maybeSingle();
        if (!version.data) return { error: "Couldn’t load this résumé version." };
        const file = await client.storage.from("resumes").download(version.data.storage_path);
        if (file.error || !file.data) return { error: "Couldn’t download this résumé version." };
        pdf = { filename: version.data.filename, bytes: new Uint8Array(await file.data.arrayBuffer()) };
      }
      const apiKey = connection.data.encrypted_key
        ? openToken(connection.data.encrypted_key, config.key, `ai:${provider}:${user.id}`) : null;
      const context = {
        sender: profile.full_name,
        recipient: { name: contact.full_name, role: contact.title, company: contact.company_name },
        targetRoles: preferences.data?.target_roles ?? [],
        objective: objectives[values.objective], tone: tones[values.tone], notes: values.instructions,
        ...(pdf ? { resumeAttached: true } : {}),
      };
      let result;
      if (provider === "openai" || provider === "gemini") {
        if (!apiKey) return { error: "Reconnect this provider before generating." };
        result = await generateAiDraft(provider, apiKey, context, pdf && {
          filename: pdf.filename, base64: Buffer.from(pdf.bytes).toString("base64"),
        });
      } else {
        const model = connection.data.model;
        if (!model || (provider !== "ollama" && !apiKey)) return { error: "Reconnect this provider before generating." };
        let resumeText: string | undefined;
        if (pdf) {
          try {
            const { extractText } = await import("unpdf");
            resumeText = (await extractText(pdf.bytes, { mergePages: true })).text.trim().slice(0, 12000);
          } catch {
            return { error: "Couldn’t read this PDF. Try a résumé with selectable text or generate without it." };
          }
          if (!resumeText) return { error: "This PDF has no selectable text. Choose another résumé or generate without it." };
        }
        result = await generateCustomAiDraft(provider, model, apiKey, { ...context, resumeText });
      }
      if (!("draft" in result) || !result.draft) return { error: result.error ?? "The provider did not return a draft." };
      const generated = { ...entry, ...result.draft, reviewed_at: null, reviewed_email: null };
      const write = replace
        ? await client.from("outreach_drafts").update(generated).eq("user_id", user.id).eq("id", replace.id)
          .eq("revision", replace.revision).select("id").maybeSingle()
        : await client.from("outreach_drafts").insert(generated).select("id").maybeSingle();
      if (write.error || !write.data) return updateFailed;
      revalidatePath("/app/studio");
      revalidatePath("/app");
      return { ids: [write.data.id as string] };
    } catch {
      return { error: "AI generation didn’t finish. Check your connection and try again." };
    }
  } else {
    const { error } = await client.from("outreach_drafts").upsert(entries, { onConflict: "user_id,contact_id", ignoreDuplicates: true });
    if (error) return { error: "Couldn’t create the drafts. Try again." };
  }
  const found = await client.from("outreach_drafts").select("id").eq("user_id", user.id).in("contact_id", choices.map(row => row.id));
  if (found.error) return { error: "Couldn’t reopen the saved drafts. Refresh Email Studio." };
  revalidatePath("/app/studio");
  revalidatePath("/app");
  return { ids: found.data.map(row => row.id as string) };
}

export async function saveStudioDraft(input: unknown) {
  const parsed = z.object({ id: z.uuid(), revision: z.number().int().positive(), subject: z.string().max(200),
    body: z.string().max(20000), version: z.uuid().nullable() }).safeParse(input);
  if (!parsed.success) return invalid;
  const workspace = await getWorkspace();
  if (!workspace) return unavailable;
  const { client, user } = workspace;
  const values = parsed.data;
  const existing = await client.from("outreach_drafts").select("resume_id,version_id").eq("user_id", user.id).eq("id", values.id).maybeSingle();
  if (existing.error || !existing.data) return updateFailed;
  let resumeId = existing.data.resume_id;
  if (values.version !== existing.data.version_id) {
    resumeId = null;
    if (values.version) {
      const resumes = await loadResumeOptions(client, user.id);
      resumeId = resumes.data?.find((file: ResumeOption) => file.current?.id === values.version)?.id;
      if (!resumeId) return { error: "That attachment changed. Choose a current résumé version." };
    }
  }
  const result = await client.from("outreach_drafts").update({
    subject: values.subject, body: values.body, version_id: values.version, resume_id: resumeId,
  }).eq("user_id", user.id).eq("id", values.id).eq("revision", values.revision).select("revision,reviewed_at,reviewed_email").maybeSingle();
  if (result.error || !result.data) return updateFailed;
  revalidatePath("/app/studio");
  return { saved: result.data };
}

export async function approveStudioDraft(id: string, revision: number) {
  if (!z.uuid().safeParse(id).success || !Number.isSafeInteger(revision) || revision < 1) return invalid;
  const workspace = await getWorkspace();
  if (!workspace) return unavailable;
  const { client, user } = workspace;
  const [result, resumes] = await Promise.all([
    client.from("outreach_drafts").select(`${draftFields},recipient:contacts(${recipientFields}),attachment:resume_versions(id,filename,version_no)`)
      .eq("user_id", user.id).eq("id", id).eq("revision", revision).maybeSingle<Draft>(),
    loadResumeOptions(client, user.id),
  ]);
  if (!result.data || result.error || resumes.error) return updateFailed;
  const draft = result.data;
  if (isReviewed(draft, resumes.data)) return { saved: draft };
  const issue = reviewIssue(draft, resumes.data);
  if (issue) return { error: issue };
  const reviewed = await client.from("outreach_drafts").update({ reviewed_at: new Date().toISOString(), reviewed_email: draft.recipient.email })
    .eq("user_id", user.id).eq("id", id).eq("revision", revision).select("revision,reviewed_at,reviewed_email").maybeSingle();
  if (reviewed.error || !reviewed.data) return updateFailed;
  revalidatePath("/app/studio");
  return { saved: reviewed.data };
}
