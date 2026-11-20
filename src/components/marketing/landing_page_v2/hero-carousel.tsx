"use client";

import { Play } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { cn } from "@/lib/utils";
import { heroSlides } from "./content";
import { ImageSlot } from "./ui";

const COUNT = heroSlides.length;
const HALF = Math.floor(COUNT / 2);
const SWIPE_THRESHOLD = 60;

// Distance of a slide from the centre, wrapped so the row loops.
const offsetFrom = (slide: number, index: number) => ((((slide - index + HALF) % COUNT) + COUNT) % COUNT) - HALF;

export function HeroCarousel() {
  const [{ index, previous }, setPosition] = useState({ index: 0, previous: 0 });
  const drag = useRef<{ pointerId: number; startX: number } | null>(null);

  const go = (step: 1 | -1) => setPosition((current) => ({ index: current.index + step, previous: current.index }));

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    drag.current = { pointerId: event.pointerId, startX: event.clientX };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragging = "true";
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return;
    event.currentTarget.style.setProperty("--drag", `${event.clientX - drag.current.startX}px`);
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    if (drag.current?.pointerId !== event.pointerId) return;
    const distance = event.clientX - drag.current.startX;
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
    event.currentTarget.style.setProperty("--drag", "0px");
    if (!cancelled && Math.abs(distance) > SWIPE_THRESHOLD) go(distance < 0 ? 1 : -1);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") go(1);
    if (event.key === "ArrowLeft") go(-1);
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Caretekk care in pictures"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => endDrag(event, false)}
      onPointerCancel={(event) => endDrag(event, true)}
      className="group relative mt-14 h-[calc(var(--w)*414/811)] cursor-grab touch-pan-y overflow-hidden outline-none select-none [--gap:16px] [--w:min(811px,78vw)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500 data-[dragging=true]:cursor-grabbing sm:[--gap:24px] lg:mt-[104px]"
    >
      {heroSlides.map((slide, slideIndex) => {
        const offset = offsetFrom(slideIndex, index);
        const wrapped = Math.abs(offset - offsetFrom(slideIndex, previous)) > 1;
        const active = offset === 0;

        return (
          <div
            key={slideIndex}
            aria-hidden={active ? undefined : true}
            className={cn(
              "absolute left-1/2 top-0 h-full w-[var(--w)] overflow-hidden rounded-2xl",
              !wrapped &&
                "transition-transform duration-500 ease-out group-data-[dragging=true]:transition-none motion-reduce:transition-none",
            )}
            style={{
              transform: `translateX(calc(-50% + var(--drag, 0px) + ${offset} * (var(--w) + var(--gap))))`,
            }}
          >
            <ImageSlot
              src={slide.src}
              alt={slide.alt}
              tone="dark"
              sizes="(min-width: 1040px) 811px, 78vw"
              priority={Math.abs(offsetFrom(slideIndex, 0)) <= 1}
              className="pointer-events-none absolute inset-0"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-black/60" />
            <span
              aria-hidden="true"
              className={cn(
                "absolute left-1/2 top-1/2 flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black-500 transition-opacity duration-300 sm:size-[72px]",
                active ? "opacity-100" : "opacity-0",
              )}
            >
              <Play className="size-7 fill-current sm:size-[35px]" strokeWidth={1.5} />
            </span>
          </div>
        );
      })}
    </div>
  );
}
