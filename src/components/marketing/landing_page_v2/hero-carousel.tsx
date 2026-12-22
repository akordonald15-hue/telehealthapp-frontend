"use client";

import { ChevronLeft, ChevronRight, Maximize2, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import { heroSlides, heroVideoCount, type HeroVideo } from "./content";
import { HeroVideoDialog } from "./hero-video-dialog";
import { usePrefersReducedMotion } from "./motion";
import { CONTAINER, ImageSlot } from "./ui";

const COUNT = heroSlides.length;
const HALF = Math.floor(COUNT / 2);

const wrap = (value: number, size: number) => ((value % size) + size) % size;

const offsetFrom = (slide: number, index: number) => wrap(slide - index + HALF, COUNT) - HALF;

const subscribeToPageLoad = (onChange: () => void) => {
  window.addEventListener("load", onChange);
  return () => window.removeEventListener("load", onChange);
};
const isPageLoaded = () => document.readyState === "complete";
const isPageLoadedOnServer = () => false;

// People who ask for less motion or less data get the play button instead of autoplay.
function autoplayAllowed(reduceMotion: boolean) {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !reduceMotion && !connection?.saveData;
}

function ControlButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-8 items-center justify-center rounded-full bg-black/50 text-white outline-none backdrop-blur-sm transition-colors hover:bg-black/70 focus-visible:shadow-[0_0_0_3px_#AEB6FB] sm:size-10"
    >
      {children}
    </button>
  );
}

const ICON = "size-4 sm:size-5";

// Each button sits in the gap beside the centred video on every screen; its `left` is set where it is used.
const ARROW =
  "absolute top-1/2 z-10 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black-500 shadow-300 outline-none transition-[scale] duration-200 hover:scale-105 active:scale-95 focus-visible:shadow-[0_0_0_3px_#AEB6FB] motion-reduce:transition-none sm:size-11 lg:size-12";
const ARROW_ICON = "size-5 lg:size-6";

