import "server-only";

function readOrigin(value: string | undefined) {
  if (!value) return null;

  try {
    const url = new URL(value);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function getAuthConfig() {
  // Read these on the server at startup so settings can be added after building.
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, APP_BASE_URL, AUTH_GOOGLE_ENABLED } = process.env;
  const url = readOrigin(NEXT_PUBLIC_SUPABASE_URL);
  const publishableKey = NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  const appOrigin = readOrigin(APP_BASE_URL);

  if (!url || !publishableKey || !appOrigin) return null;

  return {
    url,
    publishableKey,
    appOrigin,
    googleEnabled: AUTH_GOOGLE_ENABLED === "true",
  };
}
