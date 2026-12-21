import { apiRequest } from "@/lib/api/client";

export type NotificationPreferences = {
  push_enabled: boolean;
  email_reminders_enabled: boolean;
  appointment_reminders_enabled: boolean;
  consultation_updates_enabled: boolean;
};
export type NotificationDevice = {
  id: string;
  device_label: string;
  endpoint_host: string;
  endpoint_suffix: string;
};
function browserLabel() {
  const agent = typeof navigator === "undefined" ? "" : navigator.userAgent;
  const browser = /Edg\//.test(agent) ? "Edge" : /Firefox\//.test(agent) ? "Firefox"
    : /Chrome\//.test(agent) ? "Chrome" : /Safari\//.test(agent) ? "Safari" : "Web browser";
  const system = /Android/.test(agent) ? "Android" : /iPhone|iPad/.test(agent) ? "iOS"
    : /Windows/.test(agent) ? "Windows" : /Macintosh/.test(agent) ? "Mac" : "";
  return system ? `${browser} on ${system}` : browser;
}
export const notificationsApi = {
  preferences: () => apiRequest<NotificationPreferences>("/notifications/preferences/", { cache: "no-store" }),
  updatePreferences: (body: Partial<NotificationPreferences>) => apiRequest<NotificationPreferences>("/notifications/preferences/", { method: "PATCH", body }),
  devices: () => apiRequest<{ results: NotificationDevice[] }>("/notifications/push-subscriptions/", { cache: "no-store" }),
  register: (subscription: PushSubscriptionJSON) => apiRequest<NotificationDevice>("/notifications/push-subscriptions/", {
    method: "POST", body: { endpoint: subscription.endpoint, keys: subscription.keys, device_label: browserLabel() },
  }),
  revoke: (endpoint: string) => apiRequest("/notifications/push-subscriptions/revoke/", { method: "POST", body: { endpoint } }),
  deleteDevice: (id: string) => apiRequest(`/notifications/push-subscriptions/${encodeURIComponent(id)}/`, { method: "DELETE" }),
};
