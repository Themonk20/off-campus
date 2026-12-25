import "server-only";

import type { GmailConfig } from "./config";

export { sealToken, openToken } from "@/server/credential-token";

export async function googleToken(config: GmailConfig, grant: Record<string, string>) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ client_id: config.clientId, client_secret: config.secret, ...grant }),
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) return null;
  return await response.json() as { access_token?: string; refresh_token?: string; scope?: string };
}
