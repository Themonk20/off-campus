"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import "./send-celebration.css";

const planeColors = [
  ["#FFFFFF", "#DCD1FA", "#F8A66D", "#9E89CE"],
  ["#FFFFFF", "#FFEDE4", "#9E89CE", "#F8A66D"],
  ["#FAF9F6", "#DCD1FA", "#F8A66D", "#F8A66D"],
  ["#FFFFFF", "#F6EDFF", "#DCD1FA", "#9E89CE"],
  ["#FFFFFF", "#F8A66D", "#FFEDE4", "#9E89CE"],
];
const wings = ["205,28 18,74 78,94", "205,28 78,94 94,132", "205,28 94,132 152,108", "78,94 94,132 114,106"];

export function SendCelebration({ count, sender, onClose }: { count: number; sender: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const modal = dialog.current;
    modal?.showModal();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timers = (reduced ? [0] : [120, 1250, 1750, 3150]).map((at, index) =>
      window.setTimeout(() => setPhase(reduced ? 4 : index + 1), at));
    return () => {
      timers.forEach(clearTimeout);
      modal?.close();
    };
  }, []);

  return <dialog ref={dialog} aria-label="Gmail send confirmation" onCancel={event => { event.preventDefault(); onClose(); }}
    className="design-gradient-flow fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 p-4 text-on-surface open:grid open:place-items-center">
    {phase < 3 && <div className="envelope-shell" aria-hidden="true">
      <div className={`envelope-box ${phase >= 1 ? "is-compact" : ""} ${phase === 2 ? "is-folding" : ""}`}>
        <svg viewBox="0 0 1440 900" preserveAspectRatio="none" className="block size-full">
          <polygon points="0,0 720,490 1440,0" fill="#F6EDFF" />
          <path d="M0 900 540 440 M1440 900 900 440" stroke="#E8E5E1" strokeWidth="3" />
          <polyline points="0,0 720,510 1440,0" fill="#FFFFFF" stroke="#27252C" strokeWidth="4" strokeLinejoin="round" />
          <circle cx="720" cy="510" r="34" fill="#F8A66D" stroke="#27252C" strokeWidth="4" />
          <circle cx="720" cy="510" r="11" fill="#FFFFFF" />
        </svg>
      </div>
    </div>}
    <div className="plane-stage" aria-hidden="true">
      {planeColors.map((colors, index) => <div key={index}
        className={`plane-actor plane-${index + 1} ${["w-36 sm:w-44", "w-32 sm:w-40", "w-32 sm:w-40", "w-28 sm:w-36", "w-28 sm:w-36"][index]} ${phase >= 2 ? "is-visible" : ""} ${phase >= 3 ? "is-flying" : ""}`}>
        <svg viewBox="0 0 220 150" className="h-auto w-full overflow-visible">
          {wings.map((points, wing) => <polygon key={points} points={points} fill={colors[wing]}
            stroke="#27252C" strokeWidth={wing === 3 ? 3 : 3.5} strokeLinejoin="round" />)}
        </svg>
      </div>)}
    </div>
    <section className={`confirmation-card relative z-20 flex w-full max-w-lg flex-col items-center gap-4 rounded-lg border border-outline bg-surface-card p-6 text-center shadow-sm sm:p-8 ${phase === 4 ? "is-shown" : ""}`}
      inert={phase !== 4} aria-labelledby="sent-heading">
      <div className="grid size-12 place-items-center rounded-full border border-outline bg-surface-lilac-tint text-on-secondary">
        <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 2 11 13m11-11-7 20-4-9-9-4Z" />
        </svg>
      </div>
      <p className="max-w-full break-words rounded-full bg-surface-tangerine-tint px-3 py-1 text-label-sm text-on-warning-container">Sent from {sender}</p>
      <h2 id="sent-heading" className="text-balance font-display text-headline-md">
        {count === 1 ? "Your email is on its way" : "Your emails are on their way"}
      </h2>
      <p className="text-body-md text-on-surface-muted">Gmail accepted {count === 1 ? "your message" : `all ${count} messages`}.</p>
      <div className="flex flex-wrap justify-center gap-2">
      <Link href="/app/outreach" className="rounded-full bg-primary px-5 py-2.5 text-label-md text-on-primary hover:bg-primary-hover">View in Outreach</Link>
      <button type="button" onClick={onClose} className="rounded-full border border-outline-strong px-5 py-2.5 text-label-md hover:bg-surface-subtle">
        View send results
      </button>
      </div>
    </section>
  </dialog>;
}
