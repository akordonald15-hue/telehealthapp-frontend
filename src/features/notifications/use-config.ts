"use client";
import { useQuery } from "@tanstack/react-query";

export function useNotificationConfig() {
  return useQuery({ queryKey: ["notification-config"], queryFn: async () => {
    const response = await fetch("/api/notification-config", { cache: "no-store" });
    if (!response.ok) throw new Error("Notification settings could not be loaded.");
    return response.json() as Promise<{ enabled: boolean; publicKey: string | null }>;
  } });
}
