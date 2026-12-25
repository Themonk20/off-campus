import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { getProfile, getResumes, verifiedOnboardingAccount } from "@/server/onboarding/data";

export const getWorkspace = cache(async () => {
  const account = await verifiedOnboardingAccount();
  if (!account) redirect("/login");

  const profile = await getProfile(account.client, account.user.id);
  if (profile.error) return null;
  if (!profile.data?.onboarding_completed_at) redirect("/onboarding");

  return { ...account, profile: profile.data };
});

export const getWorkspaceResumes = cache(getResumes);
