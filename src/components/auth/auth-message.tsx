import type { AuthState } from "@/shared/auth";

export function AuthMessage({ state }: { state: AuthState }) {
  if (!state) return null;

  return (
    <p
      role={state.kind === "error" ? "alert" : "status"}
      className={`rounded-md border px-4 py-3 text-body-sm ${state.kind === "error"
        ? "border-[#ba1a00]/25 bg-[#ffdad6] text-[#410002]"
        : "border-outline bg-surface-lilac-tint text-on-secondary"}`}
    >
      {state.message}
    </p>
  );
}
