"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellOff, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { notificationsApi } from "./api";
import { currentPushDeviceStatus, enableDevicePush, pushSupported } from "./device";
import { dismissNotificationPrompt, notificationPromptSnoozed, subscribeNotificationPrompt } from "./prompt-policy";
import { useNotificationConfig } from "./use-config";

export function DashboardNotificationPrompt({ userId, role }: { userId: number; role: "patient" | "doctor" }) {
  const config = useNotificationConfig();
  const client = useQueryClient();
  const key = ["notification-settings", userId];
  const supported = pushSupported();
  const enabled = config.data?.enabled === true;
  const preferences = useQuery({ queryKey: [...key, "preferences"], queryFn: notificationsApi.preferences, enabled });
  const devices = useQuery({ queryKey: [...key, "devices"], queryFn: notificationsApi.devices, enabled: enabled && supported });
  const device = useQuery({ queryKey: [...key, "device-status"], queryFn: () => currentPushDeviceStatus(userId), enabled: enabled && supported });
  const snoozed = useSyncExternalStore(subscribeNotificationPrompt, () => notificationPromptSnoozed(userId), () => false);
  const [dismissedThisView, setDismissedThisView] = useState(false);
  const permission = supported ? Notification.permission : "default";
  const enable = useMutation({
    mutationFn: (permission: Promise<NotificationPermission>) => enableDevicePush(userId, config.data!.publicKey!, permission),
    onSuccess: () => setDismissedThisView(false),
    onError: () => { if (Notification.permission === "denied") { dismissNotificationPrompt(userId); setDismissedThisView(true); } },
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
  if (!enabled || !preferences.data || (supported && (device.isPending || devices.isPending))) return null;
  const currentDevice = device.data;
  const registered = Boolean(currentDevice?.owned && currentDevice.subscribed && devices.data?.results.some((entry) => entry.endpoint_host === currentDevice.host && entry.endpoint_suffix === currentDevice.suffix));
  const active = permission === "granted" && registered && preferences.data.push_enabled;
  const paused = device.data?.owned && device.data.subscribed && !preferences.data.push_enabled;
  if (active || paused || snoozed || dismissedThisView) {
    const Icon = active ? CheckCircle2 : BellOff;
    return <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm" data-notification-status aria-live="polite">
      <span className="inline-flex items-center gap-2 text-slate-600"><Icon className={`h-4 w-4 ${active ? "text-emerald-600" : "text-slate-400"}`} aria-hidden="true" />{active ? "Notifications on for this device" : paused ? "Notifications paused" : "Notifications off"}</span>
      <Link href="/profile#notification-settings" className="font-semibold text-[#2563EB] underline underline-offset-4">Notification settings</Link>
    </div>;
  }
  const blocked = permission === "denied";
  const unavailable = device.isError || devices.isError;
  return <section className="rounded-[8px] border border-[#BFDBFE] bg-[#EFF6FF] p-4 sm:p-5" aria-labelledby="notification-prompt-title" data-notification-prompt>
    <div className="flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-white text-[#2563EB]"><Bell className="h-5 w-5" aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <h2 id="notification-prompt-title" className="font-heading text-lg font-semibold text-[#1F2937]">Stay on top of your consultations</h2>
        <p className="mt-1 text-sm leading-6 text-slate-700">{role === "doctor" ? "Get appointment reminders, schedule changes, and an alert when your patient is ready." : "Get appointment reminders, schedule changes, and an alert when your consultation starts."}</p>
        <p className="mt-1 text-xs leading-5 text-slate-600">No medical details on your lock screen. You can turn these off any time.</p>
        {blocked && <p className="mt-3 text-sm text-slate-700">Notifications are blocked in this browser. Allow Caretekk in your browser&apos;s site settings, then return here.</p>}
        {!supported && <p className="mt-3 text-sm text-slate-700">This browser cannot enable push notifications here. On iPhone or iPad, add Caretekk to your Home Screen in Safari first. Email reminders are still available.</p>}
        {unavailable && <p role="status" className="mt-3 text-sm text-slate-700">Your device settings could not be checked. Please try again.</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {supported && !blocked && !unavailable ? <Button type="button" disabled={enable.isPending || !config.data?.publicKey} onClick={() => {
            // A user gesture is required: never request browser permission on render.
            const permission = Notification.requestPermission();
            enable.mutate(permission);
          }}>{enable.isPending ? "Enabling notifications..." : "Enable notifications"}</Button> : <Link href="/profile#notification-settings" className="inline-flex min-h-11 items-center rounded-[8px] border border-blue-200 bg-white px-4 text-sm font-semibold text-[#2563EB]">View notification settings</Link>}
          <Button type="button" variant="ghost" disabled={enable.isPending} onClick={() => { if (!dismissNotificationPrompt(userId)) setDismissedThisView(true); }}>Not now</Button>
        </div>
        {enable.isError && !blocked && <p role="alert" className="mt-3 text-sm text-rose-700">{enable.error.message}</p>}
      </div>
    </div>
  </section>;
}
