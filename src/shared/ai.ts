export const aiProviderIds = ["openai", "gemini", "openrouter", "ninerouter", "ollama"] as const;
export type AiProvider = typeof aiProviderIds[number];

export const aiProviders: Record<AiProvider, { label: string; model?: string; keysUrl: string; modelPrompt?: string }> = {
  openai: { label: "OpenAI", model: "gpt-4.1-mini", keysUrl: "https://platform.openai.com/api-keys" },
  gemini: { label: "Gemini", model: "gemini-3.6-flash", keysUrl: "https://aistudio.google.com/apikey" },
  openrouter: { label: "OpenRouter", keysUrl: "https://openrouter.ai/keys", modelPrompt: "Copy the model ID from OpenRouter" },
  ninerouter: { label: "9Router", keysUrl: "https://github.com/decolua/9router", modelPrompt: "Copy the model or combo ID from your 9Router dashboard" },
  ollama: { label: "Ollama (local)", keysUrl: "https://docs.ollama.com/quickstart", modelPrompt: "Enter an installed model tag from ollama list" },
};
