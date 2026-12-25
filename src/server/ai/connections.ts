import "server-only";

import { createClient } from "@supabase/supabase-js";
import { aiProviderIds, type AiProvider } from "@/shared/ai";
import { aiBaseUrl } from "./endpoint";

export function aiConfig() {
  const { SUPABASE_SECRET_KEY, NEXT_PUBLIC_SUPABASE_URL, CREDENTIAL_ENCRYPTION_KEY } = process.env;
  if (!SUPABASE_SECRET_KEY || !NEXT_PUBLIC_SUPABASE_URL || !CREDENTIAL_ENCRYPTION_KEY) return null;
  const key = Buffer.from(CREDENTIAL_ENCRYPTION_KEY.trim(), "base64");
  if (key.length !== 32) return null;
  return {
    key,
    admin: createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    }),
  };
}

export async function listAiConnections(userId: string) {
  const config = aiConfig();
  const enabled = aiProviderIds.filter(provider => !!aiBaseUrl(provider));
  if (!config) return { available: false, enabled, connections: [] as { provider: AiProvider; model: string | null }[] };
  const result = await config.admin.from("ai_connections").select("provider,model").eq("user_id", userId);
  return {
    available: !result.error,
    enabled,
    connections: (result.data ?? []).filter(row => aiProviderIds.includes(row.provider))
      .map(row => ({ provider: row.provider as AiProvider, model: row.model as string | null })),
  };
}
