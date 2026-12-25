"use client";

import { useActionState, useState, type KeyboardEvent } from "react";
import { savePreferences } from "@/server/onboarding/actions";
import { baseRoles, onboardingHref, type PreferenceDraft } from "@/shared/onboarding";
import { BackLink, Field, NextButton, StepError, StepHeading, inputStyle, panelStyle, secondaryStyle } from "./ui";

const locations = [["yes", "Open to relocating"], ["remote", "Remote preferred"], ["local", "Stay local"]] as const;
const selectedStyle = "border-secondary-accent bg-surface-lilac-tint text-on-secondary";
const unselectedStyle = "border-outline-strong bg-surface-card hover:bg-surface-subtle";
const pillStyle = "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-label-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-accent";

export function PreferencesStep({ preferences }: { preferences: PreferenceDraft | null }) {
  const [result, submit, pending] = useActionState(savePreferences, null);
  const [roles, setRoles] = useState(preferences?.target_roles ?? []);
  const [custom, setCustom] = useState("");
  const atLimit = roles.length >= 12;

  function addRole() {
    const value = custom.trim();
    if (!value || atLimit) return;
    const existing = [...baseRoles, ...roles].find((role) => role.toLowerCase() === value.toLowerCase());
    if (!roles.includes(existing ?? value)) setRoles([...roles, existing ?? value]);
    setCustom("");
  }

  function addRoleOnEnter(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    addRole();
  }

  return (
    <>
      <StepHeading title="What kind of roles are you exploring?">
        Select the areas you are curious about so Off Campus can highlight relevant people and tailor your résumé recommendations.
      </StepHeading>
      <form action={submit} className={panelStyle}>
        <fieldset className="min-w-0">
          <legend className="sr-only">Target roles</legend>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p aria-hidden="true" className="text-label-md">Target roles</p>
            <p aria-live="polite" className="text-label-sm text-on-surface-subtle">{roles.length} selected</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[...baseRoles, ...roles.filter((role) => !baseRoles.includes(role))].map((role) => {
              const active = roles.includes(role);
              return <button key={role} type="button" aria-pressed={active} disabled={!active && atLimit}
                onClick={() => setRoles(active ? roles.filter((item) => item !== role) : [...roles, role])}
                className={`${pillStyle} ${active ? selectedStyle : unselectedStyle} disabled:opacity-50`}>
                {role}
              </button>;
            })}
            {roles.map((role) => <input type="hidden" key={role} name="roles" value={role} />)}
          </div>
          <div className="mt-4">
            <label htmlFor="custom-role" className="text-label-md">Add a custom role</label>
            <div className="mt-1 flex gap-2">
              <input id="custom-role" value={custom} onChange={(event) => setCustom(event.target.value)} onKeyDown={addRoleOnEnter}
                maxLength={64} placeholder="e.g., Chief of Staff" className={inputStyle} />
              <button type="button" onClick={addRole} disabled={!custom.trim() || atLimit} className={secondaryStyle}>Add</button>
            </div>
            {atLimit && <p className="mt-1 text-label-sm text-on-surface-subtle">You can select up to 12 roles.</p>}
          </div>
        </fieldset>

        <Field id="industries" label="Preferred industries" optional>
          <input id="industries" name="industries" defaultValue={preferences?.preferred_industries.join(", ")} maxLength={400} placeholder="Climate tech, Developer tools" className={inputStyle} />
        </Field>
        <Field id="locations" label="Preferred locations" optional>
          <input id="locations" name="locations" defaultValue={preferences?.preferred_locations.join(", ")} maxLength={400} placeholder="San Francisco, New York, Remote" className={inputStyle} />
        </Field>
        <fieldset>
          <legend className="sr-only">Willingness to relocate</legend>
          <div aria-hidden="true" className="mb-2 flex items-center justify-between gap-2">
            <span className="text-label-md">Willingness to relocate</span>
            <span className="text-label-sm text-on-surface-subtle">Optional</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {locations.map(([value, label]) => <label key={value} className="cursor-pointer">
              <input className="peer sr-only" type="radio" name="relocation" value={value} defaultChecked={preferences?.relocation === value} />
              <span className={`${pillStyle} ${unselectedStyle} peer-checked:border-secondary-accent peer-checked:bg-surface-lilac-tint peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-secondary-accent`}>{label}</span>
            </label>)}
          </div>
        </fieldset>
        <StepError message={result?.error} />
        <div className="flex items-center justify-between gap-3 border-t border-outline pt-gutter-md">
          <BackLink href={onboardingHref("about")} />
          <NextButton pending={pending} />
        </div>
      </form>
    </>
  );
}
