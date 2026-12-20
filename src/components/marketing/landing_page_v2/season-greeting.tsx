"use client";

import { Great_Vibes } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { DancingSanta } from "./dancing-santa";
import styles from "./season-greeting.module.css";

// A Christmas and New Year greeting on the landing page: a carousel of three greeting cards
// (Merry Christmas, Happy New Year, Thank you) that plays over 10 seconds while party emojis pop out
// and rain down. It opens once per visit while the season lasts and stops appearing after it.
const SEASON_START = new Date(2026, 11, 1); // 1 December 2026
const SEASON_END = new Date(2027, 0, 8); // shown up to and including 7 January 2027
const SEEN_KEY = "caretekk:season-greeting-2026";

export function inGreetingSeason(now = new Date()) {
  return now >= SEASON_START && now < SEASON_END;
}

// Only this greeting uses the script font, so it loads only with the landing page.
const script = Great_Vibes({ subsets: ["latin"], weight: "400", display: "swap" });

// How long each card stays up; together they make the 10 seconds.
const SLIDE_MS = [3200, 3200, 3600];

const EMOJIS = ["🥳", "🎉", "🤩", "🎊", "🥰", "🎁", "🪄", "🎀"];

// Fixed positions so every visit looks the same and nothing differs between server and browser.
const RAIN = Array.from({ length: 24 }, (_, index) => ({
  emoji: EMOJIS[index % EMOJIS.length],
  x: `${(index * 37 + 7) % 100}vw`,
  size: `${20 + ((index * 13) % 18)}px`,
  fall: `${6 + ((index * 7) % 5)}s`,
  delay: `${-((index * 11) % 80) / 10}s`,
  drift: `${index % 3 === 0 ? -10 : 12 + ((index * 5) % 14)}vw`,
  spin: `${3 + (index % 4)}s`,
  stillY: `${(index * 29) % 92}vh`,
}));

const BURST = Array.from({ length: 28 }, (_, index) => {
  const angle = (index / 28) * Math.PI * 2 + (index % 2 ? 0.12 : -0.08);
  const distance = 150 + ((index * 41) % 170);
  return {
    emoji: EMOJIS[(index * 3) % EMOJIS.length],
    dx: `${Math.round(Math.cos(angle) * distance)}px`,
    dy: `${Math.round(Math.sin(angle) * distance * 0.9)}px`,
    size: `${22 + ((index * 7) % 16)}px`,
    delay: `${(index % 4) * 40}ms`,
    turn: `${(index % 2 ? 1 : -1) * (120 + ((index * 37) % 240))}deg`,
  };
});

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
      <span className={cn(script.className, "text-[34px] leading-none", light ? "text-white" : "text-primary-600")}>Caretekk</span>
    </span>
  );
}

/** Card 1: Merry Christmas, with a dancing Father Christmas in the snow. */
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
          <span className={cn(script.className, "block text-[clamp(40px,11vw,48px)] text-white")}>Merry</span>
          <span className={cn(script.className, styles.goldText, "-mt-2 block px-2 text-[clamp(54px,15vw,66px)] whitespace-nowrap")}>Christmas</span>
        </p>
        <p className="mt-3 max-w-[290px] text-sm leading-5 font-medium text-balance text-white/90">We wish you a Merry Christmas, from all of us at</p>
        <div className="mt-2">
          <CaretekkSignature light />
        </div>
      </div>
    </div>
  );
}

/** Card 2: Happy & Prosperous New Year, with fireworks and a slanted gold 2027. */
function NewYearCard() {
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
        <p className={cn(script.className, "mt-1 -rotate-6 text-[clamp(56px,16vw,72px)] leading-none text-white")}>Happy</p>
        <p className="font-manrope text-[clamp(28px,8vw,34px)] leading-tight font-extrabold tracking-tight">New Year</p>
        <p className={cn(styles.goldText, "my-2 -skew-x-12 font-manrope text-[clamp(72px,22vw,104px)] leading-none font-extrabold tracking-tighter")}>
          2027
        </p>
        <p className={cn(script.className, "-rotate-3 text-[34px] leading-tight text-[#FFD27A]")}>& a prosperous one!</p>
        <p className="mt-3 max-w-[280px] text-sm leading-5 text-white/85">May the new year bring you good health, joy and prosperity.</p>
      </div>
    </div>
  );
}

