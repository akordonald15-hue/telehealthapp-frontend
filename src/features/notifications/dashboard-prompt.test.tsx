import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DashboardNotificationPrompt } from "./dashboard-prompt";
import { notificationPromptKey, notificationPromptSnoozed } from "./prompt-policy";

const mocks = vi.hoisted(() => ({ config: vi.fn(), preferences: vi.fn(), devices: vi.fn(), status: vi.fn(), supported: vi.fn(), enable: vi.fn() }));
vi.mock("./use-config", () => ({ useNotificationConfig: mocks.config }));
vi.mock("./api", () => ({ notificationsApi: { preferences: mocks.preferences, devices: mocks.devices } }));
vi.mock("./device", () => ({ pushSupported: mocks.supported, currentPushDeviceStatus: mocks.status, enableDevicePush: mocks.enable }));
const clients: QueryClient[] = [];
const pref = { push_enabled: false, email_reminders_enabled: true, appointment_reminders_enabled: true, consultation_updates_enabled: true };
const activeDevice = { subscribed: true, owned: true, host: "fcm.googleapis.com", suffix: "abc12345" };
const registration = { id: "synthetic-device", device_label: "Chrome", endpoint_host: activeDevice.host, endpoint_suffix: activeDevice.suffix };
let notification: { permission: NotificationPermission; requestPermission: ReturnType<typeof vi.fn<() => Promise<NotificationPermission>>> };
function mount(userId = 1, role: "patient" | "doctor" = "patient") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } } });
  clients.push(client);
  return render(<QueryClientProvider client={client}><DashboardNotificationPrompt userId={userId} role={role} /></QueryClientProvider>);
}
beforeEach(() => {
  vi.resetAllMocks(); localStorage.clear();
  mocks.config.mockReturnValue({ data: { enabled: true, publicKey: "synthetic-public-key" } });
  mocks.preferences.mockResolvedValue({ ...pref }); mocks.devices.mockResolvedValue({ results: [] });
  mocks.status.mockResolvedValue({ subscribed: false, owned: false, host: "", suffix: "" });
  mocks.supported.mockReturnValue(true); mocks.enable.mockResolvedValue(undefined);
  notification = { permission: "default", requestPermission: vi.fn(async () => { notification.permission = "granted"; return "granted" as NotificationPermission; }) };
  vi.stubGlobal("Notification", notification);
});
afterEach(() => { cleanup(); clients.splice(0).forEach(client => client.clear()); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("explains the benefit without requesting permission on dashboard load", async () => {
  mount();
  expect(await screen.findByRole("heading", { name: "Stay on top of your consultations" })).toBeVisible();
  expect(screen.getByText(/when your consultation starts/)).toBeVisible();
  expect(screen.getByText(/No medical details on your lock screen/)).toBeVisible();
  expect(notification.requestPermission).not.toHaveBeenCalled();
  expect(mocks.enable).not.toHaveBeenCalled();
});
it("shows doctor-specific reasons for opting in", async () => {
  mount(1, "doctor");
  expect(await screen.findByText(/when your patient is ready/)).toBeVisible();
});
it("enables from one explicit click, then replaces the prompt with status and settings", async () => {
  mocks.enable.mockImplementation(async (_id, _key, permission) => {
    await permission;
    mocks.preferences.mockResolvedValue({ ...pref, push_enabled: true });
    mocks.status.mockResolvedValue(activeDevice); mocks.devices.mockResolvedValue({ results: [registration] });
  });
  mount();
  await userEvent.click(await screen.findByRole("button", { name: "Enable notifications" }));
  expect(notification.requestPermission).toHaveBeenCalledOnce();
  expect(mocks.enable).toHaveBeenCalledWith(1, "synthetic-public-key", expect.any(Promise));
  expect(await screen.findByText("Notifications on for this device")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Enable notifications" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Notification settings" })).toHaveAttribute("href", "/profile#notification-settings");
});
it("persists Not now for this account/browser without changing consent", async () => {
  const first = mount();
  await userEvent.click(await screen.findByRole("button", { name: "Not now" }));
  expect(await screen.findByText("Notifications off")).toBeVisible();
  expect(notificationPromptSnoozed(1)).toBe(true);
  expect(mocks.enable).not.toHaveBeenCalled(); expect(notification.requestPermission).not.toHaveBeenCalled();
  first.unmount(); mount();
  expect(await screen.findByText("Notifications off")).toBeVisible();
  expect(screen.queryByText("Stay on top of your consultations")).not.toBeInTheDocument();
});
it("does not apply another account's dismissal", async () => {
  localStorage.setItem(notificationPromptKey(1), String(Date.now() + 100000));
  mount(2);
  expect(await screen.findByRole("button", { name: "Enable notifications" })).toBeVisible();
});
it("does not ask again when this device and consent are already active", async () => {
  notification.permission = "granted";
  mocks.preferences.mockResolvedValue({ ...pref, push_enabled: true });
  mocks.status.mockResolvedValue(activeDevice); mocks.devices.mockResolvedValue({ results: [registration] });
  mount();
  expect(await screen.findByText("Notifications on for this device")).toBeVisible();
  expect(notification.requestPermission).not.toHaveBeenCalled();
});
it("offers reconnection if the native subscription was revoked on the server", async () => {
  notification.permission = "granted";
  mocks.preferences.mockResolvedValue({ ...pref, push_enabled: true });
  mocks.status.mockResolvedValue(activeDevice);
  mocks.devices.mockResolvedValue({ results: [{ ...registration, endpoint_suffix: "another1" }] });
  mount();
  expect(await screen.findByRole("button", { name: "Enable notifications" })).toBeVisible();
  expect(screen.queryByText("Notifications on for this device")).not.toBeInTheDocument();
});
it("respects an intentionally paused account", async () => {
  notification.permission = "granted";
  mocks.status.mockResolvedValue(activeDevice); mocks.devices.mockResolvedValue({ results: [registration] });
  mount();
  expect(await screen.findByText("Notifications paused")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Enable notifications" })).not.toBeInTheDocument();
});
it("gives blocked-permission instructions instead of repeating the native prompt", async () => {
  notification.permission = "denied"; mount();
  expect(await screen.findByText(/Notifications are blocked in this browser/)).toBeVisible();
  expect(screen.queryByRole("button", { name: "Enable notifications" })).not.toBeInTheDocument();
  expect(notification.requestPermission).not.toHaveBeenCalled();
});
it("handles unsupported browsers without requesting permission", async () => {
  mocks.supported.mockReturnValue(false); mount();
  expect(await screen.findByText(/add Caretekk to your Home Screen/)).toBeVisible();
  expect(screen.getByRole("link", { name: "View notification settings" })).toHaveAttribute("href", "/profile#notification-settings");
  expect(mocks.status).not.toHaveBeenCalled(); expect(notification.requestPermission).not.toHaveBeenCalled();
});
it("does not load preferences or prompt when the feature is disabled", () => {
  mocks.config.mockReturnValue({ data: { enabled: false, publicKey: null } }); mount();
  expect(screen.queryByText("Stay on top of your consultations")).not.toBeInTheDocument();
  expect(mocks.preferences).not.toHaveBeenCalled(); expect(notification.requestPermission).not.toHaveBeenCalled();
});
