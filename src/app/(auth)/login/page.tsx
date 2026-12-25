import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";

export const metadata: Metadata = { title: "Log In | Off Campus" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ updated?: string; link?: string }>;
}) {
  const { updated, link } = await searchParams;
  if (updated === "1") {
    return <AuthPage mode="login" notice={{ kind: "success", message: "Your password was updated. Log in with your new password." }} />;
  }
  if (link === "used-or-expired") {
    return <AuthPage mode="login" notice={{ kind: "error", message: "This confirmation link was already used or has expired. If you’ve confirmed your email, log in with the password you chose at sign-up." }} />;
  }
  if (link === "browser") {
    return <AuthPage mode="login" notice={{ kind: "error", message: "This browser couldn’t finish automatic sign-in. If you just confirmed your email, log in with your password." }} />;
  }
  if (link === "invalid") {
    return <AuthPage mode="login" notice={{ kind: "error", message: "That sign-in link is invalid or expired. Try logging in or request a new password reset link." }} />;
  }
  return <AuthPage mode="login" />;
}
