"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { DancingSanta } from "./dancing-santa";
import { currentGreeting, GREETING_IDS, greetingFor, type Greeting, type GreetingId } from "./greeting-calendar";
import styles from "./season-greeting.module.css";

// Greetings on the landing page for the occasion at hand: Christmas at Christmas, the New Year at
// the New Year, then Valentine's Day and World Health Day (see greeting-calendar.ts for the dates).
// Each is a short carousel of cards that plays over about 10 seconds while emojis pop out and rain
// down, and it opens once per visit while its occasion lasts. Add ?greeting=<id> to the address to
// preview any occasion's cards out of season.

// Use a local cursive stack; the greeting must not require a font download.

const EMOJIS: Record<GreetingId, string[]> = {
  christmas: ["🎄", "🎅", "🎁", "🎀", "✨", "⛄", "🥳", "🎉"],
  "new-year": ["🥳", "🎉", "🤩", "🎊", "🥰", "🎁", "🪄", "🎀"],
  valentine: ["❤️", "💖", "💝", "🌹", "🥰", "💌", "💕", "🎀"],
  "world-health-day": ["💙", "🩺", "💪", "🍎", "🥗", "🏃", "💧", "😊"],
};

// Fixed positions so every visit looks the same and nothing differs between server and browser.
function rainOf(emojis: string[]) {
  return Array.from({ length: 24 }, (_, index) => ({
    emoji: emojis[index % emojis.length],
    x: `${(index * 37 + 7) % 100}vw`,
    size: `${20 + ((index * 13) % 18)}px`,
    fall: `${6 + ((index * 7) % 5)}s`,
    delay: `${-((index * 11) % 80) / 10}s`,
    drift: `${index % 3 === 0 ? -10 : 12 + ((index * 5) % 14)}vw`,
    spin: `${3 + (index % 4)}s`,
    stillY: `${(index * 29) % 92}vh`,
  }));
}

function burstOf(emojis: string[]) {
  return Array.from({ length: 28 }, (_, index) => {
    const angle = (index / 28) * Math.PI * 2 + (index % 2 ? 0.12 : -0.08);
    const distance = 150 + ((index * 41) % 170);
    return {
      emoji: emojis[(index * 3) % emojis.length],
      dx: `${Math.round(Math.cos(angle) * distance)}px`,
      dy: `${Math.round(Math.sin(angle) * distance * 0.9)}px`,
      size: `${22 + ((index * 7) % 16)}px`,
      delay: `${(index % 4) * 40}ms`,
      turn: `${(index % 2 ? 1 : -1) * (120 + ((index * 37) % 240))}deg`,
    };
  });
}

const SNOW = Array.from({ length: 22 }, (_, index) => ({
  x: `${(index * 43 + 5) % 100}%`,
  s: `${3 + (index % 4)}px`,
  t: `${4 + (index % 5)}s`,
  d: `${-((index * 7) % 50) / 10}s`,
  w: `${index % 2 ? 18 : -14}px`,
}));

const FIREWORKS = [
  { top: "16%", left: "18%", c: "#FFD27A", d: "0s" },
  { top: "12%", left: "80%", c: "#F9A8C9", d: "0.6s" },
  { top: "34%", left: "88%", c: "#B0C0DD", d: "1.1s" },
  { top: "30%", left: "8%", c: "#FFFFFF", d: "0.9s" },
];

const CARD = "absolute inset-0 overflow-hidden rounded-[30px] shadow-[0_30px_70px_-25px_rgb(11_19_34/0.75)]";

function CaretekkSignature({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center justify-center gap-2">
      <span className="flex size-9 items-center justify-center rounded-xl bg-white shadow-sm">
        <Image src="/img/footer/logo-mark.png" alt="" width={63} height={44} className="h-[18px] w-[26px]" />
      </span>
      <span className={cn(styles.scriptFont, "text-[34px] leading-none", light ? "text-white" : "text-primary-600")}>Caretekk</span>
    </span>
  );
}

