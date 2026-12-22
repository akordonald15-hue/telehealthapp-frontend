import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api/client";

import { shouldRetryQuery } from "./providers";

describe("shouldRetryQuery", () => {
  it("does not retry definite client errors", () => {
    for (const status of [400, 401, 403, 404, 422]) {
      expect(shouldRetryQuery(0, new ApiError(status, null))).toBe(false);
    }
  });

  it("retries once for timeouts, rate limits, server and network errors", () => {
    for (const error of [new ApiError(408, null), new ApiError(429, null), new ApiError(503, null), new TypeError("Failed to fetch")]) {
      expect(shouldRetryQuery(0, error)).toBe(true);
      expect(shouldRetryQuery(1, error)).toBe(false);
    }
  });
});