export function HeroCarousel() {
  const [{ index, previous }, setPosition] = useState({ index: 0, previous: 0 });
  // null follows autoplay; "play" or "pause" is the visitor's own choice for the current slide.
  const [choice, setChoice] = useState<"play" | "pause" | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [inView, setInView] = useState(false);
  const [expanded, setExpanded] = useState<{ video: HeroVideo; startAt: number } | null>(null);
  const reduceMotion = usePrefersReducedMotion(true);
  const pageLoaded = useSyncExternalStore(subscribeToPageLoad, isPageLoaded, isPageLoadedOnServer);
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const go = (step: 1 | -1) => {
    setPosition((current) => ({ index: current.index + step, previous: current.index }));
    setChoice(null);
    setIsPlaying(false);
  };

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.4 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // `index` is listed so this runs again for the new slide's video element.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let stale = false;
    video.muted = muted;
    const autoplay = choice === null && pageLoaded && autoplayAllowed(reduceMotion);
    const wantsPlay = inView && !expanded && (choice === "play" || autoplay);
    if (!wantsPlay) {
      video.pause();
      return;
    }

    video.play().catch(() => {
      if (stale) return;
      // Browsers can refuse sound without a recent tap: fall back to muted playback, then to the play button.
      if (!video.muted) {
        video.muted = true;
        setMuted(true);
        video.play().catch(() => !stale && setChoice("pause"));
      } else {
        setChoice("pause");
      }
    });

    return () => {
      stale = true;
    };
  }, [index, inView, expanded, choice, muted, reduceMotion, pageLoaded]);

  const toggleSound = () => {
    // Set directly as well, so the change happens inside the tap, which iOS requires for sound.
    if (videoRef.current) videoRef.current.muted = !muted;
    setMuted(!muted);
  };

  const closeExpanded = (time: number) => {
    if (videoRef.current) videoRef.current.currentTime = time;
    setExpanded(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") go(1);
    if (event.key === "ArrowLeft") go(-1);
  };

  return (
    <div onKeyDown={onKeyDown} className={cn(CONTAINER, "relative mt-10 [--gap:12px] [--h:calc(var(--w)*5/4)] [--w:72vw] sm:mt-14 sm:[--gap:24px] sm:[--h:calc(var(--w)*3/4)] sm:[--w:min(560px,70vw)] lg:mt-[104px] lg:[--h:calc(var(--w)*414/811)] lg:[--w:min(811px,62vw)]")}>
      <div
        ref={rootRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Caretekk videos"
        tabIndex={0}
        className="relative h-[var(--h)] overflow-hidden select-none [mask-image:linear-gradient(to_right,transparent,#000_32px,#000_calc(100%_-_32px),transparent)] focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-primary-500"
      >
        {/* Screen readers hear the position here and use the arrow buttons. */}
        <p aria-live="polite" aria-atomic="true" className="sr-only">
          {`Video ${wrap(index, heroVideoCount) + 1} of ${heroVideoCount}: ${heroSlides[wrap(index, COUNT)].title}`}
        </p>

        {heroSlides.map((slide, slideIndex) => {
          const offset = offsetFrom(slideIndex, index);
          const wrapped = Math.abs(offset - offsetFrom(slideIndex, previous)) > 1;
          const active = offset === 0;

          return (
            <div
              key={slideIndex}
              aria-hidden={active ? undefined : true}
              inert={!active}
              className={cn(
                "absolute left-1/2 top-0 h-full w-[var(--w)] overflow-hidden rounded-2xl",
                !wrapped &&
                  "transition-transform duration-500 ease-out motion-reduce:transition-none",
              )}
              style={{
                transform: `translateX(calc(-50% + ${offset} * (var(--w) + var(--gap))))`,
              }}
            >
              <ImageSlot
                src={slide.slide}
                tone="dark"
                sizes="(min-width: 1308px) 811px, (min-width: 1024px) 62vw, 72vw"
                priority={Math.abs(offsetFrom(slideIndex, 0)) <= 1}
                className="pointer-events-none absolute inset-0"
              />

              {/* Only the centred slide has a video; it sits exactly over the sharp frame in the middle of the poster. */}
              {active ? (
                <video
                  ref={videoRef}
                  poster={slide.poster}
                  aria-label={slide.title}
                  muted
                  loop
                  playsInline
                  preload="none"
                  onPlaying={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  className="pointer-events-none absolute inset-y-0 left-1/2 aspect-[9/16] h-full -translate-x-1/2 object-cover"
                >
                  <source src={slide.smallSrc} media="(max-width: 639px)" type="video/mp4" />
                  <source src={slide.src} type="video/mp4" />
                </video>
              ) : null}

              <div
                aria-hidden="true"
                className={cn(
                  "absolute inset-0 bg-black/60 transition-opacity duration-500 motion-reduce:transition-none",
                  active && isPlaying && "opacity-0",
                )}
              />

              <button
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                onClick={() => setChoice("play")}
                className={cn(
                  "absolute left-1/2 top-1/2 flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black-500 outline-none transition-[opacity,scale] duration-300 hover:scale-105 motion-reduce:transition-none sm:size-[72px]",
                  active && !isPlaying ? "opacity-100" : "pointer-events-none opacity-0",
                )}
              >
                <Play className="size-7 fill-current sm:size-[35px]" strokeWidth={1.5} />
              </button>

              {active ? (
                // Stacked on phones so the buttons sit beside the narrow video instead of over it.
                <div className="absolute bottom-2 right-2 flex flex-col gap-1.5 sm:bottom-4 sm:right-4 sm:flex-row sm:gap-2">
                  <ControlButton
                    label={isPlaying ? "Pause video" : `Play video: ${slide.title}`}
                    onClick={() => setChoice(isPlaying ? "pause" : "play")}
                  >
                    {isPlaying ? (
                      <Pause aria-hidden="true" className={cn(ICON, "fill-current")} strokeWidth={1.5} />
                    ) : (
                      <Play aria-hidden="true" className={cn(ICON, "fill-current")} strokeWidth={1.5} />
                    )}
                  </ControlButton>
                  <ControlButton label={muted ? "Turn sound on" : "Turn sound off"} onClick={toggleSound}>
                    {muted ? (
                      <VolumeX aria-hidden="true" className={ICON} strokeWidth={1.75} />
                    ) : (
                      <Volume2 aria-hidden="true" className={ICON} strokeWidth={1.75} />
                    )}
                  </ControlButton>
                  <ControlButton
                    label={`Watch in a bigger player: ${slide.title}`}
                    onClick={() => setExpanded({ video: slide, startAt: videoRef.current?.currentTime ?? 0 })}
                  >
                    <Maximize2 aria-hidden="true" className={ICON} strokeWidth={1.75} />
                  </ControlButton>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Covers only the slide row, so the arrows centre on the video rather than on the row plus the dots. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[var(--h)] *:pointer-events-auto">
        <button
          type="button"
          aria-label="Previous video"
          onClick={() => go(-1)}
          className={cn(ARROW, "left-[calc(50%_-_(var(--w)_+_var(--gap))_/_2)]")}
        >
          <ChevronLeft aria-hidden="true" className={ARROW_ICON} />
        </button>
        <button
          type="button"
          aria-label="Next video"
          onClick={() => go(1)}
          className={cn(ARROW, "left-[calc(50%_+_(var(--w)_+_var(--gap))_/_2)]")}
        >
          <ChevronRight aria-hidden="true" className={ARROW_ICON} />
        </button>
      </div>

      <div className="mt-5 flex justify-center gap-2" aria-hidden="true">
        {Array.from({ length: heroVideoCount }, (_, dot) => (
          <span
            key={dot}
            className={cn(
              "h-2 rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none",
              wrap(index, heroVideoCount) === dot ? "w-6 bg-primary-500" : "w-2 bg-primary-500/25",
            )}
          />
        ))}
      </div>

      <HeroVideoDialog video={expanded?.video ?? null} startAt={expanded?.startAt ?? 0} onClose={closeExpanded} />
    </div>
  );
}
