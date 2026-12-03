// Local synthetic integration only. Browser push APIs are simulated; no provider sends.
import http from "node:http";
import fs from "node:fs";
import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const base = process.env.QA_BASE_URL || "http://localhost:3107";
const port = Number(process.env.QA_BACKEND_PORT || 3108);
const output = process.env.QA_OUTPUT_DIR || "artifacts/notification-integration";
fs.mkdirSync(output, { recursive: true });
let prefs, devices, writes, logoutBody;
let role = "patient";
let accountId = 901;
const deviceId = "a1234567-1234-1234-1234-123456789012";
const user = () => ({ id: accountId, email: "notification-qa@example.test", phone: "", full_name: "Notification QA", role, must_change_password: false });
function reset() {
  prefs = { push_enabled: false, email_reminders_enabled: true, appointment_reminders_enabled: true, consultation_updates_enabled: true };
  devices = []; writes = []; logoutBody = null; accountId = 901;
}
reset();
const backend = http.createServer(async (req, res) => {
  let raw = ""; for await (const chunk of req) raw += chunk;
  const data = raw ? JSON.parse(raw) : {};
  const path = new URL(req.url, "http://localhost").pathname.replace(/\/+$/, "");
  let json = { count: 0, next: null, previous: null, results: [] };
  if (req.method !== "GET") writes.push({ path, data, headers: req.headers });
  if (path.endsWith("/auth/me")) json = user();
  if (path.endsWith("/profiles/me")) json = { id: 901, profile_complete: true, full_name: "Notification QA", gender: "male", date_of_birth: "1990-01-01" };
  if (path.endsWith("/notifications/preferences")) {
    if (req.method === "PATCH") prefs = { ...prefs, ...data };
    json = prefs;
  }
  if (path.endsWith("/notifications/push-subscriptions")) {
    if (req.method === "POST") {
      assert(data.endpoint && data.keys?.p256dh && data.keys?.auth);
      devices = [{ id: deviceId, device_label: "Web browser", endpoint_host: "fcm.googleapis.com", endpoint_suffix: "synthetic" }];
      json = devices[0];
    } else json = { results: devices };
  }
  if (path.endsWith("/notifications/push-subscriptions/revoke") || req.method === "DELETE") {
    devices = []; json = { revoked: true, count: 1 };
  }
  if (path.endsWith("/auth/logout")) { logoutBody = data; json = { detail: "Logged out" }; }
  res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(json));
});
await new Promise(resolve => backend.listen(port, "127.0.0.1", resolve));
const browser = await chromium.launch();
const results = [];
try {
  for (const width of [390, 768, 1280]) {
    role = width === 390 ? "patient" : "doctor"; reset();
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: "reduce" });
    await context.addCookies([{ name: "caretekk_session", value: "1", url: base }]);
    await context.addInitScript(() => {
      window.__notificationQA = { permission: "denied", prompts: 0, unsubscriptions: 0, failUnsubscribe: false };
      let sub = null;
      const registration = {
        getNotifications: async () => [], update: async () => {},
        pushManager: {
          getSubscription: async () => sub,
          subscribe: async () => {
            sub = { endpoint: "https://fcm.googleapis.com/fcm/send/synthetic", toJSON: () => ({
              endpoint: "https://fcm.googleapis.com/fcm/send/synthetic", keys: { p256dh: "synthetic-p256dh", auth: "synthetic-auth" },
            }), unsubscribe: async () => {
              if (window.__notificationQA.failUnsubscribe) return false;
              window.__notificationQA.unsubscriptions++; sub = null; return true;
            } };
            return sub;
          },
        },
      };
      Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: {
        getRegistration: async () => registration, register: async () => registration, ready: Promise.resolve(registration),
      } });
      Object.defineProperty(window, "Notification", { configurable: true, value: {
        requestPermission: async () => { window.__notificationQA.prompts++; return window.__notificationQA.permission; },
      } });
    });
    if (width === 768) await context.addInitScript(() => { delete window.PushManager; });
    const page = await context.newPage();
    const errors = []; page.on("pageerror", error => errors.push(error.message));
    await page.route("https://accounts.google.com/**", route => route.fulfill({ status: 200, body: "" }));
    await page.goto(`${base}/profile`, { waitUntil: "domcontentloaded", timeout: 180000 });
    const panel = page.locator("#notification-settings");
    await expect(panel.getByRole("heading", { name: "Appointment notifications" })).toBeVisible({ timeout: 120000 });
    await expect(panel.getByLabel("Email appointment reminders")).toBeChecked();
    assert.equal(await page.evaluate(() => window.__notificationQA.prompts), 0, "No automatic permission prompt");
    if (width === 768) {
      await expect(panel.getByRole("button", { name: "Enable on this device", exact: true })).toBeDisabled();
      await expect(panel).toContainText("unavailable in this browser");
      await panel.getByLabel("Email appointment reminders").uncheck();
      await expect.poll(() => prefs.email_reminders_enabled).toBe(false);
      assert.deepEqual(errors, []);
      results.push({ role, width, result: "PASS", browserPush: "unsupported; email controls work" });
      await context.close();
      continue;
    }
    await panel.getByRole("button", { name: "Enable on this device", exact: true }).click();
    await expect(panel.getByRole("alert")).toContainText("blocked");
    assert(!writes.some(item => item.path.endsWith("/push-subscriptions")), "Denied permission must not register");
    await page.evaluate(() => { window.__notificationQA.permission = "granted"; });
    await panel.getByRole("button", { name: "Enable on this device", exact: true }).click();
    await expect(panel.getByText("Push consent: On", { exact: true })).toBeVisible();
    await expect(panel.getByRole("button", { name: "Turn off this device", exact: true })).toBeEnabled();
    const registration = writes.find(item => item.path.endsWith("/push-subscriptions"));
    assert.equal(registration.headers["x-forwarded-origin"], base);
    assert.equal(registration.headers["x-caretekk-bff-secret"], "synthetic-local-bff-only");
    await panel.getByLabel("Email appointment reminders").uncheck();
    await expect.poll(() => prefs.email_reminders_enabled).toBe(false);
    await panel.screenshot({ path: `${output}/notification-settings-${role}-${width}.png` });
    assert(await panel.evaluate(element => element.scrollWidth <= element.clientWidth), "Panel must not overflow");
    await panel.getByRole("button", { name: "Turn off this device", exact: true }).click();
    await expect.poll(() => devices.length).toBe(0);
    assert.equal(prefs.push_enabled, true, "Device disable must not revoke other-device consent");
    await panel.getByRole("button", { name: "Enable on this device", exact: true }).click();
    await expect.poll(() => devices.length).toBe(1);
    await expect(panel.getByRole("button", { name: "Enable or reconnect this device", exact: true })).toBeEnabled();
    if (role === "patient") {
      await page.evaluate(() => { window.__notificationQA.failUnsubscribe = true; });
      await page.getByRole("button", { name: "Logout", exact: true }).click();
      await expect(page.getByRole("alert").filter({ hasText: "Could not finish signing out" })).toBeVisible();
      assert.equal(logoutBody, null, "Do not send logout before successful device cleanup");
      await page.evaluate(() => { window.__notificationQA.failUnsubscribe = false; });
      await page.getByRole("button", { name: "Logout", exact: true }).click();
      await expect(page).toHaveURL(/\/login/, { timeout: 60000 });
      assert.equal(logoutBody.push_endpoint, "https://fcm.googleapis.com/fcm/send/synthetic");
    }
    const count = writes.length;
    for (const headers of [{}, { origin: "https://evil.example" }, {
      "x-caretekk-bff-secret": "synthetic-local-bff-only", "x-forwarded-origin": base,
    }]) {
      const response = await context.request.patch(`${base}/api/notifications/preferences/`, { headers, data: { push_enabled: true } });
      assert.equal(response.status(), 403);
    }
    assert.equal(writes.length, count, "Rejected origins must not reach backend");
    if (role === "doctor") {
      accountId = 902;
      await panel.getByLabel("Email appointment reminders").click();
      await expect(panel.getByRole("alert")).toContainText("account has changed");
      assert.equal(writes.length, count, "Stale rendered account must not mutate new account preferences");
    }
    assert.deepEqual(errors, []);
    results.push({ role, width, result: "PASS", browserPush: "simulated; no provider send" });
    await context.close();
  }
  fs.writeFileSync(`${output}/browser-results.json`, JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
  await new Promise(resolve => backend.close(resolve));
}
