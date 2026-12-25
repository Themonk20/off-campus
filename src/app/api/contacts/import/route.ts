import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { csvValues, fieldKeys, maxBytes, maxRows } from "@/features/contacts/csv";
import { verifiedOnboardingAccount } from "@/server/onboarding/data";

const payload = z.discriminatedUnion("action", [
  z.object({ action: z.literal("review"), emails: z.array(z.string().max(254)).max(maxRows) }),
  z.object({ action: z.literal("save"), id: z.uuid(), filename: z.string().trim().min(1).max(255),
    rows: z.array(z.object({
      line: z.number().int().positive(), values: csvValues,
      id: z.uuid().optional(), revision: z.number().int().positive().optional(),
      updates: z.array(z.enum(fieldKeys)).max(fieldKeys.length).optional(),
    })).min(1).max(maxRows) }),
]);

export async function POST(request: Request) {
  const account = await verifiedOnboardingAccount(true);
  const fail = (message: string, status: number) => NextResponse.json({ message }, { status });
  if (!account) return fail("Sign in again to import contacts.", 401);
  if (request.headers.get("origin") !== account.config.appOrigin) return fail("Open Off Campus at its configured address.", 403);

  const reader = request.body?.getReader();
  if (!reader) return fail("The import request is empty.", 400);
  const decoder = new TextDecoder();
  let body = "";
  let bytes = 0;
  let raw: unknown;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        return fail("The import exceeds 10 MB.", 413);
      }
      body += decoder.decode(value, { stream: true });
    }
    raw = JSON.parse(body + decoder.decode());
  } catch {
    return fail("This import request could not be read.", 400);
  } finally {
    reader.releaseLock();
  }
  const parsed = payload.safeParse(raw);
  if (!parsed.success) return fail("Check the selected contacts and try again.", 400);
  const { client, user } = account;
  const data = parsed.data;

  if (data.action === "review") {
    const emails = [...new Set(data.emails.map(email => email.trim().toLowerCase()).filter(email => z.email().safeParse(email).success))];
    const matches = [];
    for (let index = 0; index < emails.length; index += 25) {
      const result = await client.from("contacts").select("id,revision,email_normalized,full_name")
        .eq("user_id", user.id).in("email_normalized", emails.slice(index, index + 25));
      if (result.error) return fail("Couldn’t check for existing contacts. Try again.", 502);
      matches.push(...result.data);
    }
    return NextResponse.json({ matches });
  }

  if (data.rows.some(row => (!row.values.full_name && !row.values.email) || (row.id && (!row.revision || !row.updates?.length)))) {
    return fail("A selected row is missing required information.", 400);
  }
  const result = await client.rpc("commit_contact_csv", { p_id: data.id, p_filename: data.filename, p_rows: data.rows });
  if (result.error) return fail("Couldn’t confirm this import. Retry without changing your selection to check the result.", 502);
  revalidatePath("/app/contacts");
  revalidatePath("/app");
  return NextResponse.json({ results: result.data });
}
