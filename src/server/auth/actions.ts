"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { NEW_PASSWORD_PATTERN, PASSWORD_HINT, type AuthMode, type AuthState } from "@/shared/auth";
import { getAuthClient } from "./client";

const email = z.string().trim().max(254).pipe(z.email());
const password = z.string().min(1).max(256);
const newPassword = password.regex(new RegExp(`^${NEW_PASSWORD_PATTERN}$`, "u"), PASSWORD_HINT);
const configurationError = { kind: "error", message: "Account access is unavailable until Supabase is configured." } as const;
const serviceError = { kind: "error", message: "Account access is temporarily unavailable. Please try again." } as const;
const resetRequested = { kind: "success", message: "If an account exists for that email, you’ll receive a password reset link." } as const;
const checkEmail = { kind: "success", message: "Check your inbox to confirm your email. If the link opens in a different browser, log in with your password after confirming." } as const;

export async function submitCredentials(mode: AuthMode, _previous: AuthState, form: FormData): Promise<AuthState> {
  if (mode !== "signup" && mode !== "login") return serviceError;
  const signingUp = mode === "signup";
  const address = email.safeParse(form.get("email"));
  if (!address.success) return { kind: "error", message: "Enter a valid email address." };
  const secret = (signingUp ? newPassword : password).safeParse(form.get("password"));
  if (!secret.success) return { kind: "error", message: signingUp ? PASSWORD_HINT : "Enter your password." };

  const auth = await getAuthClient(true);
  if (!auth) return configurationError;
  const credentials = { email: address.data, password: secret.data };

  if (signingUp) {
    const { data, error } = await auth.client.auth.signUp({
      ...credentials,
      options: { emailRedirectTo: new URL("/auth/callback", auth.config.appOrigin).href },
    });
    if (error) {
      if (error.code === "weak_password") return { kind: "error", message: "Choose a stronger password." };
      if (error.code === "email_address_not_authorized") {
        return { kind: "error", message: "For this test, use the email address listed on your Supabase organization team." };
      }
      if (error.code === "user_already_exists" || error.code === "email_exists") return checkEmail;
      if (error.status === 429) return { kind: "error", message: "Too many attempts. Please wait before trying again." };
      return { kind: "error", message: "We couldn’t complete sign-up. Please try again or log in if you have an account." };
    }
    if (!data.session) return checkEmail;
  } else {
    const { error } = await auth.client.auth.signInWithPassword(credentials);
    if (error) {
      if (error.code === "email_not_confirmed") return { kind: "error", message: "Confirm your email before logging in." };
      if (error.code === "invalid_credentials") return { kind: "error", message: "Check your email or password and try again." };
      if (error.status === 429) return { kind: "error", message: "Too many attempts. Please wait before trying again." };
      return serviceError;
    }
  }

  redirect("/app");
}

export async function signInWithGoogle(): Promise<AuthState> {
  const auth = await getAuthClient(true);
  if (!auth?.config.googleEnabled) return { kind: "error", message: "Google sign-in has not been configured. You can continue with email." };

  const { data, error } = await auth.client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: new URL("/auth/callback", auth.config.appOrigin).href, scopes: "openid email profile" },
  });
  if (error || !data.url) return serviceError;
  redirect(data.url);
}

export async function requestPasswordReset(_previous: AuthState, form: FormData): Promise<AuthState> {
  const address = email.safeParse(form.get("email"));
  if (!address.success) return { kind: "error", message: "Enter a valid email address." };

  const auth = await getAuthClient(true);
  if (!auth) return configurationError;

  const { error } = await auth.client.auth.resetPasswordForEmail(address.data, {
    redirectTo: new URL("/auth/callback?flow=recovery", auth.config.appOrigin).href,
  });
  if (error?.status === 429) return { kind: "error", message: "Too many attempts. Please wait before trying again." };
  if (error?.status === 0 || (error?.status && error.status >= 500)) return serviceError;
  return resetRequested;
}

export async function updatePassword(_previous: AuthState, form: FormData): Promise<AuthState> {
  const next = newPassword.safeParse(form.get("password"));
  if (!next.success) return { kind: "error", message: PASSWORD_HINT };
  if (form.get("confirmPassword") !== next.data) return { kind: "error", message: "The passwords don’t match." };

  const auth = await getAuthClient(true);
  if (!auth) return configurationError;

  const { data: { user } } = await auth.client.auth.getUser();
  if (!user) redirect("/forgot-password?expired=1");

  const { error } = await auth.client.auth.updateUser({ password: next.data });
  if (error?.code === "same_password") return { kind: "error", message: "Choose a password you haven’t already used for this account." };
  if (error?.code === "weak_password") return { kind: "error", message: "Choose a stronger password." };
  if (error) return { kind: "error", message: "We couldn’t update your password. Request a new reset link and try again." };

  await auth.client.auth.signOut({ scope: "local" });
  redirect("/login?updated=1");
}

export async function confirmAuthEmail(type: "email" | "recovery", token: string) {
  if ((type !== "email" && type !== "recovery") || typeof token !== "string" || token.length < 16 || token.length > 512) {
    redirect("/login?link=invalid");
  }

  const auth = await getAuthClient(true);
  if (!auth) redirect("/login?link=invalid");

  const { data, error } = await auth.client.auth.verifyOtp({ type, token_hash: token });
  if (error || !data.session) redirect(type === "recovery" ? "/forgot-password?expired=1" : "/login?link=invalid");
  redirect(type === "recovery" ? "/reset-password" : "/app");
}

export async function signOut() {
  const auth = await getAuthClient(true);
  if (auth) {
    const { error } = await auth.client.auth.signOut({ scope: "local" });
    if (error) redirect("/app?signout=retry");
  }
  redirect("/login");
}
