"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { connectAi, disconnectAi } from "@/server/ai/actions";
import { AiLogo } from "./ai-logo";
import { aiProviders, type AiProvider } from "@/shared/ai";

export type AiSettingsProps = {
  available: boolean;
  enabled: AiProvider[];
  connections: { provider: AiProvider; model: string | null }[];
};

const accents: Record<AiProvider, { tint: string; action: string }> = {
  openai: { tint: "bg-[#eaf5ef] border-[#cbe4d8]", action: "bg-[#174c3b] hover:bg-[#103b2d]" },
  gemini: { tint: "bg-[#edf2ff] border-[#d8e2ff]", action: "bg-[#2853b4] hover:bg-[#1f4398]" },
  openrouter: { tint: "bg-[#f1f7dc] border-[#dde9b8]", action: "bg-[#3e5316] hover:bg-[#30410f]" },
  ninerouter: { tint: "bg-[#f3edff] border-[#e4d6fa]", action: "bg-[#603b95] hover:bg-[#4e2d7c]" },
  ollama: { tint: "bg-[#f5eee5] border-[#eadac8]", action: "bg-[#604630] hover:bg-[#493422]" },
};

export function AiSettings({ available, enabled, connections, showHeading = true }: AiSettingsProps & { showHeading?: boolean }) {
  return <section aria-label="AI providers" className="space-y-4">
    {showHeading && <div>
      <h2 className="font-display text-headline-sm">AI providers</h2>
      <p className="text-body-sm text-on-surface-muted">Connect a hosted provider or a local model, then choose it when drafting. Hosted usage follows your provider’s pricing and limits.</p>
    </div>}
    {!available && <p role="status" className="text-body-sm text-on-warning-container">AI connections are unavailable. Refresh or contact your workspace administrator.</p>}
    <div className="grid gap-4 md:grid-cols-2">
      {(Object.keys(aiProviders) as AiProvider[]).map(provider => <ConnectionCard key={provider} provider={provider}
        connection={connections.find(row => row.provider === provider)} available={available && enabled.includes(provider)} />)}
    </div>
  </section>;
}

function ConnectionCard({ provider, connection, available }: {
  provider: AiProvider; connection?: { model: string | null }; available: boolean;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ error: boolean; text: string }>();
  const { label, model, keysUrl, modelPrompt } = aiProviders[provider];
  const connected = !!connection;
  const local = provider === "ollama";
  const accent = accents[provider];
  return <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-outline bg-surface-card shadow-sm">
    <div className={`border-b px-4 py-3 ${accent.tint}`}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white shadow-sm"><AiLogo provider={provider} /></span>
        <h3 className="grow text-label-lg font-semibold">{label}</h3>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-label-sm ${connected ? "bg-success-container text-on-success-container" : "bg-white/75 text-on-surface-muted"}`}>
          {connected && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
          {connected ? "Connected" : "Not connected"}
        </span>
      </div>
      {(connection?.model || model) && <p className="mt-2 break-all text-label-sm text-on-surface-muted">{connection?.model || model}</p>}
    </div>
    <div className="flex h-full flex-col gap-3 p-4">
    <form ref={form} className="flex flex-1 flex-col gap-3" onSubmit={event => {
      event.preventDefault();
      const input = new FormData(event.currentTarget);
      setMessage(undefined);
      start(async () => {
        try {
          const result = await connectAi({ provider, apiKey: input.get("apiKey") ?? "", model: input.get("model") ?? undefined });
          if ("error" in result) setMessage({ error: true, text: result.error ?? "Connection failed." });
          else {
            form.current?.reset();
            setMessage({ error: false, text: `${label} connected.` });
            router.refresh();
          }
        } catch { setMessage({ error: true, text: "Connection failed. Try again." }); }
      });
    }}>
      {!local && <label className="block space-y-1 text-label-md">{label} API key
        <input className="block w-full rounded-md border border-outline-strong bg-surface-card p-2 text-body-sm" name="apiKey"
          type="password" autoComplete="off" spellCheck={false} required maxLength={512} disabled={pending || !available} />
      </label>}
      {modelPrompt && <label className="block space-y-1 text-label-md">{label} model ID
        <input className="block w-full rounded-md border border-outline-strong bg-surface-card p-2 text-body-sm" name="model"
          placeholder={modelPrompt} defaultValue={connection?.model ?? ""} required maxLength={160} disabled={pending || !available} />
      </label>}
      {!available && (local || provider === "ninerouter") && <p className="text-label-sm text-on-surface-muted">Ask your workspace administrator to configure the endpoint.</p>}
      <div className="mt-auto flex flex-wrap gap-2">
        <button className={`rounded-full px-4 py-2 text-label-md text-white disabled:opacity-50 ${accent.action}`} disabled={pending || !available}>
          {pending ? "Working…" : connected ? (modelPrompt ? "Update connection" : "Replace key") : "Connect"}
        </button>
        {connected && <button type="button" className="rounded-full border border-outline-strong px-4 py-2 text-label-md"
          disabled={pending} onClick={() => {
            setMessage(undefined);
            start(async () => {
              try {
                const result = await disconnectAi(provider);
                if ("error" in result) setMessage({ error: true, text: result.error ?? "Couldn’t disconnect." });
                else {
                  form.current?.reset();
                  setMessage({ error: false, text: `${label} disconnected.` });
                  router.refresh();
                }
              } catch { setMessage({ error: true, text: "Couldn’t disconnect. Try again." }); }
            });
          }}>Disconnect</button>}
      </div>
    </form>
      {message && <p role={message.error ? "alert" : "status"} className="text-body-sm">{message.text}</p>}
      <a href={keysUrl} target="_blank" rel="noreferrer" className="self-start text-label-sm text-on-surface-muted underline underline-offset-4 hover:text-on-surface">
        {local ? "Set up Ollama" : provider === "ninerouter" ? "9Router setup guide" : `Get a ${label} API key`}
      </a>
    </div>
  </section>;
}
