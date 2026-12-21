import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/notification-config/route";

afterEach(() => vi.unstubAllEnvs());
it("is disabled unless explicitly enabled with complete server configuration", async () => {
  vi.stubEnv("CARETEKK_WEB_PUSH_ENABLED", "false");
  vi.stubEnv("VAPID_PUBLIC_KEY", "synthetic-public");
  vi.stubEnv("CARETEKK_BFF_PROXY_SECRET", "synthetic-secret");
  expect(await GET().json()).toEqual({ enabled: false, publicKey: null });
  vi.stubEnv("CARETEKK_WEB_PUSH_ENABLED", "true");
  vi.stubEnv("CARETEKK_BFF_PROXY_SECRET", "");
  expect(await GET().json()).toEqual({ enabled: false, publicKey: null });
});
it("only exposes the public key, never the BFF secret or VAPID private key", async () => {
  vi.stubEnv("CARETEKK_WEB_PUSH_ENABLED", "true");
  vi.stubEnv("VAPID_PUBLIC_KEY", "synthetic-public");
  vi.stubEnv("VAPID_PRIVATE_KEY", "synthetic-private");
  vi.stubEnv("CARETEKK_BFF_PROXY_SECRET", "synthetic-secret");
  const response = GET();
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ enabled: true, publicKey: "synthetic-public" });
});
