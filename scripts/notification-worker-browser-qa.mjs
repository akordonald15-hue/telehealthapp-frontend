// Real worker handler driven by a local test-only message bridge; no provider/account.
import http from "node:http";
import fs from "node:fs";
import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const id = "a1234567-1234-1234-1234-123456789012";
const source = fs.readFileSync(process.env.QA_WORKER_PATH || "public/sw.js", "utf8");
const instrumented = `let qaPushHandler; const qaListen = self.addEventListener.bind(self);
const qaNotices = []; self.registration.showNotification = async (title, options) => { qaNotices.push({ title, ...options }); };
self.addEventListener = (type, handler, ...args) => { if (type === 'push') qaPushHandler = handler; return qaListen(type, handler, ...args); };\n` + source + `\n
qaListen('message', event => {
  if (event.data?.type !== 'SYNTHETIC_QA_PUSH') return;
  let pending = Promise.resolve();
  qaPushHandler({ data: { json: () => event.data.payload }, waitUntil(promise) { pending = promise; event.waitUntil(promise); } });
  event.waitUntil(pending.then(() => event.source.postMessage({ type: 'QA_PUSH_DONE', status: 'DONE', notices: qaNotices }), error => event.source.postMessage({ type: 'QA_PUSH_DONE', status: String(error) })));
});`;
const requests = [];
let refreshCount = 0;
const server = http.createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  if (path.startsWith("/api/")) requests.push(`${req.method} ${path}`);
  if (path.startsWith("/api/") && path.endsWith("/")) {
    res.writeHead(308, { location: path.slice(0, -1) }); res.end(); return;
  }
  if (path === "/sw.js") {
    res.writeHead(200, { "content-type": "application/javascript", "cache-control": "no-store" }); res.end(instrumented); return;
  }
  if (path === "/api/auth/refresh") {
    assert.equal(req.method, "POST"); refreshCount++;
    res.writeHead(200, { "content-type": "application/json", "set-cookie": "synthetic_access=valid; HttpOnly; SameSite=Lax; Path=/", "cache-control": "no-store" });
    res.end(JSON.stringify({ detail: "Synthetic cookie refreshed" })); return;
  }
  if (path === `/api/notifications/resolve/${id}`) {
    const authorized = (req.headers.cookie || "").includes("synthetic_access=valid");
    res.writeHead(authorized ? 200 : 401, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify(authorized ? { event_id: id, target_url: "/appointments" } : { detail: "Expired synthetic access cookie" })); return;
  }
  if (path.endsWith(".png")) {
    res.writeHead(200, { "content-type": "image/png" }); res.end(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1cAAAAASUVORK5CYII=", "base64")); return;
  }
  res.writeHead(200, { "content-type": "text/html" }); res.end("<!doctype html><title>Synthetic notification worker QA</title>");
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(origin+"/harness");
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.evaluate((eventId) => {
    navigator.serviceWorker.addEventListener("message", event => { if (event.data?.type === "QA_PUSH_DONE") window.__qaPushResult = event.data; });
    navigator.serviceWorker.controller.postMessage({ type: "SYNTHETIC_QA_PUSH", payload: { event_id: eventId, title: "Private synthetic text must be ignored" } });
  }, id);
  await expect.poll(() => page.evaluate(() => window.__qaPushResult?.status), { timeout: 10000 }).toBe("DONE");
  const notices = await page.evaluate(() => window.__qaPushResult.notices);
  assert.equal(notices.length, 1);
  assert.equal(notices[0].title, "Caretekk");
  assert(!JSON.stringify(notices).includes("Private synthetic text"));
  assert.equal(refreshCount, 1);
  assert.deepEqual(requests, [`GET /api/notifications/resolve/${id}`, "POST /api/auth/refresh", `GET /api/notifications/resolve/${id}`]);
  console.log(JSON.stringify({ result: "PASS", worker: "real Chromium service worker", push: "synthetic handler event via local test bridge", display: "intercepted; physical-device display unverified", session: "expired HttpOnly cookie refreshed", redirects_followed: 0, private_payload_displayed: false }));
  await context.close();
} catch (error) {
  console.error(JSON.stringify({ synthetic_requests: requests, refresh_count: refreshCount }));
  throw error;
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
