import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getAuthConfig } from "./config";

// Server Actions and Route Handlers can write cookies. Protected page renders
// read them after the proxy has had a chance to refresh the session.
export async function getAuthClient(writeCookies: boolean) {
  const store = await cookies();
  const config = getAuthConfig();
  if (!config) return null;

  const client = createServerClient(config.url, config.publishableKey, {
    cookieOptions: { httpOnly: true, secure: config.appOrigin.startsWith("https:") },
    cookies: {
      getAll: () => store.getAll(),
      setAll(cookiesToSet) {
        if (!writeCookies) return;
        for (const { name, value, options } of cookiesToSet) {
          store.set(name, value, options);
        }
      },
    },
  });

  return { client, config };
}
