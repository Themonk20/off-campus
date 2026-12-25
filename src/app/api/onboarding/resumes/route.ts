import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { NextResponse } from "next/server";
import { resumeSizeLimit } from "@/shared/onboarding";
import { verifiedOnboardingAccount } from "@/server/onboarding/data";

const bucket = "resumes";

async function readPdf(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;

  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > resumeSizeLimit) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = Buffer.concat(chunks, size);
  return bytes.subarray(0, 5).toString("ascii") === "%PDF-" ? bytes : null;
}

export async function POST(request: Request) {
  const account = await verifiedOnboardingAccount(true);
  if (!account) return NextResponse.json({ message: "Log in to upload your résumé." }, { status: 401 });
  if (request.headers.get("origin") !== account.config.appOrigin) return NextResponse.json({ message: "Open Off Campus at its configured address to upload." }, { status: 403 });

  let filename = "";
  try {
    filename = decodeURIComponent(request.headers.get("x-resume-filename") ?? "").split(/[\\/]/).at(-1)?.trim() ?? "";
  } catch {
    return NextResponse.json({ message: "This file name could not be read." }, { status: 400 });
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (!filename.toLowerCase().endsWith(".pdf") || filename.length > 160 || contentLength > resumeSizeLimit) {
    return NextResponse.json({ message: "Choose a PDF up to 10 MB with a file name under 161 characters." }, { status: 400 });
  }

  let bytes: Buffer | null;
  try {
    bytes = await readPdf(request);
  } catch {
    return NextResponse.json({ message: "The upload was interrupted. Please try again." }, { status: 400 });
  }
  if (!bytes) return NextResponse.json({ message: "This file is not a valid PDF under 10 MB." }, { status: 400 });

  const { client, user } = account;
  const replacement = request.headers.get("x-replace-resume");
  if (replacement && !z.uuid().safeParse(replacement).success) {
    return NextResponse.json({ message: "Choose a valid résumé to replace." }, { status: 400 });
  }
  if (replacement) {
    const existing = await client.from("resumes").select("id").eq("id", replacement)
      .eq("user_id", user.id).is("archived_at", null).maybeSingle();
    if (existing.error || !existing.data) return NextResponse.json({ message: "This résumé is unavailable." }, { status: 404 });
  }
  const resumeId = replacement || randomUUID();
  const versionId = randomUUID();
  const storagePath = `${user.id}/${resumeId}/${versionId}.pdf`;
  const storage = client.storage.from(bucket);
  const { error: uploadError } = await storage.upload(storagePath, bytes, {
    contentType: "application/pdf", cacheControl: "0", upsert: false,
  });
  if (uploadError) return NextResponse.json({ message: "We couldn’t upload this PDF. Please try again." }, { status: 502 });

  const { error: recordError } = await client.rpc(replacement ? "replace_resume_pdf" : "register_onboarding_resume", {
    p_resume_id: resumeId, p_version_id: versionId, p_filename: filename,
    p_hash: createHash("sha256").update(bytes).digest("hex"), p_size: bytes.byteLength,
  });
  if (recordError) {
    // The Storage policy only permits deletion when no committed version points at the object.
    await storage.remove([storagePath]);
    return NextResponse.json({ message: "We couldn’t save this résumé. Refresh to check whether it was saved before retrying." }, { status: 502 });
  }
  return NextResponse.json({ id: resumeId }, { status: 201 });
}
