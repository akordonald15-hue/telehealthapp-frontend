"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import styles from "./season-greeting.module.css";

// A Christmas and New Year greeting on the landing page. It opens once per visit while the season
// lasts, flowers blow across the screen, and it closes on its own after 10 seconds (sooner if closed).
// After the season ends it stops appearing without anyone having to remove it.
const SEASON_START = new Date(2026, 11, 1); // 1 December 2026
const SEASON_END = new Date(2027, 0, 8); // shown up to and including 7 January 2027
const SEEN_KEY = "caretekk:season-greeting-2026";

export function inGreetingSeason(now = new Date()) {
  return now >= SEASON_START && now < SEASON_END;
}

// Fixed positions so every visit looks the same and nothing differs between server and browser.
const COLOURS = ["#F9A8C9", "#FFFFFF", "#FFD27A", "#B0C0DD", "#F47BA8", "#FFE9F2"];
const FLOWERS = Array.from({ length: 26 }, (_, index) => ({
  x: `${(index * 37 + 7) % 100}vw`,
  size: `${18 + ((index * 13) % 22)}px`,
  fall: `${7 + ((index * 7) % 6)}s`,
  delay: `${-((index * 11) % 90) / 10}s`,
  drift: `${index % 3 === 0 ? -12 : 18 + ((index * 5) % 16)}vw`,
  spin: `${4 + (index % 5)}s`,
  stillY: `${(index * 29) % 92}vh`,
  colour: COLOURS[index % COLOURS.length],
}));

function Flower({ colour }: { colour: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      {[0, 72, 144, 216, 288].map((turn) => (
        <ellipse key={turn} cx="20" cy="10" rx="7" ry="10" fill={colour} transform={`rotate(${turn} 20 20)`} opacity="0.95" />
      ))}
      <circle cx="20" cy="20" r="5" fill="#FFC23D" />
    </svg>
  );
}

export function SeasonGreeting() {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const titleId = useId();
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!inGreetingSeason()) return;
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return;
    } catch {
      // Private mode without storage: still greet once on this page load.
    }
    // Marked as seen only once it actually opens, so a quick remount doesn't skip it.
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {}
      setOpen(true);
    }, 600);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Focus the card itself, so screen readers start on the greeting and the countdown isn't paused by a focused button.
    cardRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setOpen(false);
      else setLeaving(true);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;
  // With reduced motion there is no fade-out to wait for, so close straight away.
  const close = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? setOpen(false) : setLeaving(true));

  return (
    <div
      className={cn(styles.overlay, leaving && styles.leaving, "fixed inset-0 z-[140] flex items-center justify-center overflow-hidden bg-primary-900/45 p-5 backdrop-blur-[3px]")}
      onAnimationEnd={(event) => {
        if (leaving && event.target === event.currentTarget) setOpen(false);
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {FLOWERS.map((flower, index) => (
          <span
            key={index}
            className={styles.flower}
            style={
              {
                "--x": flower.x,
                "--size": flower.size,
                "--fall": flower.fall,
                "--delay": flower.delay,
                "--drift": flower.drift,
                "--spin": flower.spin,
                "--still-y": flower.stillY,
              } as React.CSSProperties
            }
          >
            <Flower colour={flower.colour} />
          </span>
        ))}
      </div>

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={cardRef}
        tabIndex={-1}
        className={cn(
          styles.card,
          "relative w-full max-w-[440px] overflow-hidden rounded-[32px] outline-none bg-linear-to-br from-primary-500 via-primary-600 to-primary-700 px-6 pt-9 pb-7 text-center text-white shadow-[0_40px_90px_-30px_rgb(11_19_34/0.7)] sm:px-9",
        )}
      >
        {/* Soft circles behind the content, as on the install prompt. */}
        <span aria-hidden="true" className="absolute -top-16 -right-16 size-48 rounded-full bg-white/10" />
        <span aria-hidden="true" className="absolute -bottom-20 -left-14 size-44 rounded-full bg-white/[0.07]" />

        <button
          type="button"
          onClick={close}
          aria-label="Close greeting"
          className="absolute top-4 right-4 flex size-9 items-center justify-center rounded-full bg-white/15 text-white outline-none transition hover:bg-white/25 focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
        >
          <svg width="14" height="14" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <path d="M7.885 20.116L14 14M14 14l6.118-6.116M14 14L7.885 7.884M14 14l6.118 6.116" strokeWidth="3" strokeLinecap="round" stroke="currentColor" />
          </svg>
        </button>

        <div className="relative flex flex-col items-center gap-4">
          <span className={cn(styles.mark, "flex size-16 items-center justify-center rounded-2xl bg-white shadow-[0_12px_30px_-12px_rgb(0_0_0/0.45)]")}>
            <Image src="/img/footer/logo-mark.png" alt="" width={63} height={44} className="h-8 w-[46px]" />
          </span>
          <p className="rounded-full bg-white/15 px-4 py-1.5 font-manrope text-xs font-bold tracking-[0.18em] uppercase">Season’s Greetings</p>
          <h2 id={titleId} className="font-manrope text-[26px] leading-8 font-extrabold sm:text-[30px] sm:leading-9">
            Merry Christmas
            <br />
            <span className="text-[#FFD27A]">& a prosperous New Year</span>
          </h2>
          <p className="max-w-[340px] text-base leading-6 text-white/90">
            We wish you a Merry Christmas and a prosperous New Year, from all of us at Caretekk. We love you and appreciate your patronage.
          </p>
          <p className="font-manrope text-sm font-semibold text-white/75">With love, the Caretekk team ❤</p>

          <div className="mt-1 flex w-full flex-col gap-2 min-[380px]:flex-row">
            <button
              type="button"
              onClick={close}
              className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-white px-5 text-sm font-bold text-primary-600 outline-none transition-transform active:scale-[0.98] focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
            >
              Thank you
            </button>
            <Link
              href="/login"
              className="flex min-h-11 flex-1 items-center justify-center rounded-full border border-white/40 px-5 text-sm font-semibold text-white outline-none transition-colors hover:bg-white/10 focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
            >
              Sign in
            </Link>
          </div>
        </div>

        {/* Counts down 10 seconds, then the greeting closes. */}
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
          <span className={cn(styles.timer, "block h-full origin-left bg-[#FFD27A]")} onAnimationEnd={close} />
        </span>
      </section>
    </div>
  );
}
