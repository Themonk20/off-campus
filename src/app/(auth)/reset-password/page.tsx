import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthUtilityPage } from "@/components/auth/auth-utility-page";
import { RecoveryForm } from "@/components/auth/recovery-form";
import { getAuthClient } from "@/server/auth/client";

export const metadata: Metadata = { title: "Reset password | Off Campus" };

export default async function ResetPasswordPage() {
  const auth = await getAuthClient(false);
  if (!auth) redirect("/forgot-password?expired=1");

  const { data: { user } } = await auth.client.auth.getUser();
  if (!user) redirect("/forgot-password?expired=1");

  return (
    <AuthUtilityPage title="Set a new password">
      <RecoveryForm mode="reset" />
    </AuthUtilityPage>
  );
}
