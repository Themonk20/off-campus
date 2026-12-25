"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ComputerArtwork } from "./computer-artwork";

const celebration = Array.from({ length: 20 }, (_, index) => ({
  image: `/landing/offer-${index % 4 + 1}.svg`,
  start: (index * 37) % 95,
  delay: index % 7 * 135,
  duration: 2600 + index % 5 * 185,
  sway: (index % 9 - 4) * 13,
}));

export function HeroComputer() {
  const artwork = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [greeting, setGreeting] = useState(false);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const eyes = [...(artwork.current?.querySelectorAll<SVGGElement>('[id^="mac-pupil-"]') ?? [])];
    const followPointer = (event: PointerEvent) => {
      if (motion.matches || event.pointerType === "touch") return;
      for (const pupil of eyes) {
        const bounds = pupil.parentElement?.getBoundingClientRect();
        if (!bounds) continue;
        const x = event.clientX - bounds.left - bounds.width / 2;
        const y = event.clientY - bounds.top - bounds.height / 2;
        const angle = Math.atan2(y, x);
        const distance = Math.min(7, Math.hypot(x, y) / 28);
        pupil.style.transform = `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px)`;
      }
    };
    const resetEyes = () => {
      for (const pupil of eyes) pupil.style.removeProperty("transform");
    };

    window.addEventListener("pointermove", followPointer, { passive: true });
    motion.addEventListener("change", resetEyes);
    return () => {
      window.removeEventListener("pointermove", followPointer);
      motion.removeEventListener("change", resetEyes);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function sayHello() {
    setGreeting(true);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setBurst((previous) => previous + 1);
      for (const eye of artwork.current?.querySelectorAll<SVGGElement>('[id^="mac-eye-"]') ?? []) {
        eye.animate(
          [{ scale: "1 1" }, { scale: "1 .1" }, { scale: "1 1" }],
          { duration: 240, easing: "ease-in-out" },
        );
      }
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setGreeting(false), 3200);
  }

  return (
    <div className="relative mx-auto mt-gutter-xl flex max-w-5xl flex-col items-center px-3 sm:px-gutter-lg">
      <div className="relative flex w-full max-w-2xl items-center justify-center py-gutter-md">
        <div aria-hidden="true" className="pointer-events-none absolute aspect-square w-[59%] max-w-80 rounded-full bg-surface-lilac-tint opacity-80" />
        <div role="status" className={`mac-greeting absolute top-0 z-20 rounded-full border-2 border-primary bg-surface-card px-3 py-2 text-center font-display text-label-sm font-semibold shadow-sm sm:px-5 sm:text-label-lg ${greeting ? "opacity-100" : "opacity-0"}`}>
          {greeting && "Hi, your next job is closer than you think."}
        </div>
        <button ref={artwork} type="button" onClick={sayHello} aria-label="Say hi to the Off Campus computer"
          className="relative z-10 block w-full max-w-xl cursor-pointer rounded-lg">
          <ComputerArtwork />
        </button>
      </div>
      <p aria-hidden="true" className="flex items-center gap-gutter-sm text-label-sm text-on-surface-subtle">
        <span className="size-2 rounded-full bg-tertiary" />
        <span className="pointer-hint">Move your cursor · Click to say hi</span>
        <span className="touch-hint">Tap to say hi</span>
      </p>
      {burst > 0 && (
        <div key={burst} className="offer-rain" aria-hidden="true">
          {celebration.map((letter, index) => (
            <span className="offer-letter" key={index} style={{
              left: `${letter.start}%`, animationDelay: `${letter.delay}ms`,
              animationDuration: `${letter.duration}ms`, "--offer-sway": `${letter.sway}px`,
            } as CSSProperties}>
              <Image src={letter.image} alt="" width={55} height={68} unoptimized />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
