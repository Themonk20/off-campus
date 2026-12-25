import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { getWorkspace } from "@/server/workspace";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const workspace = await getWorkspace();
  if (!workspace) return <main className="mx-auto max-w-xl px-gutter-lg py-section-sm">
    <h1 className="font-display text-headline-sm">We couldn’t load your workspace.</h1>
    <p className="my-3 text-body-sm text-on-surface-muted">Refresh the page to try again.</p>
  </main>;

  const { user, profile } = workspace;
  return <WorkspaceShell account={{ name: profile.full_name.trim(), email: user.email }}>{children}</WorkspaceShell>;
}
