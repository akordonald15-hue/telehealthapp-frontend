"use client";

import { Download, Smartphone } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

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

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex justify-center px-4">
      <div // Uses the landing page redesign's colours: brand blue, pill buttons, Manrope titles.
        className="pointer-events-auto w-full max-w-sm rounded-3xl border border-grey-200 bg-white p-4 shadow-400 sm:max-w-md sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-500">
            {showIosHint ? <Smartphone className="h-5 w-5" /> : <Download className="h-5 w-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-manrope text-base leading-6 font-bold text-black-500">Install Caretekk</p>
            <p className="mt-0.5 text-sm leading-5 text-grey-500">
              {showIosHint ? iosInstallCopy : showManualHint ? "Use your browser menu to install." : "Add Caretekk to your device."}
            </p>
          </div>
        </div>
        {showIosHint ? (
          <div className="mt-3 flex flex-col gap-2 sm:mt-4 sm:flex-row sm:gap-3">
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="flex min-h-11 w-full items-center justify-center rounded-full border border-primary-500 bg-white px-5 text-sm font-semibold text-primary-500 outline-none transition-colors hover:bg-primary-50 focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
            >
              Got it
            </button>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-2 sm:mt-4 sm:flex-row sm:gap-3">
            <button
              type="button"
              onClick={handleInstall}
              className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-primary-500 px-5 text-sm font-semibold text-white outline-none transition-colors hover:bg-primary-600 active:bg-primary-700 focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
            >
              Install app
            </button>
            <button
              type="button"
              onClick={() => {
                setInstallPrompt(null);
                setShowManualHint(false);
                setDismissed(true);
              }}
              className="flex min-h-11 items-center justify-center rounded-full border border-primary-500 bg-white px-5 text-sm font-semibold text-primary-500 outline-none transition-colors hover:bg-primary-50 focus-visible:shadow-[0_0_0_3px_#AEB6FB] sm:w-auto"
            >
              Not now
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
