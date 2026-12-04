import { useSyncExternalStore } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const matches = () => window.matchMedia(REDUCED_MOTION).matches;

// `onServer` is the answer used until the page has loaded in the browser.
export function usePrefersReducedMotion(onServer = false) {
  return useSyncExternalStore(subscribe, matches, () => onServer);
}
