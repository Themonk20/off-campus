"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { signOut } from "@/server/auth/actions";
import { WorkspaceIcon } from "./icons";

const navigation = [
  ["discover", "Discover"], ["contacts", "Contacts"], ["resumes", "Resume Library"],
  ["studio", "Email Studio"], ["outreach", "Outreach"], ["settings", "Settings"],
] as const;
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-accent";
const navigationButton = `flex min-h-9 w-full items-center gap-2 rounded-[8px] text-left text-body-sm ${focus}`;

type Account = { name: string; email: string };

function Wordmark({ compact = false }: { compact?: boolean }) {
  return <Link href="/" aria-label="Off Campus home" className={`inline-flex min-h-9 shrink-0 items-center rounded-sm ${focus}`}>
    {compact
      ? <Image src="/workspace/brand-icon.png" alt="" width={28} height={28} unoptimized />
      : <Image src="/landing/wordmark.webp" alt="" width={320} height={94} className="h-7 w-auto" />}
  </Link>;
}

function AccountMenu({ account, position }: { account: Account; position: "sidebar" | "compact" | "header" }) {
  const details = useRef<HTMLDetailsElement>(null);
  const avatarOnly = position !== "sidebar";
  const initials = account.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => Array.from(part)[0]).join("").toUpperCase() || "OC";
  const popupPosition = position === "header" ? "right-0 top-full mt-2" : position === "compact" ? "bottom-0 left-full ml-3" : "inset-x-0 bottom-full mb-2";

  return (
    <details ref={details} className="relative" onKeyDown={(event) => {
      if (event.key === "Escape" && details.current?.open) {
        details.current.open = false;
        details.current.querySelector("summary")?.focus();
      }
    }}>
      <summary aria-label={`Account menu for ${account.name}`}
        className={`flex cursor-pointer list-none items-center gap-2 rounded-[8px] text-left hover:bg-surface-subtle [&::-webkit-details-marker]:hidden ${focus} ${avatarOnly ? "size-10 justify-center" : "w-full p-2"}`}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-label-sm text-on-secondary">{initials}</span>
        {!avatarOnly && <>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-label-md">{account.name}</span>
            <span className="block truncate text-label-sm text-on-surface-subtle">{account.email}</span>
          </span>
          <WorkspaceIcon name="account" className="size-4 shrink-0 text-on-surface-subtle" />
        </>}
      </summary>
      <div className={`absolute z-30 min-w-48 rounded-md border border-outline bg-surface-card p-1.5 shadow-md ${popupPosition}`}>
        {avatarOnly && <div className="max-w-[240px] border-b border-outline px-2 py-2">
          <p className="truncate text-label-md">{account.name}</p>
          <p className="truncate text-label-sm text-on-surface-muted">{account.email}</p>
        </div>}
        <form action={signOut}>
          <button type="submit" className={`w-full rounded-sm px-2 py-2 text-left text-body-sm hover:bg-surface-subtle ${focus}`}>Sign out</button>
        </form>
      </div>
    </details>
  );
}

