import type { Metadata } from "next";
import { PublicDiscover } from "@/components/discover/public-discover";
import Link from "next/link";
import { Discover } from "@/components/discover/discover";
import { recentContacts } from "@/server/contacts/data";
import { getWorkspace } from "@/server/workspace";

export const metadata: Metadata = { title: "Discover | Off Campus" };

export default async function DiscoverPage({ searchParams }: { searchParams: Promise<{ source?: string }> }) {
  const workspace = await getWorkspace();
  if (!workspace) return null;
  const live = !!process.env.APOLLO_API_KEY?.trim();
  const finder = !!process.env.GROWTHTOOLKIT_API_KEY?.trim() &&
    process.env.GROWTHTOOLKIT_OWNER_EMAIL?.trim().toLowerCase() === workspace.user.email.toLowerCase();
  if ((await searchParams).source !== "apollo") return <PublicDiscover apollo={live} finder={finder} />;
  const contacts = await recentContacts(workspace.client, workspace.user.id);
  return <>
    <Link href="/app/discover" className="self-start text-label-md underline">Back to public profile search</Link>
    <Discover live={live} contactCount={contacts.count} finder={finder} />
  </>;
}
