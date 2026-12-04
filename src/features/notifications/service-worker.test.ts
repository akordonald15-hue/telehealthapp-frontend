import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

const id = "a1234567-1234-1234-1234-123456789012";
function worker(status = 200, target = "/messages") {
  const handlers = new Map<string, (event: unknown) => void>();
  const showNotification = vi.fn();
  const existing = { url: "https://www.caretekk.com/profile", navigate: vi.fn(), focus: vi.fn() };
  const fetch = vi.fn().mockResolvedValue(Response.json({ event_id: id, target_url: target }, { status }));
  runInNewContext(readFileSync("public/sw.js", "utf8"), {
    self: { location: { origin: "https://www.caretekk.com" }, registration: { showNotification },
      clients: { matchAll: vi.fn().mockResolvedValue([existing]), openWindow: vi.fn() },
      addEventListener: (name: string, handler: (event: unknown) => void) => handlers.set(name, handler) },
    URL, Request, Response, fetch,
  });
  return { showNotification, fetch, existing, dispatch: async (name: string, data: object) => {
    let pending: Promise<unknown> = Promise.resolve();
    handlers.get(name)!({ ...data, waitUntil: (promise: Promise<unknown>) => { pending = promise; } });
    await pending;
  } };
}
it("displays only fixed generic text and deduplicates by immutable event ID", async () => {
  const sw = worker();
  await sw.dispatch("push", { data: { json: () => ({ event_id: id, title: "Private diagnosis", body: "Patient name", url: "https://evil.example" }) } });
  expect(sw.showNotification).toHaveBeenCalledWith("Caretekk", expect.objectContaining({ tag: `caretekk:${id}`, data: { event_id: id } }));
  expect(JSON.stringify(sw.showNotification.mock.calls)).not.toContain("Private diagnosis");
  expect(JSON.stringify(sw.showNotification.mock.calls)).not.toContain("Patient name");
  expect(sw.fetch).toHaveBeenCalledWith(`/api/notifications/resolve/${id}`, expect.objectContaining({ cache: "no-store", credentials: "include", redirect: "error" }));
});
it.each([401, 404, 503])("suppresses alerts when authenticated resolution fails (%s)", async (status) => {
  const sw = worker(status);
  await sw.dispatch("push", { data: { json: () => ({ event_id: id }) } });
  expect(sw.showNotification).not.toHaveBeenCalled();
});
it("suppresses an unverified alert while offline", async () => {
  const sw = worker(); sw.fetch.mockRejectedValue(new TypeError("offline"));
  await sw.dispatch("push", { data: { json: () => ({ event_id: id }) } });
  expect(sw.showNotification).not.toHaveBeenCalled();
});
it("refreshes an expired cookie once before resolving authorization again", async () => {
  const sw = worker();
  sw.fetch.mockReset().mockResolvedValueOnce(Response.json({}, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ access: "synthetic-http-only-session" }))
    .mockResolvedValueOnce(Response.json({ event_id: id, target_url: "/messages" }));
  await sw.dispatch("push", { data: { json: () => ({ event_id: id }) } });
  expect(sw.fetch.mock.calls.map(([url]) => url)).toEqual([`/api/notifications/resolve/${id}`, "/api/auth/refresh", `/api/notifications/resolve/${id}`]);
  expect(sw.fetch.mock.calls[1][1]).toMatchObject({ method: "POST", credentials: "include", cache: "no-store", redirect: "error", body: "{}" });
  expect(sw.showNotification).toHaveBeenCalledOnce();
});
it("does not show another account's alert after a successful cookie refresh", async () => {
  const sw = worker();
  sw.fetch.mockReset().mockResolvedValueOnce(Response.json({}, { status: 401 }))
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(Response.json({}, { status: 404 }));
  await sw.dispatch("push", { data: { json: () => ({ event_id: id }) } });
  expect(sw.showNotification).not.toHaveBeenCalled();
  expect(sw.fetch).toHaveBeenCalledTimes(3);
});
it("coalesces concurrent push session refreshes", async () => {
  const sw = worker(); let refreshed = false; let refreshCount = 0;
  sw.fetch.mockImplementation(async (url: string) => {
    if (url === "/api/auth/refresh") { refreshCount++; await new Promise(resolve => setTimeout(resolve, 10)); refreshed = true; return Response.json({}); }
    return refreshed ? Response.json({ event_id: id, target_url: "/messages" }) : Response.json({}, { status: 401 });
  });
  await Promise.all([sw.dispatch("push", { data: { json: () => ({ event_id: id }) } }), sw.dispatch("push", { data: { json: () => ({ event_id: id }) } })]);
  expect(refreshCount).toBe(1);
  expect(sw.showNotification).toHaveBeenCalledTimes(2);
});
it.each(["https://evil.example", "//evil.example", "/messages?redirect=evil", "/payments"]) ("rejects unexpected target %s", async (target) => {
  const sw = worker(200, target);
  await sw.dispatch("push", { data: { json: () => ({ event_id: id }) } });
  expect(sw.showNotification).not.toHaveBeenCalled();
});
it("does not make requests for malformed push data", async () => {
  const sw = worker();
  await sw.dispatch("push", { data: { json: () => ({ event_id: "../../payments" }) } });
  await sw.dispatch("push", { data: { json: () => { throw new Error("invalid JSON"); } } });
  expect(sw.fetch).not.toHaveBeenCalled();
});
it("revalidates click authorization and navigates an existing same-origin window", async () => {
  const sw = worker(); const close = vi.fn();
  await sw.dispatch("notificationclick", { notification: { close, data: { event_id: id, url: "https://evil.example" } } });
  expect(close).toHaveBeenCalled();
  expect(sw.existing.navigate).toHaveBeenCalledWith("https://www.caretekk.com/messages");
  expect(sw.existing.focus).toHaveBeenCalled();
});
it("uses a safe dashboard fallback if the session changed before click", async () => {
  const sw = worker(404);
  await sw.dispatch("notificationclick", { notification: { close: vi.fn(), data: { event_id: id } } });
  expect(sw.existing.navigate).toHaveBeenCalledWith("https://www.caretekk.com/dashboard");
});
