import { notificationsApi } from "./api";
import { apiRequest } from "@/lib/api/client";
import { clearNotificationPromptSnooze, dismissNotificationPrompt } from "./prompt-policy";

const OWNER_KEY = "caretekk:push-owner";
let pending: Promise<unknown> = Promise.resolve();
export async function withPushSessionLock<T>(work: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return await navigator.locks.request("caretekk-push-session", work);
  }
  const next = pending.then(work, work);
  pending = next.catch(() => {});
  return next;
}
export function withNotificationAccount<T>(userId: number, work: () => Promise<T>): Promise<T> {
  return withPushSessionLock(async () => {
    const user = await apiRequest<{ id: number }>("/auth/me/", { cache: "no-store" });
    if (user.id !== userId) throw new Error("Your account has changed. Reload this page before changing notifications.");
    return work();
  });
}
export function pushSupported() {
  return typeof window !== "undefined" && window.isSecureContext && "serviceWorker" in navigator
    && "PushManager" in window && "Notification" in window && "locks" in navigator;
}
export async function currentSubscription() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration("/");
  return registration?.pushManager ? registration.pushManager.getSubscription() : null;
}
export async function currentPushDeviceStatus(userId: number) {
  const subscription = await currentSubscription();
  if (!subscription) return { subscribed: false, owned: false, host: "", suffix: "" };
  // Redacted metadata is for dashboard status only, never delivery authorization.
  return { subscribed: true, owned: localStorage.getItem(OWNER_KEY) === String(userId),
    host: new URL(subscription.endpoint).hostname, suffix: subscription.endpoint.slice(-8) };
}
export async function removeBrowserPush() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return undefined;
  const subscription = await currentSubscription();
  if (subscription && !(await subscription.unsubscribe())) {
    throw new Error("Could not turn off notifications on this device. Please try again.");
  }
  const registration = await navigator.serviceWorker?.getRegistration("/");
  const notifications = await registration?.getNotifications?.();
  notifications?.forEach((notice) => notice.close());
  localStorage.removeItem(OWNER_KEY);
  return subscription?.endpoint;
}
export async function prepareNotificationLogout() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return {};
  // Unsubscribe before clearing cookies; backend logout also revokes this endpoint.
  const endpoint = await removeBrowserPush();
  return endpoint ? { push_endpoint: endpoint } : {};
}
export async function isolatePushAccount(userId: number) {
  const owner = localStorage.getItem(OWNER_KEY);
  if (owner !== String(userId)) await removeBrowserPush();
}
export function applicationServerKey(value: string): ArrayBuffer {
  const bytes = Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));
  if (bytes.length !== 65 || bytes[0] !== 4) throw new Error("Notifications are not configured correctly.");
  return bytes.buffer;
}
export async function enableDevicePush(userId: number, publicKey: string, permission: Promise<NotificationPermission>) {
  if ((await permission) !== "granted") {
    dismissNotificationPrompt(userId);
    throw new Error("Notifications are blocked. You can change this in your browser settings.");
  }
  return withNotificationAccount(userId, async () => {
  await isolatePushAccount(userId);
  await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: applicationServerKey(publicKey) });
  try {
    await notificationsApi.register(subscription.toJSON());
    // Consent is changed only by this explicit user action, independently of marketing.
    await notificationsApi.updatePreferences({ push_enabled: true });
    localStorage.setItem(OWNER_KEY, String(userId));
    clearNotificationPromptSnooze(userId);
  } catch (error) {
    await subscription.unsubscribe();
    throw error;
  }
  });
}
export async function disableDevicePush() {
  const owner = Number(localStorage.getItem(OWNER_KEY));
  const subscription = await currentSubscription();
  // Local unsubscribe protects this browser even if server revocation is unavailable.
  await removeBrowserPush();
  if (Number.isInteger(owner) && owner > 0) dismissNotificationPrompt(owner);
  if (subscription) await notificationsApi.revoke(subscription.endpoint);
}
