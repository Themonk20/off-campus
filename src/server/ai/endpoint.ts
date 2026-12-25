import "server-only";

import type { AiProvider } from "@/shared/ai";

export function aiBaseUrl(provider: AiProvider) {
  switch (provider) {
    case "openai": return "https://api.openai.com/v1";
    case "gemini": return "https://generativelanguage.googleapis.com/v1beta";
    case "openrouter": return "https://openrouter.ai/api/v1";
  }
  const configured = provider === "ollama" ? process.env.OLLAMA_BASE_URL : process.env.NINEROUTER_BASE_URL;
  if (!configured) return null;
  try {
    const url = new URL(configured);
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.username || url.password || url.search || url.hash ||
      (url.protocol !== "https:" && !(loopback && url.protocol === "http:"))) return null;
    return url.href.replace(/\/$/, "");
  } catch {
    return null;
  }
}
