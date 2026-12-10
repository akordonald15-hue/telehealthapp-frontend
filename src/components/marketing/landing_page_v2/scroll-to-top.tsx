"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export function ScrollToTop() {
  const [shown, setShown] = useState(false);
  const firstScreen = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = firstScreen.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setShown(!entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const toTop = () => {
    // globals.css makes this scroll smooth, and instant for people who ask for less motion.
    window.scrollTo({ top: 0 });
    // Keyboard focus goes back to the top too, instead of staying on a button that is about to hide.
    document.getElementById("home")?.focus({ preventScroll: true });
  };

  return (
    <>
      {/* As tall as the first screen. The button shows once this has scrolled out of view. */}
      <div ref={firstScreen} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-screen w-px" />
      <button
        type="button"
        aria-label="Back to top"
        onClick={toTop}
        className={cn(
          "fixed bottom-3 right-4 z-40 flex size-11 items-center justify-center rounded-full border-2 border-white bg-primary-500 text-white shadow-400 outline-none transition-[opacity,translate,visibility,background-color] duration-300 ease-out hover:bg-primary-600 active:bg-primary-700 focus-visible:shadow-[0_0_0_3px_#AEB6FB] motion-reduce:transition-none sm:bottom-8 sm:right-8 sm:size-12",
          shown ? "visible opacity-100" : "invisible translate-y-3 opacity-0",
        )}
      >
        <ArrowUp aria-hidden="true" className="size-5" strokeWidth={2.25} />
      </button>
    </>
  );
}
