import "server-only";

import type { AiProvider } from "@/shared/ai";
import { aiBaseUrl } from "./endpoint";

type CustomProvider = Exclude<AiProvider, "openai" | "gemini">;

function request(url: string, apiKey: string | null, payload?: unknown) {
  return fetch(url, {
    method: payload ? "POST" : "GET",
    headers: { ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}), ...(payload ? { "Content-Type": "application/json" } : {}) },
    body: payload ? JSON.stringify(payload) : undefined,
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(payload ? 55000 : 10000),
  });
}

export async function checkCustomProvider(provider: CustomProvider, model: string, apiKey: string | null) {
  const base = aiBaseUrl(provider);
  if (!base) return "Ask your workspace administrator to configure this provider endpoint.";
  if (provider === "openrouter") {
    const keyCheck = await request(base + "/key", apiKey);
    if (!keyCheck.ok) return "OpenRouter couldn’t verify this API key.";
  }
  const response = await request(base + (provider === "ollama" ? "/api/tags" : "/models"), apiKey);
  if (!response.ok) return "Couldn’t list models. Check the provider endpoint and credentials.";
  const catalog = await response.json();
  const models: unknown = provider === "ollama" ? catalog.models : catalog.data;
  if (!Array.isArray(models) || !models.some(row => row && (provider === "ollama" ? row.name : row.id) === model)) {
    return "The provider didn’t list this model. Check the exact model ID or install it first.";
  }
  return null;
}

export async function requestCustomDraft(provider: CustomProvider, model: string, apiKey: string | null,
  system: string, prompt: string, format: object) {
  const base = aiBaseUrl(provider);
  if (!base) return { error: "This provider endpoint is unavailable." };
  const messages = [{ role: "system", content: system + " Return only JSON with subject and body string fields." },
    { role: "user", content: prompt }];
  const response = await request(base + (provider === "ollama" ? "/api/chat" : "/chat/completions"), apiKey,
    provider === "ollama" ? {
      model, messages, format, stream: false, think: false, options: { num_predict: 700 },
    } : { model, messages, max_tokens: 1800, stream: false });
  if (!response.ok) {
    const error = [401, 403].includes(response.status) ? "The provider rejected the credentials or this model."
      : [402, 429].includes(response.status) ? "The provider reported a billing or rate limit."
        : "The model couldn’t complete the request. Check that it is running and available.";
    return { error };
  }
  const result = await response.json();
  const content: unknown = provider === "ollama" ? result.message?.content : result.choices?.[0]?.message?.content;
  return { content };
}