/** Merry Christmas, with a dancing Father Christmas in the snow. */
function ChristmasCard() {
  return (
    <div className={cn(CARD, "bg-[radial-gradient(circle_at_50%_30%,#E6303F_0%,#B5132A_55%,#7D0B1C_100%)] text-white")}>
      {SNOW.map((flake, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={styles.snow}
          style={{ "--x": flake.x, "--s": flake.s, "--t": flake.t, "--d": flake.d, "--w": flake.w } as React.CSSProperties}
        />
      ))}
      {/* Slanted candy-stripe ribbon across the top-right corner */}
      <span aria-hidden="true" className={cn(styles.ribbon, "absolute top-7 -right-14 h-7 w-56 rotate-45 shadow-md")} />
      {/* Slanted gold band behind the greeting */}
      <span aria-hidden="true" className="absolute inset-x-[-20%] bottom-[23%] h-20 -skew-y-6 bg-[#F5C04E]/15">
        <span className={cn(styles.shine, "absolute inset-0")} />
      </span>

      <div className="relative flex h-full flex-col items-center px-6 pt-7 pb-6 text-center">
        <p className="-rotate-3 rounded-full bg-white/15 px-4 py-1 font-manrope text-[11px] font-bold tracking-[0.14em] whitespace-nowrap uppercase min-[360px]:tracking-[0.22em]">
          🎄 Season’s Greetings 🎄
        </p>
        <DancingSanta className="my-auto h-[38%] min-h-[110px] w-auto" />
        <p className="-rotate-6 leading-none">
          <span className={cn(styles.scriptFont, "block text-[clamp(40px,11vw,48px)] text-white")}>Merry</span>
          <span className={cn(styles.scriptFont, styles.goldText, "-mt-2 block px-2 text-[clamp(54px,15vw,66px)] whitespace-nowrap")}>Christmas</span>
        </p>
        <p className="mt-3 max-w-[290px] text-sm leading-5 font-medium text-balance text-white/90">We wish you a Merry Christmas, from all of us at</p>
        <div className="mt-2">
          <CaretekkSignature light />
        </div>
      </div>
    </div>
  );
}

/** Happy & Prosperous New Year, with fireworks and the year in slanted gold. */
function NewYearCard({ year }: { year: number }) {
  return (
    <div className={cn(CARD, "bg-[radial-gradient(circle_at_50%_20%,#2E4E87_0%,#172744_60%,#0B1322_100%)] text-white")}>
      {FIREWORKS.map((spark, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={styles.firework}
          style={{ top: spark.top, left: spark.left, "--c": spark.c, "--d": spark.d } as React.CSSProperties}
        />
      ))}
      {/* Slanted bands */}
      <span aria-hidden="true" className="absolute -left-10 top-[58%] h-16 w-[140%] -rotate-12 bg-white/[0.06]" />
      <span aria-hidden="true" className="absolute -left-10 top-[70%] h-3 w-[140%] -rotate-12 bg-[#F5C04E]/50">
        <span className={cn(styles.shine, "absolute inset-0")} />
      </span>

      <div className="relative flex h-full flex-col items-center justify-center px-6 pt-8 pb-7 text-center">
        <p className="font-manrope text-xs font-bold tracking-[0.3em] text-[#FFD27A] uppercase">✨ Cheers to ✨</p>
        <p className={cn(styles.scriptFont, "mt-1 -rotate-6 text-[clamp(56px,16vw,72px)] leading-none text-white")}>Happy</p>
        <p className="font-manrope text-[clamp(28px,8vw,34px)] leading-tight font-extrabold tracking-tight">New Year</p>
        <p className={cn(styles.goldText, "my-2 -skew-x-12 font-manrope text-[clamp(72px,22vw,104px)] leading-none font-extrabold tracking-tighter")}>
          {year}
        </p>
        <p className={cn(styles.scriptFont, "-rotate-3 text-[34px] leading-tight text-[#FFD27A]")}>& a prosperous one!</p>
        <p className="mt-3 max-w-[280px] text-sm leading-5 text-white/85">May the new year bring you good health, joy and prosperity.</p>
      </div>
    </div>
  );
}

