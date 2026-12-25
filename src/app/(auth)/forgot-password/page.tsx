import type { Metadata } from "next";
import { AuthUtilityPage } from "@/components/auth/auth-utility-page";
import { RecoveryForm } from "@/components/auth/recovery-form";

export const metadata: Metadata = { title: "Forgot password | Off Campus" };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const { expired } = await searchParams;

  return (
    <AuthUtilityPage title="Forgot your password?" description={expired === "1"
      ? "Your reset link is invalid or expired. Enter your email to request another one."
      : "Enter the email address associated with your account to request a reset link."}>
      <RecoveryForm mode="request" />
    </AuthUtilityPage>
  );
}
