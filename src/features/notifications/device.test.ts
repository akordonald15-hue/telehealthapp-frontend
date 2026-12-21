import { beforeEach, expect, it, vi } from "vitest";
import { notificationsApi } from "./api";
import { currentPushDeviceStatus, disableDevicePush, enableDevicePush, isolatePushAccount, prepareNotificationLogout, withNotificationAccount, withPushSessionLock } from "./device";
import { apiRequest } from "@/lib/api/client";
import { dismissNotificationPrompt, notificationPromptSnoozed } from "./prompt-policy";

vi.mock("./api", () => ({ notificationsApi: { register: vi.fn(), updatePreferences: vi.fn(), revoke: vi.fn() } }));
vi.mock("@/lib/api/client", () => ({ apiRequest: vi.fn() }));
const sub = { endpoint: "https://push.example/synthetic", unsubscribe: vi.fn(), toJSON: () => ({ endpoint: "https://push.example/synthetic", keys: { p256dh: "synthetic", auth: "synthetic" } }) };
const registration = { pushManager: { getSubscription: vi.fn(), subscribe: vi.fn() }, getNotifications: vi.fn() };
beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  sub.unsubscribe.mockResolvedValue(true);
  registration.pushManager.getSubscription.mockResolvedValue(sub);
  registration.getNotifications.mockResolvedValue([]);
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: {
    getRegistration: vi.fn().mockResolvedValue(registration), register: vi.fn().mockResolvedValue(registration), ready: Promise.resolve(registration),
  } });
});
it("unsubscribes only the current device before providing its endpoint to logout", async () => {
  const close = vi.fn(); registration.getNotifications.mockResolvedValue([{ close }]);
  expect(await prepareNotificationLogout()).toEqual({ push_endpoint: sub.endpoint });
  expect(sub.unsubscribe).toHaveBeenCalledOnce(); expect(close).toHaveBeenCalledOnce();
  expect(notificationsApi.updatePreferences).not.toHaveBeenCalled();
});
it("does not claim successful cleanup if the browser cannot unsubscribe", async () => {
  sub.unsubscribe.mockResolvedValue(false);
  await expect(prepareNotificationLogout()).rejects.toThrow("Could not turn off");
});
it("invalidates the old device when another account signs in", async () => {
  localStorage.setItem("caretekk:push-owner", "10");
  await isolatePushAccount(11);
  expect(sub.unsubscribe).toHaveBeenCalledOnce();
  expect(localStorage.getItem("caretekk:push-owner")).toBeNull();
  expect(notificationsApi.register).not.toHaveBeenCalled();
});
it("returns only redacted device metadata and keeps account ownership separate", async () => {
  localStorage.setItem("caretekk:push-owner", "10");
  expect(await currentPushDeviceStatus(10)).toEqual({ subscribed: true, owned: true, host: "push.example", suffix: "ynthetic" });
  expect((await currentPushDeviceStatus(11)).owned).toBe(false);
});
it("denied permission never registers a subscription or changes consent", async () => {
  await expect(enableDevicePush(10, "unused", Promise.resolve("denied"))).rejects.toThrow("blocked");
  expect(notificationsApi.register).not.toHaveBeenCalled();
  expect(notificationsApi.updatePreferences).not.toHaveBeenCalled();
  expect(notificationPromptSnoozed(10)).toBe(true);
});
it("remembers an explicit device disable so the dashboard does not immediately ask again", async () => {
  localStorage.setItem("caretekk:push-owner", "10");
  await disableDevicePush();
  expect(notificationPromptSnoozed(10)).toBe(true);
  expect(notificationsApi.updatePreferences).not.toHaveBeenCalled();
});
it("clears a previous dismissal after the user explicitly enables the device", async () => {
  localStorage.setItem("caretekk:push-owner", "10");
  dismissNotificationPrompt(10);
  vi.mocked(apiRequest).mockResolvedValue({ id: 10 });
  await enableDevicePush(10, "unused-existing-subscription", Promise.resolve("granted"));
  expect(notificationPromptSnoozed(10)).toBe(false);
});
it("protects this browser even if server revocation fails", async () => {
  vi.mocked(notificationsApi.revoke).mockRejectedValue(new Error("offline"));
  await expect(disableDevicePush()).rejects.toThrow("offline");
  expect(sub.unsubscribe).toHaveBeenCalledOnce();
  expect(notificationsApi.revoke).toHaveBeenCalledWith(sub.endpoint);
});
it("rejects a stale account before changing its notification preferences", async () => {
  vi.mocked(apiRequest).mockResolvedValue({ id: 11 });
  const change = vi.fn();
  await expect(withNotificationAccount(10, change)).rejects.toThrow("account has changed");
  expect(change).not.toHaveBeenCalled();
});
it("removes the new browser subscription if saving consent fails", async () => {
  localStorage.setItem("caretekk:push-owner", "10");
  vi.mocked(apiRequest).mockResolvedValue({ id: 10 });
  vi.mocked(notificationsApi.updatePreferences).mockRejectedValue(new Error("consent save failed"));
  await expect(enableDevicePush(10, "unused-existing-subscription", Promise.resolve("granted"))).rejects.toThrow("consent save failed");
  expect(sub.unsubscribe).toHaveBeenCalledOnce();
});
it("serializes account changes after in-progress device setup", async () => {
  const order: string[] = [];
  let release!: () => void;
  const wait = new Promise<void>((resolve) => { release = resolve; });
  const setup = withPushSessionLock(async () => { order.push("setup-start"); await wait; order.push("setup-end"); });
  const logout = withPushSessionLock(async () => { order.push("logout"); });
  await Promise.resolve();
  expect(order).not.toContain("logout");
  release();
  await Promise.all([setup, logout]);
  expect(order).toEqual(["setup-start", "setup-end", "logout"]);
});
