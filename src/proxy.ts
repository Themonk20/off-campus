import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getAuthConfig } from "@/server/auth/config";

export async function proxy(request: NextRequest) {
  const config = getAuthConfig();
  let response = NextResponse.next({ request });
  if (!config) return response;

  const client = createServerClient(config.url, config.publishableKey, {
    cookieOptions: { httpOnly: true, secure: config.appOrigin.startsWith("https:") },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers ?? {})) response.headers.set(name, value);
      },
    },
  });

  await client.auth.getUser();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/app/:path*", "/onboarding/:path*", "/reset-password"] };
