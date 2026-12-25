import { NextResponse, type NextRequest } from "next/server";
import { getAuthClient } from "@/server/auth/client";

export async function GET(request: NextRequest) {
  const auth = await getAuthClient(true);
  const origin = auth?.config.appOrigin ?? request.nextUrl.origin;
  const code = request.nextUrl.searchParams.get("code");
  const recovery = request.nextUrl.searchParams.get("flow") === "recovery";
  const providerError = request.nextUrl.searchParams.get("error_code");
  let destination = recovery ? "/forgot-password?expired=1" : "/login?link=invalid";

  if (!recovery && providerError === "otp_expired") {
    destination = "/login?link=used-or-expired";
  }

  if (code && code.length <= 512 && auth) {
    const { data, error } = await auth.client.auth.exchangeCodeForSession(code);
    if (!error && data.session) {
      destination = recovery ? "/reset-password" : "/app";
    } else if (!recovery && (error?.code === "pkce_code_verifier_not_found" || error?.code === "bad_code_verifier")) {
      destination = "/login?link=browser";
    }
  }

  return NextResponse.redirect(new URL(destination, origin), {
    headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
}