/** Thank you, with the buttons; closes every occasion. */
function ThankYouCard({ onClose, active, wish }: { onClose: () => void; active: boolean; wish: string }) {
  return (
    <div className={cn(CARD, "bg-[linear-gradient(160deg,#FFFDF7_0%,#FFF4DE_100%)] text-black-500")}>
      {/* Slanted brand and gold bands across the top */}
      <span aria-hidden="true" className="absolute -top-6 -left-10 h-24 w-[140%] -rotate-6 bg-linear-to-r from-primary-500 to-primary-700" />
      <span aria-hidden="true" className="absolute top-[74px] -left-10 h-2.5 w-[140%] -rotate-6 bg-[#F5C04E]" />
      <span aria-hidden="true" className={cn(styles.ribbon, "absolute -bottom-3 -left-12 h-6 w-48 rotate-[30deg] opacity-80")} />
      {/* A large, soft Caretekk mark behind the message, as behind the landing page heading. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute top-[58%] left-1/2 w-[125%] -translate-x-1/2 -translate-y-1/2 opacity-[0.14] blur-[5px] select-none"
      >
        <defs>
          <linearGradient id="greeting-thanks-mark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6181BA" />
            <stop offset="100%" stopColor="#223A65" />
          </linearGradient>
        </defs>
        <path d="M161.3 51.6A78 78 0 1 0 161.3 148.4" stroke="url(#greeting-thanks-mark)" strokeWidth="16" />
        <path d="M40 100h40l10-34 16 68 14-52 8 18h34" stroke="url(#greeting-thanks-mark)" strokeWidth="9" />
        <circle cx="170" cy="100" r="8" fill="url(#greeting-thanks-mark)" />
      </svg>

      <div className="relative flex h-full flex-col items-center px-6 pt-[104px] pb-6 text-center [@media(max-height:640px)]:pt-[92px] [@media(max-height:640px)]:pb-4">
        <span className={cn(styles.heartbeat, "text-4xl [@media(max-height:640px)]:text-3xl")} aria-hidden="true">
          🥰
        </span>
        <p className={cn(styles.scriptFont, "mt-1 -rotate-3 text-[clamp(54px,15vw,64px)] leading-none text-primary-600")}>Thank you</p>
        <p className="mt-3 max-w-[290px] font-manrope text-base leading-6 font-semibold text-black-500">
          We love you and appreciate your patronage.
        </p>
        <p className="mt-2 max-w-[290px] text-sm leading-5 text-grey-500 [@media(max-height:640px)]:hidden">
          {wish}
        </p>
        <div className="mt-auto flex w-full flex-col items-center gap-4 [@media(max-height:640px)]:gap-2.5">
          <p className="text-xs font-semibold tracking-[0.2em] text-grey-400 uppercase">With love,</p>
          <CaretekkSignature />
          <div className="flex w-full gap-2">
            <button
              type="button"
              tabIndex={active ? 0 : -1}
              onClick={onClose}
              className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-primary-500 px-3 text-sm font-bold whitespace-nowrap text-white outline-none transition-transform active:scale-[0.98] focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
            >
              Thank you 🎉
            </button>
            <Link
              href="/login"
              tabIndex={active ? 0 : -1}
              className="flex min-h-11 flex-1 items-center justify-center rounded-full border border-primary-500 px-4 text-sm font-semibold text-primary-500 outline-none transition-colors hover:bg-primary-50 focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Happy Valentine's Day: rose pink with a beating heart and slanted ribbons. */
function ValentineCard() {
  return (
    <div className={cn(CARD, "bg-[radial-gradient(circle_at_50%_25%,#F472A6_0%,#D6336C_55%,#8E1846_100%)] text-white")}>
      <span aria-hidden="true" className="absolute -left-10 top-[60%] h-16 w-[140%] -rotate-12 bg-white/[0.08]" />
      <span aria-hidden="true" className="absolute -left-10 top-[72%] h-3 w-[140%] -rotate-12 bg-[#FFD27A]/60">
        <span className={cn(styles.shine, "absolute inset-0")} />
      </span>
      <div className="relative flex h-full flex-col items-center justify-center px-6 pt-8 pb-7 text-center">
        <p className="font-manrope text-xs font-bold tracking-[0.3em] text-[#FFE3EE] uppercase">💌 14 February 💌</p>
        <span aria-hidden="true" className={cn(styles.heartbeat, "my-4 text-7xl")}>
          ❤️
        </span>
        <p className={cn(styles.scriptFont, "-rotate-6 text-[clamp(56px,16vw,70px)] leading-none")}>Happy</p>
        <p className={cn(styles.scriptFont, styles.goldText, "-rotate-6 px-2 text-[clamp(44px,13vw,56px)] leading-tight whitespace-nowrap")}>
          Valentine’s Day
        </p>
        <p className="mt-4 max-w-[280px] text-sm leading-5 text-balance text-white/90">
          Love is caring, for the people you love and for yourself. Take good care of your heart.
        </p>
      </div>
    </div>
  );
}

/** World Health Day (7 April): brand blue with a heartbeat line. */
function WorldHealthCard() {
  return (
    <div className={cn(CARD, "bg-[radial-gradient(circle_at_50%_20%,#6181BA_0%,#3961A9_45%,#172744_100%)] text-white")}>
      <span aria-hidden="true" className="absolute -left-10 top-[64%] h-16 w-[140%] -rotate-12 bg-white/[0.07]" />
      <span aria-hidden="true" className="absolute -left-10 top-[76%] h-3 w-[140%] -rotate-12 bg-[#34D399]/60">
        <span className={cn(styles.shine, "absolute inset-0")} />
      </span>
      <div className="relative flex h-full flex-col items-center justify-center px-6 pt-8 pb-7 text-center">
        <p className="font-manrope text-xs font-bold tracking-[0.3em] text-[#A7F3D0] uppercase">🌍 7 April 🌍</p>
        <svg aria-hidden="true" viewBox="0 0 200 60" className={cn(styles.heartbeat, "my-5 w-48")} fill="none">
          <path
            d="M0 32h52l10-20 14 40 14-48 12 36 8-8h90"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <p className={cn(styles.scriptFont, "-rotate-6 text-[clamp(52px,15vw,64px)] leading-none")}>World</p>
        <p className="font-manrope text-[clamp(28px,8vw,34px)] leading-tight font-extrabold tracking-tight">Health Day</p>
        <p className={cn(styles.scriptFont, "mt-2 -rotate-3 text-[32px] leading-tight text-[#A7F3D0]")}>Health is wealth</p>
        <p className="mt-3 max-w-[280px] text-sm leading-5 text-balance text-white/90">
          A good day to check in on your health. A licensed doctor is only a tap away.
        </p>
      </div>
    </div>
  );
}

type Slide = { label: string; ms: number; card: (props: { onClose: () => void; active: boolean }) => React.ReactNode };

// The cards for each occasion; together each set plays for about 10 seconds.
function slidesFor(greeting: Greeting): { title: string; slides: Slide[] } {
  const thanks = (wish: string, ms = 5200): Slide => ({
    label: "Thank you",
    ms,
    card: ({ onClose, active }) => <ThankYouCard onClose={onClose} active={active} wish={wish} />,
  });
  switch (greeting.id) {
    case "christmas":
      return {
        title: "Season’s greetings from Caretekk: Merry Christmas. We love you and appreciate your patronage.",
        slides: [{ label: "Merry Christmas", ms: 4800, card: () => <ChristmasCard /> }, thanks("Merry Christmas from all of us at Caretekk.")],
      };
    case "new-year":
      return {
        title: `Season’s greetings from Caretekk: a happy and prosperous New Year ${greeting.year}. We love you and appreciate your patronage.`,
        slides: [
          { label: "Happy New Year", ms: 4800, card: () => <NewYearCard year={greeting.year} /> },
          thanks("Wishing you a happy and prosperous New Year, from all of us at Caretekk."),
        ],
      };
    case "valentine":
      return {
        title: "Happy Valentine’s Day from Caretekk. We love you and appreciate your patronage.",
        slides: [{ label: "Happy Valentine’s Day", ms: 4800, card: () => <ValentineCard /> }, thanks("Happy Valentine’s Day from all of us at Caretekk.")],
      };
    case "world-health-day":
      return {
        title: "Happy World Health Day from Caretekk. We love you and appreciate your patronage.",
        slides: [{ label: "World Health Day", ms: 4800, card: () => <WorldHealthCard /> }, thanks("Stay healthy and happy, from all of us at Caretekk.")],
      };
  }
}

function previewGreeting(): Greeting | null {
  const asked = new URLSearchParams(window.location.search).get("greeting");
  return GREETING_IDS.find((id) => id === asked) ? greetingFor(asked as GreetingId) : null;
}

export function SeasonGreeting() {
  const [greeting, setGreeting] = useState<Greeting | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [index, setIndex] = useState(0);
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const open = greeting !== null;
  const set = greeting ? slidesFor(greeting) : null;
  const count = set?.slides.length ?? 0;
  const emojis = greeting ? EMOJIS[greeting.id] : null;
  const rain = useMemo(() => (emojis ? rainOf(emojis) : []), [emojis]);
  const burst = useMemo(() => (emojis ? burstOf(emojis) : []), [emojis]);

  useEffect(() => {
    const preview = previewGreeting();
    const found = preview ?? currentGreeting();
    if (!found) return;
    if (!preview) {
      try {
        if (sessionStorage.getItem(found.seenKey)) return;
      } catch {
        // Private mode without storage: still greet once on this page load.
      }
    }
    // Marked as seen only once it actually opens, so a quick remount doesn't skip it.
    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(found.seenKey, "1");
      } catch {}
      setGreeting(found);
    }, 600);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Focus the greeting itself, so screen readers start on it and the countdown isn't paused by a focused button.
    dialogRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setGreeting(null);
        else setLeaving(true);
      }
      if (event.key === "ArrowRight") setIndex((value) => Math.min(value + 1, count - 1));
      if (event.key === "ArrowLeft") setIndex((value) => Math.max(value - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus({ preventScroll: true });
    };
  }, [open, count]);

  if (!set) return null;
  const { title, slides } = set;
  // With reduced motion there is no fade-out to wait for, so close straight away.
  const close = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? setGreeting(null) : setLeaving(true));
  const advance = () => (index < count - 1 ? setIndex(index + 1) : close());
  const stateOf = (slide: number) => (slide < index ? "done" : slide === index ? "active" : slide === index + 1 ? "next" : "later");

  return (
    <div
      className={cn(
        styles.overlay,
        styles.greeting,
        leaving && styles.leaving,
        "fixed inset-0 z-[140] flex items-center justify-center overflow-hidden bg-primary-900/55 p-5 backdrop-blur-[3px]",
      )}
      onAnimationEnd={(event) => {
        if (leaving && event.target === event.currentTarget) setGreeting(null);
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      {/* Emojis raining behind the cards */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {rain.map((piece, rainIndex) => (
          <span
            key={rainIndex}
            className={styles.rain}
            style={
              {
                "--x": piece.x,
                "--size": piece.size,
                "--fall": piece.fall,
                "--delay": piece.delay,
                "--drift": piece.drift,
                "--spin": piece.spin,
                "--still-y": piece.stillY,
              } as React.CSSProperties
            }
          >
            <span>{piece.emoji}</span>
          </span>
        ))}
      </div>

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex w-[min(380px,100%)] flex-col gap-3 outline-none"
      >
        <h2 id={titleId} className="sr-only">
          {title}
        </h2>

        {/* Story bars and close button */}
        <div className="flex items-center gap-3">
          <div className="flex flex-1 gap-1.5">
            {slides.map(({ label, ms }, slide) => (
              <button
                key={label}
                type="button"
                aria-label={`Show card ${slide + 1} of ${count}: ${label}`}
                aria-current={slide === index ? "true" : undefined}
                onClick={() => setIndex(slide)}
                className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/30 outline-none focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
              >
                {slide < index ? <span className="absolute inset-0 bg-white" /> : null}
                {slide === index ? (
                  <span
                    key={`fill-${index}`}
                    className={cn(styles.fill, "absolute inset-0 origin-left bg-white")}
                    style={{ "--slide-ms": `${ms}ms` } as React.CSSProperties}
                    onAnimationEnd={advance}
                  />
                ) : null}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close greeting"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white outline-none transition hover:bg-white/25 focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
          >
            <svg width="14" height="14" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <path d="M7.885 20.116L14 14M14 14l6.118-6.116M14 14L7.885 7.884M14 14l6.118 6.116" strokeWidth="3" strokeLinecap="round" stroke="currentColor" />
            </svg>
          </button>
        </div>

        {/* The card stack. Tap the left third of a card to go back, the rest to go forward. */}
        <div className={cn(styles.stage, "relative h-[min(560px,calc(100dvh-120px))] min-h-[440px]")}>
          {slides.map(({ label, card }, slide) => (
            <div key={label} data-state={stateOf(slide)} aria-hidden={slide !== index} className={cn(styles.slide, "absolute inset-0")}>
              {card({ onClose: close, active: slide === index })}
              {slide === index && slide < count - 1 ? (
                <>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    onClick={() => setIndex(Math.max(index - 1, 0))}
                    className="absolute inset-y-0 left-0 w-1/3 cursor-w-resize"
                  />
                  <button type="button" tabIndex={-1} aria-hidden="true" onClick={advance} className="absolute inset-y-0 right-0 w-2/3 cursor-e-resize" />
                </>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      {/* The emoji burst flies over everything for its first second and a half, then is gone. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
        {burst.map((piece, burstIndex) => (
          <span
            key={burstIndex}
            className={styles.burst}
            style={{ "--dx": piece.dx, "--dy": piece.dy, "--size": piece.size, "--delay": piece.delay, "--turn": piece.turn } as React.CSSProperties}
          >
            {piece.emoji}
          </span>
        ))}
      </div>
    </div>
  );
}
