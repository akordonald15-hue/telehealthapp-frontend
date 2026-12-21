"use client";

import { useEffect } from "react";
import { useCurrentUser } from "@/lib/auth/use-auth";
import { isolatePushAccount, withPushSessionLock } from "./device";

export function NotificationSessionBoundary() {
  const userId = useCurrentUser().data?.id;
  useEffect(() => {
    if (!userId) return;
    // Never silently transfer an existing browser subscription between accounts.
    void withPushSessionLock(() => isolatePushAccount(userId)).catch(() => { /* Explicit device setup will report cleanup errors. */ });
    const onStorage = (event: StorageEvent) => {
      if (event.key === "caretekk:push-owner" && event.newValue !== String(userId)) {
        void withPushSessionLock(() => isolatePushAccount(userId)).catch(() => {});
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [userId]);
  return null;
}
