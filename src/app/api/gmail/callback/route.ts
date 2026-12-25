import { NextRequest, NextResponse } from "next/server";
import { getWorkspace } from "@/server/workspace";
import { gmailConfig, gmailScope, oauthCookie } from "@/server/gmail/config";
import { googleToken, sealToken } from "@/server/gmail/google";
import { mailbox } from "@/server/gmail/mime";

export async function GET(request: NextRequest) {
  const config = gmailConfig();
  function finish(status: string) {
    const url = new URL("/app/studio/send", config?.redirectUri ?? request.url);
    url.searchParams.set("gmail", status);
    const response = NextResponse.redirect(url);
    response.cookies.set(oauthCookie, "", { maxAge: 0, path: "/api/gmail/callback", httpOnly: true, sameSite: "lax",
      secure: url.protocol === "https:" });
    return response;
  }

  const workspace = await getWorkspace();
  const [state, verifier, owner] = request.cookies.get(oauthCookie)?.value.split(".") ?? [];
  const code = request.nextUrl.searchParams.get("code");
  if (!config || !workspace || owner !== workspace.user.id || !code || !state || !verifier ||
    state !== request.nextUrl.searchParams.get("state")) return finish("failed");

  try {
    const token = await googleToken(config, { code, code_verifier: verifier, redirect_uri: config.redirectUri.href, grant_type: "authorization_code" });
    if (!token?.access_token || !token.refresh_token || !token.scope?.split(" ").includes(gmailScope)) return finish("failed");
    const response = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${token.access_token}` }, cache: "no-store", signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return finish("failed");
    const { email, email_verified } = await response.json();
    if (!email_verified || typeof email !== "string" || !mailbox(email)) return finish("failed");

    const result = await config.admin.from("gmail_connections").upsert({
      user_id: owner, email, refresh_token: sealToken(token.refresh_token, config.key, owner),
    });
    return finish(result.error ? "failed" : "connected");
  } catch {
    return finish("failed");
  }
}