function Navigation({ compact, onNavigate }: { compact: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const alignment = compact ? "justify-center px-0" : "px-2";
  return (
    <nav aria-label="Workspace" className="flex flex-col gap-1">
      <Link href="/app" aria-current={pathname === "/app" ? "page" : undefined} aria-label={compact ? "Overview" : undefined}
        title={compact ? "Overview" : undefined} onClick={onNavigate}
        className={`${navigationButton} ${alignment} ${pathname === "/app" ? "bg-surface-lilac-tint font-medium" : "text-on-surface-muted hover:bg-surface-subtle"}`}>
        <WorkspaceIcon name="overview" />
        {!compact && "Overview"}
      </Link>
      {navigation.map(([tool, label]) => (
        <Link key={tool} href={`/app/${tool}`} onClick={onNavigate} aria-current={pathname.startsWith(`/app/${tool}`) ? "page" : undefined}
          aria-label={compact ? label : undefined} title={compact ? label : undefined}
          className={`${navigationButton} ${alignment} ${pathname.startsWith(`/app/${tool}`) ? "bg-surface-lilac-tint font-medium" : "text-on-surface-muted hover:bg-surface-subtle"}`}>
          <WorkspaceIcon name={tool === "outreach" || tool === "settings" ? tool : "contacts"} />
          {!compact && label}
        </Link>
      ))}
    </nav>
  );
}

export function WorkspaceShell({ account, children }: { account: Account; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const mobileDrawer = useRef<HTMLDialogElement>(null);
  const drawerTitle = useId();
  const drawerId = useId();

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches && mobileDrawer.current?.open) mobileDrawer.current.close();
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <>
      <div className="min-h-dvh bg-surface text-on-surface antialiased lg:flex">
        <a href="#workspace-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary">
          Skip to workspace content
        </a>
        <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between gap-2 border-b border-outline bg-surface px-gutter-md lg:hidden">
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Open workspace menu" aria-haspopup="dialog" aria-expanded={drawerOpen} aria-controls={drawerId}
              className={`grid size-9 place-items-center rounded-sm border border-outline bg-surface-card hover:bg-surface-subtle ${focus}`}
              onClick={() => { mobileDrawer.current?.showModal(); setDrawerOpen(true); }}>
              <WorkspaceIcon name="menu" />
            </button>
            <Wordmark />
          </div>
          <AccountMenu account={account} position="header" />
        </header>
        <aside aria-label="Workspace navigation" className={`sticky top-0 hidden h-dvh shrink-0 flex-col justify-between border-r border-outline bg-surface lg:flex ${collapsed ? "w-16" : "w-60"}`}>
          <div className={`flex min-h-0 flex-col gap-gutter-lg overflow-y-auto py-gutter-md ${collapsed ? "px-2" : "px-gutter-md"}`}>
            <div className={`flex shrink-0 items-center gap-1 ${collapsed ? "flex-col" : "justify-between px-2"}`}>
              <Wordmark compact={collapsed} />
              <button type="button" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                className={`grid size-8 shrink-0 place-items-center rounded-sm text-on-surface-subtle hover:bg-surface-subtle ${focus}`}
                onClick={() => setCollapsed(!collapsed)}>
                <WorkspaceIcon name="collapse" className={`size-4 ${collapsed ? "-scale-x-100" : ""}`} />
              </button>
            </div>
            <Navigation compact={collapsed} />
          </div>
          <div className={`border-t border-outline ${collapsed ? "grid justify-center px-2 py-3" : "p-gutter-md"}`}>
            <AccountMenu account={account} position={collapsed ? "compact" : "sidebar"} />
          </div>
        </aside>
        <main id="workspace-content" className="mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col gap-gutter-lg px-gutter-md py-gutter-lg lg:px-gutter-xl">
          {children}
        </main>
      </div>

      <dialog ref={mobileDrawer} id={drawerId} aria-labelledby={drawerTitle} onClose={() => setDrawerOpen(false)}
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-dvh w-64 max-w-[85vw] border-r border-outline bg-surface text-on-surface backdrop:bg-primary/30">
        <div className="flex min-h-full flex-col justify-between p-gutter-md">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-outline pb-2">
              <h2 id={drawerTitle} className="sr-only">Workspace menu</h2>
              <Wordmark />
              <button type="button" aria-label="Close workspace menu" onClick={() => mobileDrawer.current?.close()} className={`grid size-9 place-items-center rounded-sm hover:bg-surface-subtle ${focus}`}>
                <WorkspaceIcon name="close" />
              </button>
            </div>
            <Navigation compact={false} onNavigate={() => mobileDrawer.current?.close()} />
          </div>
          <div className="border-t border-outline pt-2">
            <AccountMenu account={account} position="sidebar" />
          </div>
        </div>
      </dialog>

    </>
  );
}
