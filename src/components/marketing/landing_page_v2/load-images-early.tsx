"use client";

import { useEffect } from "react";

// Images below the first screen wait until the visitor scrolls near them. Once the page has finished loading
// they are fetched in the background instead, so they are already there on arrival. People saving data keep the wait.
export function LoadImagesEarly() {
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;

    const start = () =>
      document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((image) => {
        // Images hidden at this screen size stay lazy.
        if (image.getClientRects().length) image.loading = "eager";
      });

    if (document.readyState === "complete") {
      start();
      return;
    }
    window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);

  return null;
}
