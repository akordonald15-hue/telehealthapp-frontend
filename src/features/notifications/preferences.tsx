"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { notificationsApi, type NotificationPreferences } from "./api";
import { currentSubscription, disableDevicePush, enableDevicePush, pushSupported, withNotificationAccount } from "./device";

export function NotificationPreferencesPanel({ userId }: { userId: number }) {
  const client = useQueryClient();
  const [preferenceDraft, setPreferenceDraft] = useState<Partial<NotificationPreferences>>({});
  const config = useQuery({ queryKey: ["notification-config"], queryFn: async () => {
    const response = await fetch("/api/notification-config", { cache: "no-store" });
    if (!response.ok) throw new Error("Notification settings could not be loaded.");
    return response.json() as Promise<{ enabled: boolean; publicKey: string | null }>;
  } });
  const key = ["notification-settings", userId];
  const preferences = useQuery({ queryKey: [...key, "preferences"], queryFn: notificationsApi.preferences, enabled: config.data?.enabled === true });
  const devices = useQuery({ queryKey: [...key, "devices"], queryFn: notificationsApi.devices, enabled: config.data?.enabled === true });
  const device = useQuery({ queryKey: [...key, "local"], queryFn: async () => Boolean(await currentSubscription()), enabled: config.data?.enabled === true });
  const action = useMutation({ mutationFn: (work: () => Promise<unknown>) => work(), onSettled: async () => {
    await client.invalidateQueries({ queryKey: key });
    setPreferenceDraft({});
  } });
  function updatePreference(update: Partial<NotificationPreferences>) {
    setPreferenceDraft(update);
    // Refresh restores the authoritative value if the save is rejected.
    action.mutate(() => withNotificationAccount(userId, () => notificationsApi.updatePreferences(update)));
  }
  if (!config.data?.enabled) return null;
  const supported = pushSupported();
  const labels: [keyof NotificationPreferences, string][] = [
    ["email_reminders_enabled", "Email appointment reminders"],
    ["appointment_reminders_enabled", "Push appointment reminders"],
    ["consultation_updates_enabled", "Push consultation updates"],
  ];
  return <section id="notification-settings" className="ct-panel rounded-[8px] p-5 sm:p-6" aria-labelledby="notification-heading">
    <h2 id="notification-heading" className="ct-card-title">Appointment notifications</h2>
    <p className="mt-2 text-sm text-slate-600">Choose reminders and consultation updates. This is separate from marketing consent. Lock-screen alerts contain no medical details.</p>
    {!supported && <p className="mt-3 text-sm">Push notifications are unavailable in this browser. On iPhone or iPad, add Caretekk to your Home Screen in Safari first. Email preferences are still available.</p>}
    {(preferences.isError || devices.isError) && <p role="alert" className="mt-3 text-sm">Could not load notification settings. Please try again.</p>}
    {preferences.data && <div className="mt-4 grid gap-3">
      {labels.map(([name, label]) => <label key={name} className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={preferenceDraft[name] ?? preferences.data[name]} disabled={action.isPending} onChange={(event) => {
          const checked = event.target.checked;
          updatePreference({ [name]: checked });
        }} />{label}
      </label>)}
      <p className="text-sm">Push consent: {preferences.data.push_enabled ? "On" : "Off"}</p>
      <Button variant="secondary" disabled={action.isPending || !preferences.data.push_enabled} onClick={() => updatePreference({ push_enabled: false })}>Pause push on all devices</Button>
    </div>}
    <div className="mt-4 flex flex-wrap gap-3">
      <Button disabled={!supported || action.isPending || !preferences.data || !config.data.publicKey} onClick={() => {
        // Call directly in the click handler to retain the browser's user gesture.
        const permission = Notification.requestPermission();
        action.mutate(() => enableDevicePush(userId, config.data!.publicKey!, permission));
      }}>{device.data ? "Enable or reconnect this device" : "Enable on this device"}</Button>
      <Button variant="secondary" disabled={action.isPending || !device.data} onClick={() => action.mutate(() => withNotificationAccount(userId, disableDevicePush))}>Turn off this device</Button>
    </div>
    <p className="mt-3 text-xs text-slate-500">A signed-in internet connection is needed to verify an alert. Alerts already accepted by your device cannot be recalled.</p>
    {action.isError && <p role="alert" className="mt-3 text-sm">{action.error.message}</p>}
    {action.isSuccess && <p role="status" className="mt-3 text-sm">Notification settings updated.</p>}
    {Boolean(devices.data?.results.length) && <ul className="mt-4 space-y-2 text-sm" aria-label="Notification devices">
      {devices.data?.results.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2">
        <span>{item.device_label || "Web browser"}</span>
        <Button variant="ghost" size="sm" disabled={action.isPending} onClick={() => action.mutate(() => withNotificationAccount(userId, () => notificationsApi.deleteDevice(item.id)))}>Remove device</Button>
      </li>)}
    </ul>}
  </section>;
}
