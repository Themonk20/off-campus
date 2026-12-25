"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { aiProviderIds, aiProviders } from "@/shared/ai";
import { checkCustomProvider } from "./custom-provider";
import { getWorkspace } from "@/server/workspace";
import { sealToken } from "@/server/credential-token";
import { aiConfig } from "./connections";
import { checkAiKey } from "./provider";

const providerSchema = z.enum(aiProviderIds);

export async function connectAi(input: unknown) {
  const parsed = z.object({ provider: providerSchema, apiKey: z.string().trim().max(512), model: z.string().trim().max(160).optional() }).safeParse(input);
  if (!parsed.success) return { error: "Enter a valid API key." };
  const workspace = await getWorkspace();
  const config = aiConfig();
  if (!workspace || !config) return { error: "AI connections are unavailable." };
  const { provider, apiKey } = parsed.data;
  const model = aiProviders[provider].model ?? parsed.data.model;
  if (!model || !/^[a-z0-9][a-z0-9_./:@+-]*$/i.test(model)) return { error: "Enter a valid model ID." };
  if (provider !== "ollama" && !/^[!-~]{8,512}$/.test(apiKey)) return { error: "Enter a valid API key." };
  if (provider === "ollama" && /(?:^cloud\/|[:-]cloud(?:$|[:-]))/i.test(model)) return { error: "Choose a locally installed model." };
  const userId = workspace.user.id;
  try {
    const reason = provider === "openai" || provider === "gemini" ? await checkAiKey(provider, apiKey)
      : await checkCustomProvider(provider, model, provider === "ollama" ? null : apiKey);
    if (reason) return { error: reason };
    const { error } = await config.admin.from("ai_connections").upsert({
      user_id: userId, provider, model, encrypted_key: provider === "ollama" ? null : sealToken(apiKey, config.key, `ai:${provider}:${userId}`),
    });
    if (error) return { error: "Couldn’t save the AI connection." };
  } catch {
    return { error: "Couldn’t verify this key with the AI provider. Try again." };
  }
  revalidatePath("/app/settings");
  revalidatePath("/app/studio");
  return { saved: true };
}

export async function disconnectAi(input: unknown) {
  const provider = providerSchema.safeParse(input);
  const workspace = await getWorkspace();
  const config = aiConfig();
  if (!provider.success || !workspace || !config) return { error: "AI connections are unavailable." };
  const { error } = await config.admin.from("ai_connections").delete().eq("user_id", workspace.user.id).eq("provider", provider.data);
  if (error) return { error: "Couldn’t remove the AI connection." };
  revalidatePath("/app/settings");
  revalidatePath("/app/studio");
  return { saved: true };
}
