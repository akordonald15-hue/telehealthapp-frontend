"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import styles from "./scroll-to-top.module.css";

const RADIUS = 27;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ScrollToTop() {
  const [shown, setShown] = useState(false);
  const [progress, setProgress] = useState(0);
  const [launches, setLaunches] = useState(0);
  const [launching, setLaunching] = useState(false);
  const firstScreen = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = firstScreen.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setShown(!entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // How far down the page the reader is, from 0 to 1. Read at most once per frame.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  const toTop = () => {
    // A new key restarts the arrow and ripple animations on every click.
    setLaunches((count) => count + 1);
    setLaunching(true);
    // globals.css makes this scroll smooth, and instant for people who ask for less motion.
    window.scrollTo({ top: 0 });
    // Keyboard focus goes back to the top too, instead of staying on a button that is about to hide.
    document.getElementById("home")?.focus({ preventScroll: true });
  };

  const percent = Math.round(progress * 100);

  return (
    <>
      {/* As tall as the first screen. The button shows once this has scrolled out of view. */}
      <div ref={firstScreen} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-screen w-px" />
      <div
        className={cn(
          // Fades out slowly enough for the click animation to finish on the way up.
          "group fixed bottom-3 right-4 z-40 transition-[opacity,visibility] duration-700 motion-reduce:transition-none sm:bottom-8 sm:right-8",
          shown ? styles.shown : "pointer-events-none invisible opacity-0",
        )}
      >
        {/* Desktop only: a label that says where you are on the page. Touch screens have no hover, so they never see it. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 translate-x-2 whitespace-nowrap rounded-full bg-black-500 px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-400 transition-[opacity,translate] duration-200 group-hover:translate-x-0 group-hover:opacity-100 motion-reduce:transition-none"
        >
          Back to top <span className="text-primary-200 tabular-nums">· {percent}%</span>
        </span>

        <button
          type="button"
          aria-label="Back to top"
          onClick={toTop}
          className={cn(
            styles.button,
            "relative flex size-14 items-center justify-center rounded-full bg-white shadow-400 outline-none transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:shadow-[0_0_0_3px_#AEB6FB] motion-reduce:transition-none sm:size-[60px]",
          )}
        >
          {launches > 0 && (
            <span key={`ripple-${launches}`} aria-hidden="true" className={cn(styles.ripple, "absolute inset-0 rounded-full border-2 border-primary-400")} />
          )}

          {/* The ring fills as the reader moves down the page. */}
          <svg aria-hidden="true" viewBox="0 0 60 60" className="absolute inset-0 size-full -rotate-90">
            <defs>
              <linearGradient id="ct-scroll-ring" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#88A0CB" />
                <stop offset="100%" stopColor="#3961A9" />
              </linearGradient>
            </defs>
            <circle cx="30" cy="30" r={RADIUS} fill="none" stroke="#D7DFEE" strokeWidth="3" />
            <circle
              cx="30"
              cy="30"
              r={RADIUS}
              fill="none"
              stroke="url(#ct-scroll-ring)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
              className="transition-[stroke-dashoffset] duration-150 ease-out motion-reduce:transition-none"
            />
          </svg>

          <span className="relative flex size-10 items-center justify-center overflow-hidden rounded-full bg-primary-500 text-white transition-colors duration-200 group-hover:bg-primary-600 sm:size-11">
            <ArrowUp
              key={`arrow-${launches}`}
              aria-hidden="true"
              className={cn(styles.arrow, launching && styles.launch, "size-5")}
              onAnimationEnd={(event) => event.animationName.includes("launch") && setLaunching(false)}
              strokeWidth={2.5}
            />
          </span>
        </button>
      </div>
    </>
  );
}
