"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

const ARROW =
  "flex size-11 items-center justify-center rounded-full bg-white text-black-500 shadow-300 outline-none transition-[scale,opacity] duration-200 hover:scale-105 active:scale-95 focus-visible:shadow-[0_0_0_3px_#AEB6FB] disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none";

type CardSliderProps = {
  // Each child is an <li> card.
  children: ReactNode[];
  label: string;
  className?: string;
  trackClassName?: string;
};

// A row that moves one card per arrow tap. It does not scroll or swipe, so the page never pans sideways on phones.
export function CardSlider({ children, label, className, trackClassName }: CardSliderProps) {
  const count = children.length;
  const [index, setIndex] = useState(0);
  const [atEnd, setAtEnd] = useState(false);
  const trackRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const viewport = track?.parentElement;
    if (!track || !viewport) return;

    const place = () => {
      const card = track.children[index] as HTMLElement | undefined;
      const maxOffset = Math.max(0, track.scrollWidth - viewport.clientWidth);
      const offset = Math.min(card?.offsetLeft ?? 0, maxOffset);
      track.style.transform = `translateX(${-offset}px)`;
      setAtEnd(offset >= maxOffset);
    };

    place();
    const observer = new ResizeObserver(place);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [index]);

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label} className={className}>
      <p aria-live="polite" aria-atomic="true" className="sr-only">{`${index + 1} of ${count}`}</p>
      {/* The padding keeps card shadows from being cut off at the clipped edge. */}
      <div className="-my-6 overflow-hidden py-6">
        <ul
          ref={trackRef}
          className={cn("flex transition-transform duration-500 ease-out motion-reduce:transition-none", trackClassName)}
        >
          {children}
        </ul>
      </div>

      <div className="mt-6 flex items-center justify-center gap-4">
        <button type="button" aria-label="Previous" disabled={index === 0} onClick={() => setIndex(index - 1)} className={ARROW}>
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
        <p aria-hidden="true" className="min-w-12 text-center text-sm font-medium text-grey-500 tabular-nums">
          {index + 1} / {count}
        </p>
        <button
          type="button"
          aria-label="Next"
          disabled={atEnd || index === count - 1}
          onClick={() => setIndex(index + 1)}
          className={ARROW}
        >
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
      </div>
    </div>
  );
}
