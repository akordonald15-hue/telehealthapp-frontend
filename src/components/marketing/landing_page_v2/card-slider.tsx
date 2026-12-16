"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import styles from "./card-slider.module.css";
import { usePrefersReducedMotion } from "./motion";

type CardSliderProps = {
  // Each child is an <li> card.
  children: ReactNode[];
  label: string;
  className?: string;
  trackClassName?: string;
  // Milliseconds each card stays before the slider moves on by itself. Leave out to move only on arrows and swipes.
  autoplayMs?: number;
};

function Arrow({ direction, onClick }: { direction: "previous" | "next"; onClick: () => void }) {
  const next = direction === "next";
  return (
    <button
      type="button"
      aria-label={next ? "Next" : "Previous"}
      onClick={onClick}
      style={{ "--nudge": next ? "3px" : "-3px" } as CSSProperties}
      className={cn(
        styles.arrow,
        "flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-400 to-primary-700 text-white shadow-[0_10px_24px_-8px_rgb(57_97_169/0.7)] ring-4 ring-primary-50 outline-none transition-[scale] duration-200 active:scale-90 focus-visible:ring-[#AEB6FB] motion-reduce:transition-none",
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className={cn("size-5", !next && "-scale-x-100")}>
        <path className={styles.tail} d="M4 12h13" />
        <path className={styles.head} d="M13 6.5 18.5 12 13 17.5" />
      </svg>
    </button>
  );
}

// A row of cards that moves one card at a time: by arrow, by swipe, or by itself when autoplayMs is set.
// It never scrolls sideways, so the page doesn't pan on phones. Autoplay waits while the reader hovers, touches or
// focuses it, stops when it is off screen, and is off for people who ask for less motion.
export function CardSlider({ children, label, className, trackClassName, autoplayMs }: CardSliderProps) {
  const count = children.length;
  const [index, setIndex] = useState(0);
  const [stops, setStops] = useState(count);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [inView, setInView] = useState(false);
  const reduceMotion = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const touchX = useRef<number | null>(null);

  const playing = Boolean(autoplayMs) && !reduceMotion && !paused && !holding && inView;
  const go = (to: number) => setIndex(((to % stops) + stops) % stops);

  // Places the current card at the left edge, and counts how many positions there are before the row runs out.
  useEffect(() => {
    const track = trackRef.current;
    const viewport = track?.parentElement;
    if (!track || !viewport) return;

    const place = () => {
      const cards = Array.from(track.children) as HTMLElement[];
      const maxOffset = Math.max(0, track.scrollWidth - viewport.clientWidth);
      const lastStop = cards.findIndex((card) => card.offsetLeft >= maxOffset - 1);
      const total = lastStop === -1 ? cards.length : lastStop + 1;
      setStops(total);
      const current = Math.min(index, total - 1);
      track.style.transform = `translateX(${-Math.min(cards[current]?.offsetLeft ?? 0, maxOffset)}px)`;
    };

    place();
    const observer = new ResizeObserver(place);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [index]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !autoplayMs) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.4 });
    observer.observe(root);
    return () => observer.disconnect();
  }, [autoplayMs]);

  const active = Math.min(index, stops - 1);

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className={className}
      onPointerEnter={(event) => event.pointerType === "mouse" && setHolding(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && setHolding(false)}
      // Only keyboard focus holds it; a tapped arrow shouldn't stop the autoplay.
      onFocus={(event) => event.target.matches(":focus-visible") && setHolding(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setHolding(false)}
    >
      {/* Silent while it plays by itself, so screen readers aren't interrupted every few seconds. */}
      <p aria-live={playing ? "off" : "polite"} aria-atomic="true" className="sr-only">{`${active + 1} of ${stops}`}</p>

      {/* The padding keeps card shadows from being cut off at the clipped edge. */}
      <div
        className="-my-6 touch-pan-y overflow-hidden py-6"
        onTouchStart={(event) => {
          touchX.current = event.touches[0].clientX;
          setHolding(true);
        }}
        onTouchEnd={(event) => {
          const start = touchX.current;
          touchX.current = null;
          setHolding(false);
          if (start === null) return;
          const moved = event.changedTouches[0].clientX - start;
          if (Math.abs(moved) > 40) go(active + (moved < 0 ? 1 : -1));
        }}
      >
        <ul
          ref={trackRef}
          className={cn("flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none", trackClassName)}
        >
          {children}
        </ul>
      </div>

      <div className="mt-7 flex items-center justify-between gap-4">
        <Arrow direction="previous" onClick={() => go(active - 1)} />

        <div className="flex min-w-0 items-center gap-3">
          <div
            aria-hidden="true"
            className={cn("flex items-center gap-1.5", !playing && styles.paused)}
            style={{ "--slide-ms": `${autoplayMs ?? 0}ms` } as CSSProperties}
          >
            {Array.from({ length: stops }, (_, stop) => (
              <span
                key={stop}
                className={cn(
                  "relative h-1.5 overflow-hidden rounded-full bg-primary-100 transition-[width] duration-500 motion-reduce:transition-none",
                  stop === active ? "w-10" : "w-3",
                )}
              >
                {stop === active && (
                  <span
                    // A new key restarts the fill for each card.
                    key={`${active}-${stops}`}
                    className={cn("absolute inset-0 origin-left rounded-full bg-primary-500", autoplayMs && !reduceMotion && styles.fill)}
                    onAnimationEnd={() => go(active + 1)}
                  />
                )}
              </span>
            ))}
          </div>

          {autoplayMs && !reduceMotion && (
            <button
              type="button"
              aria-label={paused ? `Play ${label.toLowerCase()}` : `Pause ${label.toLowerCase()}`}
              onClick={() => setPaused(!paused)}
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600 outline-none transition-colors hover:bg-primary-100 focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
            >
              {paused ? (
                <Play aria-hidden="true" className="size-3.5 fill-current" />
              ) : (
                <Pause aria-hidden="true" className="size-3.5 fill-current" />
              )}
            </button>
          )}
        </div>

        <Arrow direction="next" onClick={() => go(active + 1)} />
      </div>
    </div>
  );
}
