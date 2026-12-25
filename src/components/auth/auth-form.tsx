"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signInWithGoogle, submitCredentials } from "@/server/auth/actions";
import { NEW_PASSWORD_PATTERN, PASSWORD_HINT, type AuthMode } from "@/shared/auth";
import { AuthMessage } from "./auth-message";

const inputClass = "w-full rounded-[8px] border border-outline-strong bg-surface-card px-gutter-md py-2.5 text-body-md text-on-surface placeholder:text-on-surface-subtle focus:border-secondary-accent focus:outline-none focus:ring-2 focus:ring-secondary-accent/30";
const buttonFocus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-accent";

function GoogleMark() {
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
    </svg>
  );
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const signup = mode === "signup";
  const [visible, setVisible] = useState(false);
  const [address, setAddress] = useState("");
  const [result, submit, pending] = useActionState(submitCredentials.bind(null, mode), null);
  const [googleResult, startGoogle, googlePending] = useActionState(signInWithGoogle, null);

  return (
    <>
      <form action={startGoogle} className="flex flex-col gap-gutter-sm">
        <button type="submit" disabled={googlePending} aria-describedby="google-signin-hint"
          className={`inline-flex w-full items-center justify-center gap-gutter-sm rounded-full border border-outline-strong bg-surface-card px-gutter-lg py-3 text-label-lg transition-colors hover:bg-surface-subtle ${buttonFocus}`}>
          <GoogleMark />
          {googlePending ? "Connecting…" : "Continue with Google"}
        </button>
        <p id="google-signin-hint" className="text-center text-label-sm text-balance text-on-surface-subtle">
          Used for account sign-in only. Gmail sending permission is requested separately later.
        </p>
        <AuthMessage state={googleResult} />
      </form>

      <div className="flex items-center py-gutter-xs">
        <span aria-hidden="true" className="grow border-t border-outline" />
        <span className="shrink-0 px-gutter-md text-label-sm text-on-surface-subtle">
          {signup ? "or register with email" : "or sign in with email"}
        </span>
        <span aria-hidden="true" className="grow border-t border-outline" />
      </div>

      <form action={submit} className="flex flex-col gap-gutter-md">
        <AuthMessage state={result} />
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="account-email" className="text-label-md">Email address</label>
          <input id="account-email" name="email" type="email" value={address} onChange={(event) => setAddress(event.target.value)} maxLength={254} autoComplete={signup ? "email" : "username"}
            required placeholder="maya.lin@berkeley.edu" className={inputClass} />
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-sm">
            <label htmlFor="account-password" className="text-label-md">Password</label>
            {!signup && (
              <Link href="/forgot-password" className={`rounded-sm text-label-sm text-on-surface-muted underline decoration-outline-strong underline-offset-4 hover:text-on-surface ${buttonFocus}`}>
                Forgot password?
              </Link>
            )}
          </div>
          <div className="relative">
            <input id="account-password" name="password" maxLength={256} type={visible ? "text" : "password"}
              autoComplete={signup ? "new-password" : "current-password"} required
              minLength={signup ? 8 : undefined} pattern={signup ? NEW_PASSWORD_PATTERN : undefined}
              title={signup ? PASSWORD_HINT : undefined}
              aria-describedby={signup ? "password-hint" : undefined}
              placeholder={signup ? "At least 8 characters" : undefined} className={`${inputClass} pr-12`} />
            <button type="button" aria-label={visible ? "Hide password" : "Show password"} aria-controls="account-password"
              onClick={() => setVisible(!visible)}
              className={`absolute inset-y-0 right-0 grid w-11 place-items-center rounded-[8px] text-on-surface-subtle hover:text-on-surface ${buttonFocus}`}>
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
                {visible && <path d="m3 3 18 18" />}
              </svg>
            </button>
          </div>
          {signup && (
            <p id="password-hint" className="text-label-sm text-on-surface-subtle">
              {PASSWORD_HINT}
            </p>
          )}
        </div>

        <button type="submit" disabled={pending}
          className={`mt-gutter-xs w-full rounded-full bg-primary px-gutter-lg py-3 text-label-lg text-on-primary transition-colors hover:bg-primary-hover ${buttonFocus}`}>
          {pending ? "Please wait…" : signup ? "Create account" : "Log in"}
        </button>

      </form>
    </>
  );
}
