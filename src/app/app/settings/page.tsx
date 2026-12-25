import Link from "next/link";
import { getWorkspace } from "@/server/workspace";
import { listAiConnections } from "@/server/ai/connections";
import { AiSettings } from "@/components/settings/ai-settings";

export const metadata = { title: "Settings | Off Campus" };

export default async function SettingsPage() {
  const workspace = await getWorkspace();
  if (!workspace) return null;
  const connections = await listAiConnections(workspace.user.id);
  return <>
    <header className="border-b border-outline pb-4">
      <h1 className="font-display text-headline-md">Settings</h1>
    </header>
    <AiSettings {...connections} />
    <section className="rounded-md border border-outline bg-surface-card p-4">
      <h2 className="font-display text-headline-sm">Gmail</h2>
      <Link href="/app/studio/send" className="text-body-sm underline">Manage Gmail in Email Studio</Link>
    </section>
  </>;
}
