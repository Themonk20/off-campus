import "server-only";

import { createClient } from "@supabase/supabase-js";

export const gmailScope = "https://www.googleapis.com/auth/gmail.send";
export const oauthCookie = "off-campus-gmail-oauth";

export function gmailConfig() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, CREDENTIAL_ENCRYPTION_KEY,
    NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI || !CREDENTIAL_ENCRYPTION_KEY ||
    !NEXT_PUBLIC_SUPABASE_URL || !SUPABASE_SECRET_KEY) return null;
  const key = Buffer.from(CREDENTIAL_ENCRYPTION_KEY.trim(), "base64");
  if (key.length !== 32) return null;
  let redirectUri: URL;
  try { redirectUri = new URL(GOOGLE_REDIRECT_URI); } catch { return null; }
  if (redirectUri.pathname !== "/api/gmail/callback" || redirectUri.search || redirectUri.hash) return null;
  if (redirectUri.protocol !== "https:" && !(redirectUri.protocol === "http:" && redirectUri.hostname === "localhost")) return null;
  return {
    clientId: GOOGLE_CLIENT_ID,
    secret: GOOGLE_CLIENT_SECRET,
    redirectUri,
    key,
    admin: createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  };
}

export type GmailConfig = NonNullable<ReturnType<typeof gmailConfig>>;
