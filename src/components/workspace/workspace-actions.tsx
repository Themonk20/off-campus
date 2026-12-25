"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export type WorkspaceTool = "import" | "settings";

export function WorkspaceAction({ tool, children, className, label }: {
  tool: WorkspaceTool | "discover" | "resumes" | "studio" | "outreach";
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  if (tool === "discover" || tool === "resumes" || tool === "studio" || tool === "outreach" || tool === "settings") return <Link href={`/app/${tool}`} className={className} aria-label={label}>{children}</Link>;
  return <Link href="/app/contacts/import" className={className} aria-label={label}>{children}</Link>;
}
