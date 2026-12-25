import { timingSafeEqual } from "node:crypto";
import { gmailConfig } from "@/server/gmail/config";
import { processQueuedEmail } from "@/server/gmail/worker";

export const maxDuration = 60;

export async function POST(request: Request) {
  const secret = process.env.SEND_WORKER_SECRET;
  const supplied = Buffer.from(request.headers.get("Authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  if (!secret || secret.length < 32 || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const config = gmailConfig();
  if (!config) return Response.json({ error: "Gmail is unavailable" }, { status: 503 });
  try {
    return Response.json({ processed: await processQueuedEmail(config) });
  } catch {
    return Response.json({ error: "Could not process the send queue" }, { status: 503 });
  }
}
