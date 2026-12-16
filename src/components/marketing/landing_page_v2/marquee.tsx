"use client";

import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/utils";
import styles from "./marquee.module.css";
import { usePrefersReducedMotion } from "./motion";

type MarqueeProps = {
  children: ReactNode;
  label: string;
  durationSeconds: number;
  reverse?: boolean;
  offset?: number;
  // Every card in the row repeats an earlier one, so screen readers skip the row.
  repeated?: boolean;
  trackClassName?: string;
};

// Three copies keep the row filled on very wide screens; only the first is exposed to assistive tech.
// With reduced motion the row stands still and scrolls by hand, so it can take keyboard focus.
export function Marquee({ children, label, durationSeconds, reverse = false, offset = 0, repeated = false, trackClassName }: MarqueeProps) {
  const still = usePrefersReducedMotion();
  const scrollable = still && !repeated;

  return (
    <div
      role={scrollable ? "group" : undefined}
      aria-label={scrollable ? label : undefined}
      aria-hidden={repeated ? true : undefined}
      tabIndex={scrollable ? 0 : undefined}
      data-loop
      className={styles.root}
    >
      <div
        className={cn(styles.row, "flex w-max")}
        style={{ "--marquee-offset": `${offset}px`, "--marquee-duration": `${durationSeconds}s` } as CSSProperties}
      >
        {[0, 1, 2].map((copy) => (
          <ul
            key={copy}
            aria-hidden={copy > 0 ? true : undefined}
            className={cn(styles.track, reverse && styles.reverse, copy > 0 && styles.copy, "flex shrink-0", trackClassName)}
          >
            {children}
          </ul>
        ))}
      </div>
    </div>
  );
}
