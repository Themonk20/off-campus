import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";

export const metadata: Metadata = { title: "Sign Up | Off Campus" };

export default function SignUpPage() {
  return <AuthPage mode="signup" />;
}
