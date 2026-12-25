"use client";

import { useActionState } from "react";
import { requestPasswordReset, updatePassword } from "@/server/auth/actions";
import { NEW_PASSWORD_PATTERN, PASSWORD_HINT } from "@/shared/auth";
import { AuthMessage } from "./auth-message";

const inputClass = "w-full rounded-[8px] border border-outline-strong bg-surface-card px-4 py-2.5 text-body-md focus:border-secondary-accent focus:outline-none focus:ring-2 focus:ring-secondary-accent/30";

export function RecoveryForm({ mode }: { mode: "request" | "reset" }) {
  const request = mode === "request";
  const [result, submit, pending] = useActionState(request ? requestPasswordReset : updatePassword, null);

  return (
    <form action={submit} className="flex flex-col gap-4">
      {request ? (
        <div className="flex flex-col gap-1">
          <label htmlFor="reset-email" className="text-label-md">Email address</label>
          <input id="reset-email" name="email" type="email" autoComplete="email" maxLength={254} required className={inputClass} />
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <label htmlFor="new-password" className="text-label-md">New password</label>
            <input id="new-password" name="password" type="password" autoComplete="new-password" required
              minLength={8} maxLength={256} pattern={NEW_PASSWORD_PATTERN} aria-describedby="new-password-hint" className={inputClass} />
            <p id="new-password-hint" className="text-label-sm text-on-surface-muted">{PASSWORD_HINT}</p>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="confirm-password" className="text-label-md">Confirm password</label>
            <input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" required
              minLength={8} maxLength={256} className={inputClass} />
          </div>
        </>
      )}

      <button type="submit" disabled={pending} className="rounded-full bg-primary px-5 py-3 text-label-lg text-on-primary hover:bg-primary-hover disabled:opacity-70">
        {pending ? "Please wait…" : request ? "Send reset link" : "Update password"}
      </button>
      <AuthMessage state={result} />
    </form>
  );
}
