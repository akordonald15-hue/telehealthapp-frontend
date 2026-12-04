// Synthetic dashboard/BFF QA. Native push APIs are simulated; no provider sends.
import http from "node:http";
import fs from "node:fs";
import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const base = process.env.QA_BASE_URL || "http://localhost:3117";
const output = process.env.QA_OUTPUT_DIR || "artifacts/dashboard-notification-qa";
fs.mkdirSync(output, { recursive: true });
let role = "patient", prefs, devices, consentWrites;
const endpoint = "https://fcm.googleapis.com/fcm/send/dashboard-qa-synthetic";
function reset() { prefs = { push_enabled: false, email_reminders_enabled: true, appointment_reminders_enabled: true, consultation_updates_enabled: true }; devices = []; consentWrites = 0; }
reset();
const backend = http.createServer(async (req, res) => {
  let raw = ""; for await (const chunk of req) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  const path = new URL(req.url, "http://localhost").pathname.replace(/\/+$/, "");
  let json = { count: 0, next: null, previous: null, results: [] };
  if (path.endsWith("/auth/me")) json = { id: 901, email: "dashboard-qa@example.test", full_name: "Dashboard QA", phone: "", role, must_change_password: false };
  if (path.endsWith("/profiles/me")) json = { id: 901, profile_complete: true, full_name: "Dashboard QA", completed_consultations: 0 };
  if (path.endsWith("/notifications/preferences")) { if (req.method === "PATCH") { prefs = { ...prefs, ...body }; consentWrites++; } json = prefs; }
  if (path.endsWith("/notifications/push-subscriptions")) {
    if (req.method === "POST") {
      assert.equal(body.endpoint, endpoint);
      assert.equal(req.headers["x-caretekk-bff-secret"], "synthetic-dashboard-bff-only");
      devices = [{ id: "a1234567-1234-1234-1234-123456789012", device_label: "QA browser", endpoint_host: "fcm.googleapis.com", endpoint_suffix: endpoint.slice(-8) }]; json = devices[0];
    } else json = { results: devices };
  }
  if (path.endsWith("/provider-ledger/wallet")) json = { currency: "NGN", available_balance: "0.00", pending_balance: "0.00", lifetime_net_earning: "0.00", paid_out_balance: "0.00" };
  if (path.endsWith("/providers/me/availability")) json = { availability_status: "offline", preferred_availability_status: "offline", is_available: false, allowed_statuses: ["available", "on_break", "offline"], can_self_update: true };
  res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(json));
});
await new Promise(resolve => backend.listen(Number(process.env.QA_BACKEND_PORT || 3118), "127.0.0.1", resolve));
const browser = await chromium.launch();
const results = [];
let currentPage;
try {
  for (const [accountRole, width] of [["patient", 390], ["doctor", 1280]]) {
    role = accountRole; reset();
    const context = await browser.newContext({ viewport: { width, height: 1050 }, reducedMotion: "reduce" });
    await context.addCookies([{ name: "caretekk_session", value: "1", url: base }]);
    await context.addInitScript((pushEndpoint) => {
      window.__dashboardNotificationQA = { prompts: 0 };
      let subscription = null;
      const makeSubscription = () => ({ endpoint: pushEndpoint, toJSON: () => ({ endpoint: pushEndpoint, keys: { p256dh: "synthetic", auth: "synthetic" } }), unsubscribe: async () => { subscription = null; localStorage.removeItem("qa:native-subscription"); return true; } });
      if (localStorage.getItem("qa:native-subscription")) subscription = makeSubscription();
      const registration = { getNotifications: async () => [], pushManager: {
        getSubscription: async () => subscription,
        subscribe: async () => { subscription = makeSubscription(); localStorage.setItem("qa:native-subscription", "1"); return subscription; },
      } };
      Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { getRegistration: async () => registration, register: async () => registration, ready: Promise.resolve(registration) } });
      const permission = { permission: subscription ? "granted" : "default", requestPermission: async () => { window.__dashboardNotificationQA.prompts++; permission.permission = "granted"; return "granted"; } };
      Object.defineProperty(window, "Notification", { configurable: true, value: permission });
    }, endpoint);
    const page = await context.newPage(); currentPage = page; const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("https://accounts.google.com/**", route => route.fulfill({ status: 200, body: "" }));
    await page.goto(base+"/dashboard", { waitUntil: "domcontentloaded", timeout: 180000 });
    const prompt = page.locator("[data-notification-prompt]");
    try {
      await expect(prompt.getByRole("heading", { name: "Stay on top of your consultations" })).toBeVisible({ timeout: Number(process.env.QA_TIMEOUT || 120000) });
    } catch (error) {
      console.error(JSON.stringify({ url: page.url(), body: (await page.locator("body").innerText()).slice(0,1800), errors, online: await page.evaluate(() => navigator.onLine), sessionMarkerPresent: await page.evaluate(() => document.cookie.includes("caretekk_session=1")) }));
      throw error;
    }
    await expect(prompt).toContainText(role === "patient" ? "when your consultation starts" : "when your patient is ready");
    assert.equal(await page.evaluate(() => window.__dashboardNotificationQA.prompts), 0);
    await page.screenshot({ path: `${output}/dashboard-${role}-${width}.png`, fullPage: false });
    await prompt.screenshot({ path: `${output}/prompt-${role}-${width}.png` });
    assert(await prompt.evaluate(element => element.scrollWidth <= element.clientWidth));
    await prompt.getByRole("button", { name: "Not now", exact: true }).click();
    await expect(page.locator("[data-notification-status]")).toContainText("Notifications off");
    assert.equal(consentWrites, 0);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-notification-status]")).toContainText("Notifications off");
    assert.equal(await page.evaluate(() => window.__dashboardNotificationQA.prompts), 0);
    await page.evaluate(() => localStorage.removeItem("caretekk:notification-prompt:901"));
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(prompt).toBeVisible();
    await prompt.getByRole("button", { name: "Enable notifications", exact: true }).click();
    await expect(page.locator("[data-notification-status]")).toContainText("Notifications on for this device");
    assert.equal(await page.evaluate(() => window.__dashboardNotificationQA.prompts), 1);
    assert.equal(consentWrites, 1);
    await expect(page.getByRole("link", { name: "Notification settings", exact: true })).toHaveAttribute("href", "/profile#notification-settings");
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-notification-status]")).toContainText("Notifications on for this device");
    assert.equal(await page.evaluate(() => window.__dashboardNotificationQA.prompts), 0);
    assert.deepEqual(errors, []);
    results.push({ role, width, result: "PASS", native_permission_automatic: false, not_now_changes_consent: false, subscribed_repeat_prompt: false, push_api: "simulated" });
    await context.close();
  }
  fs.writeFileSync(`${output}/browser-results.json`, JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results));
} catch (error) {
  console.error(JSON.stringify({ role, consentWrites, prefs, devices, body: currentPage ? (await currentPage.locator("body").innerText()).slice(0,2500) : "", browser: currentPage ? await currentPage.evaluate(() => ({ permission: Notification.permission, prompts: window.__dashboardNotificationQA?.prompts, owner: localStorage.getItem("caretekk:push-owner"), nativeSubscription: localStorage.getItem("qa:native-subscription") })) : null }));
  throw error;
} finally { await browser.close(); await new Promise(resolve => backend.close(resolve)); }
