import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

describe("notification BFF trust boundary", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("BACKEND_API_BASE_URL", "https://backend.example/api/v1");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://www.caretekk.com");
    vi.stubEnv("CARETEKK_BFF_PROXY_SECRET", "synthetic-server-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ ok: true })));
  });
  async function forward(headers: Record<string, string>, method = "PATCH") {
    const { forwardBackendRequest } = await import("./backend-proxy");
    return forwardBackendRequest(new NextRequest("https://www.caretekk.com/api/notifications/preferences/", {
      method, headers: { cookie: "caretekk_access=synthetic", ...headers },
    }), "/notifications/preferences/");
  }
  it.each<Record<string, string>>([{},{ origin: "https://evil.example" },{ origin: "null" },{
    "x-caretekk-bff-secret": "synthetic-server-secret", "x-forwarded-origin": "https://www.caretekk.com",
  }, { origin: "https://www.caretekk.com", "sec-fetch-site": "cross-site" }])("rejects untrusted or missing browser origin %j", async (headers) => {
    expect((await forward(headers)).status).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("replaces spoofed forwarding headers using a verified browser origin and server secret", async () => {
    const response = await forward({ origin: "https://www.caretekk.com", "x-forwarded-origin": "https://evil.example", "x-caretekk-bff-secret": "attacker" });
    expect(response.status).toBe(200);
    const headers = vi.mocked(fetch).mock.calls[0][1]!.headers as Headers;
    expect(headers.get("origin")).toBeNull();
    expect(headers.get("x-forwarded-origin")).toBe("https://www.caretekk.com");
    expect(headers.get("x-caretekk-bff-secret")).toBe("synthetic-server-secret");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
  it("accepts same-origin Referer fallback but fails closed without BFF configuration", async () => {
    vi.stubEnv("CARETEKK_BFF_PROXY_SECRET", "");
    expect((await forward({ referer: "https://www.caretekk.com/profile" })).status).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("strips forged trust headers on safe requests too", async () => {
    await forward({ "x-forwarded-origin": "https://evil.example", "x-caretekk-bff-secret": "attacker" }, "GET");
    const headers = vi.mocked(fetch).mock.calls[0][1]!.headers as Headers;
    expect(headers.has("x-forwarded-origin")).toBe(false);
    expect(headers.has("x-caretekk-bff-secret")).toBe(false);
  });
});