/** Card 3: thank you, with the buttons. */
function ThankYouCard({ onClose, active }: { onClose: () => void; active: boolean }) {
  return (
    <div className={cn(CARD, "bg-[linear-gradient(160deg,#FFFDF7_0%,#FFF4DE_100%)] text-black-500")}>
      {/* Slanted brand and gold bands across the top */}
      <span aria-hidden="true" className="absolute -top-6 -left-10 h-24 w-[140%] -rotate-6 bg-linear-to-r from-primary-500 to-primary-700" />
      <span aria-hidden="true" className="absolute top-[74px] -left-10 h-2.5 w-[140%] -rotate-6 bg-[#F5C04E]" />
      <span aria-hidden="true" className={cn(styles.ribbon, "absolute -bottom-3 -left-12 h-6 w-48 rotate-[30deg] opacity-80")} />

      <div className="relative flex h-full flex-col items-center px-6 pt-[104px] pb-6 text-center [@media(max-height:640px)]:pt-[92px] [@media(max-height:640px)]:pb-4">
        <span className={cn(styles.heartbeat, "text-4xl [@media(max-height:640px)]:text-3xl")} aria-hidden="true">
          🥰
        </span>
        <p className={cn(script.className, "mt-1 -rotate-3 text-[clamp(54px,15vw,64px)] leading-none text-primary-600")}>Thank you</p>
        <p className="mt-3 max-w-[290px] font-manrope text-base leading-6 font-semibold text-black-500">
          We love you and appreciate your patronage.
        </p>
        <p className="mt-2 max-w-[290px] text-sm leading-5 text-grey-500 [@media(max-height:640px)]:hidden">
          Merry Christmas and a happy, prosperous New Year from all of us at Caretekk.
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

const SLIDES = ["Merry Christmas", "Happy New Year", "Thank you"];

export function SeasonGreeting() {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [index, setIndex] = useState(0);
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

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
    // Focus the greeting itself, so screen readers start on it and the countdown isn't paused by a focused button.
    dialogRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setOpen(false);
        else setLeaving(true);
      }
      if (event.key === "ArrowRight") setIndex((value) => Math.min(value + 1, SLIDES.length - 1));
      if (event.key === "ArrowLeft") setIndex((value) => Math.max(value - 1, 0));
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
  const advance = () => (index < SLIDES.length - 1 ? setIndex(index + 1) : close());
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
        if (leaving && event.target === event.currentTarget) setOpen(false);
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      {/* Emojis raining behind the cards */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {RAIN.map((piece, rainIndex) => (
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
          Season’s greetings from Caretekk: Merry Christmas and a happy, prosperous New Year. We love you and appreciate your patronage.
        </h2>

        {/* Story bars and close button */}
        <div className="flex items-center gap-3">
          <div className="flex flex-1 gap-1.5">
            {SLIDES.map((label, slide) => (
              <button
                key={label}
                type="button"
                aria-label={`Show card ${slide + 1} of ${SLIDES.length}: ${label}`}
                aria-current={slide === index ? "true" : undefined}
                onClick={() => setIndex(slide)}
                className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/30 outline-none focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
              >
                {slide < index ? <span className="absolute inset-0 bg-white" /> : null}
                {slide === index ? (
                  <span
                    key={`fill-${index}`}
                    className={cn(styles.fill, "absolute inset-0 origin-left bg-white")}
                    style={{ "--slide-ms": `${SLIDE_MS[slide]}ms` } as React.CSSProperties}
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
          {[<ChristmasCard key="c" />, <NewYearCard key="n" />, <ThankYouCard key="t" onClose={close} active={index === 2} />].map((card, slide) => (
            <div key={slide} data-state={stateOf(slide)} aria-hidden={slide !== index} className={cn(styles.slide, "absolute inset-0")}>
              {card}
              {slide === index && slide < SLIDES.length - 1 ? (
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

      {/* The party-popper burst flies over everything for its first second and a half, then is gone. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
        {BURST.map((piece, burstIndex) => (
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
