"use client";

import { Download, Smartphone } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";
import styles from "./install-prompt.module.css";

const SW_PATH = "/sw.js";

declare global {
  interface Navigator {
    standalone?: boolean;
  }
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

function subscribeToClientMount() {
  return () => undefined;
}

function getClientMountSnapshot() {
  return true;
}

function getServerMountSnapshot() {
  return false;
}

function isStandaloneMode() {
  if (typeof window === "undefined") {
    return false;
  }
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

export function PwaRegister() {
  const mounted = useSyncExternalStore(subscribeToClientMount, getClientMountSnapshot, getServerMountSnapshot);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showManualHint, setShowManualHint] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  const supportsStandalone = useMemo(() => {
    if (!mounted || typeof window === "undefined") {
      return false;
    }
    return isStandaloneMode();
  }, [mounted]);

  const showIosHint = useMemo(() => {
    if (!mounted || typeof window === "undefined" || supportsStandalone) {
      return false;
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isTouchMac = window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1;
    const isIosDevice = /iphone|ipad|ipod/.test(ua) || isTouchMac;
    return isIosDevice;
  }, [mounted, supportsStandalone]);

  const iosInstallCopy = useMemo(() => {
    if (typeof window === "undefined") {
      return "Open this page in Safari, then tap Share > Add to Home Screen.";
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios|instagram|fbav|fb_iab/.test(ua);
    return isSafari
      ? "Tap Share, then choose Add to Home Screen."
      : "Open this page in Safari, then tap Share > Add to Home Screen.";
  }, []);

  const isInstallCapableBrowser = useMemo(() => {
    if (!mounted || typeof window === "undefined" || supportsStandalone) {
      return false;
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isChromiumFamily =
      /chrome|chromium|crios|edg|opr|opera|samsungbrowser/.test(ua) && !/firefox|fxios/.test(ua);
    return isChromiumFamily && "serviceWorker" in navigator;
  }, [mounted, supportsStandalone]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    const registerWorker = async () => {
      try {
        const registration = await navigator.serviceWorker.register(SW_PATH, { scope: "/" });
        await registration.update();
      } catch (error) {
        console.warn("Caretekk service worker registration failed.", error);
      }
    };

    void registerWorker();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
      setShowManualHint(false);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  async function handleInstall() {
    if (!installPrompt) {
      setShowManualHint(true);
      return;
    }

    await installPrompt.prompt();
    const choice = await installPrompt.userChoice.catch(() => null);
    if (choice?.outcome === "accepted") {
      setInstallPrompt(null);
      setIsInstalled(true);
      return;
    }

    setInstallPrompt(null);
  }

  if (!mounted) {
    return null;
  }

  if (isInstalled || supportsStandalone) {
    return null;
  }

  if (dismissed || (!installPrompt && !showIosHint && !isInstallCapableBrowser)) {
    return null;
  }

  const dismiss = () => {
    setInstallPrompt(null);
    setShowManualHint(false);
    setDismissed(true);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex justify-center px-4">
      {/* A small app preview in the brand blue: the Caretekk mark, heartbeat and all, floats in a white tile over a faint heartbeat line. */}
      <div
        role="dialog"
        aria-label="Install Caretekk"
        className={cn(
          styles.card,
          "pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-[28px] bg-gradient-to-br from-primary-500 via-primary-600 to-primary-700 p-4 text-white shadow-[0_24px_48px_-16px_rgb(34_58_101/0.55)] sm:max-w-md sm:p-5",
        )}
      >
        <svg aria-hidden="true" viewBox="0 0 400 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-1/2 h-24 w-full -translate-y-1/2 text-white/10">
          <path d="M0 60h120l14-30 18 60 16-80 18 90 14-40h200" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-white/10" />

        <div className="relative flex items-center gap-3 min-[360px]:gap-4">
          <span className={cn(styles.icon, "flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white min-[360px]:size-14 shadow-[0_10px_20px_-8px_rgb(0_0_0/0.35)]")}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a tiny static icon; next/image adds nothing here. */}
            <img src="/img/footer/logo-mark.png" alt="" width={63} height={44} className="h-7 w-10 object-contain min-[360px]:h-8 min-[360px]:w-[46px]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-manrope text-base leading-6 font-bold min-[360px]:text-lg">Get the Caretekk app</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm leading-5 text-white/80">
              {showIosHint && <Smartphone aria-hidden="true" className="size-4 shrink-0" />}
              {showIosHint ? iosInstallCopy : showManualHint ? "Use your browser menu to install." : "One tap from your home screen."}
            </p>
          </div>
        </div>

        {showIosHint ? (
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="relative mt-4 flex min-h-11 w-full items-center justify-center rounded-full bg-white px-5 text-sm font-semibold text-primary-600 outline-none transition-transform active:scale-[0.98] focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
          >
            Got it
          </button>
        ) : (
          <div className="relative mt-4 flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleInstall}
              className={cn(
                styles.shine,
                "flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-white px-4 text-sm whitespace-nowrap font-bold text-primary-600 outline-none transition-transform active:scale-[0.98] focus-visible:shadow-[0_0_0_3px_#AEB6FB]",
              )}
            >
              <Download aria-hidden="true" className="size-4 max-[319px]:hidden" strokeWidth={2.5} />
              Install app
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="flex min-h-11 items-center justify-center rounded-full px-3 text-sm font-semibold whitespace-nowrap text-white/85 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
            >
              Not now
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
