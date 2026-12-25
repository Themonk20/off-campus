import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getWorkspace } from "@/server/workspace";
import { gmailConfig, gmailScope, oauthCookie } from "@/server/gmail/config";

export async function GET(request: Request) {
  const workspace = await getWorkspace();
  const config = gmailConfig();
  const url = new URL(request.url);
  if (!workspace || !config || url.origin !== config.redirectUri.origin) {
    const destination = new URL("/app/studio/send", config?.redirectUri ?? url);
    if (!config) destination.searchParams.set("gmail", "unavailable");
    return NextResponse.redirect(destination);
  }
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const google = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  google.search = new URLSearchParams({
    client_id: config.clientId, redirect_uri: config.redirectUri.href, response_type: "code",
    scope: `openid email ${gmailScope}`, access_type: "offline", prompt: "consent select_account", state,
    code_challenge_method: "S256", code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  }).toString();
  const response = NextResponse.redirect(google);
  response.cookies.set(oauthCookie, `${state}.${verifier}.${workspace.user.id}`, {
    httpOnly: true, secure: url.protocol === "https:", maxAge: 600, sameSite: "lax", path: "/api/gmail/callback",
  });
  return response;
}
