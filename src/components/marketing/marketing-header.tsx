"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import Link from "next/link";

const navigation = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#features", label: "Features" },
];

export function MarketingHeader() {
  const menuButton = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-outline bg-surface">
      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-gutter-lg sm:px-gutter-lg lg:h-20 lg:px-gutter-xl">
        <a href="#top" aria-label="Off Campus home" className="inline-flex shrink-0 rounded-sm">
          <Image src="/landing/wordmark.webp" alt="" width={320} height={94} preload className="h-7 w-auto object-contain lg:h-8" />
        </a>
        <nav aria-label="Primary navigation" className="hidden items-center gap-gutter-xl md:flex">
          {navigation.map(({ href, label }) => (
            <a className="text-label-lg text-on-surface-muted hover:text-on-surface" href={href} key={href}>{label}</a>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-gutter-sm md:ml-0">
          <Link href="/login" className="hidden rounded-full px-4 py-2 text-label-lg hover:bg-surface-subtle md:inline-flex">Log in</Link>
          <Link href="/signup" className="rounded-full bg-primary px-3.5 py-2 text-label-sm text-on-primary hover:bg-primary-hover sm:px-gutter-lg sm:text-label-lg">
            Get started
          </Link>
        </div>
        <div className="md:hidden" onKeyDown={(event) => {
          if (event.key === "Escape" && menuOpen) {
            setMenuOpen(false);
            menuButton.current?.focus();
          }
        }}>
          <button ref={menuButton} type="button" aria-label="Navigation menu" aria-expanded={menuOpen}
            aria-controls="mobile-navigation" onClick={() => setMenuOpen(!menuOpen)}
            className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-surface-subtle">
            <span aria-hidden="true" className="material-symbols-outlined text-xl">menu</span>
          </button>
          <nav id="mobile-navigation" aria-label="Mobile navigation" hidden={!menuOpen}
            className="mobile-navigation absolute inset-x-0 top-full flex flex-col gap-1 border-b border-outline bg-surface p-4 shadow-sm">
            {navigation.map(({ href, label }) => (
              <a className="rounded-sm px-3 py-2 text-label-lg hover:bg-surface-subtle" href={href} key={href}
                onClick={() => setMenuOpen(false)}>
                {label}
              </a>
            ))}
            <Link href="/login" onClick={() => setMenuOpen(false)} className="rounded-sm px-3 py-2 text-left text-label-lg hover:bg-surface-subtle">Log in</Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
