"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";

import type { HeroVideo } from "./content";

type HeroVideoDialogProps = {
  video: HeroVideo | null;
  startAt: number;
  onClose: (time: number) => void;
};

// A native modal dialog: it traps focus, closes on Escape and returns focus to the button that opened it.
// It picks up from `startAt` and hands the time back on close, so the carousel can carry on from there.
export function HeroVideoDialog({ video, startAt, onClose }: HeroVideoDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const close = () => onClose(videoRef.current?.currentTime ?? startAt);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (video && !dialog.open) dialog.showModal();
    if (!video && dialog.open) dialog.close();
  }, [video]);

  useEffect(() => {
    if (!video) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, [video]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={video?.title}
      onClose={() => {
        if (video) close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="m-auto max-h-none max-w-none overflow-visible bg-transparent p-0 backdrop:bg-black/80 open:flex open:flex-col open:items-end open:gap-3"
    >
      {video ? (
        <>
          <button
            type="button"
            onClick={close}
            aria-label="Close video"
            className="flex size-11 items-center justify-center rounded-full bg-white text-black-500 outline-none transition-colors hover:bg-grey-100 focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
          >
            <X aria-hidden="true" className="size-6" strokeWidth={1.75} />
          </button>
          <video
            ref={videoRef}
            key={video.src}
            src={startAt > 0 ? `${video.src}#t=${startAt.toFixed(1)}` : video.src}
            poster={startAt > 0 ? undefined : video.poster}
            controls
            autoPlay
            playsInline
            className="block aspect-[9/16] rounded-2xl bg-black"
            style={{ height: "min(calc(100dvh - 7rem), calc((100vw - 2rem) * 16 / 9))" }}
          />
        </>
      ) : null}
    </dialog>
  );
}
