import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/utils";
import styles from "./marquee.module.css";

type MarqueeProps = {
  children: ReactNode;
  durationSeconds: number;
  reverse?: boolean;
  offset?: number;
  trackClassName?: string;
};

// Three copies keep the row filled on very wide screens; only the first is exposed to assistive tech.
export function Marquee({ children, durationSeconds, reverse = false, offset = 0, trackClassName }: MarqueeProps) {
  return (
    <div className={cn(styles.root, "overflow-x-clip")}>
      <div className="flex w-max" style={{ marginLeft: -offset }}>
        {[0, 1, 2].map((copy) => (
          <ul
            key={copy}
            aria-hidden={copy > 0 ? true : undefined}
            className={cn(styles.track, reverse && styles.reverse, "flex shrink-0", trackClassName)}
            style={{ "--marquee-duration": `${durationSeconds}s` } as CSSProperties}
          >
            {children}
          </ul>
        ))}
      </div>
    </div>
  );
}
