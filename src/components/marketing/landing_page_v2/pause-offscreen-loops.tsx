"use client";

import { useEffect } from "react";

// A looping CSS animation keeps the browser working even when it is far off screen. Blocks marked `data-loop`
// get `data-idle` while they are away, and their stylesheets pause the loop on it.
export function PauseOffscreenLoops() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.target.toggleAttribute("data-idle", !entry.isIntersecting)),
      { rootMargin: "50% 0px" },
    );
    document.querySelectorAll("[data-loop]").forEach((block) => observer.observe(block));
    return () => observer.disconnect();
  }, []);

  return null;
}
