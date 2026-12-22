"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

import { PwaRegister } from "@/components/pwa/pwa-register";
import { ApiError } from "@/lib/api/client";

/**
 * Retry a failed query once, unless the server gave a definite answer: a 4xx (not found, forbidden,
 * bad request…) won't change on a second try, and retrying only keeps the page waiting about 2s
 * longer. Timeouts (408) and rate limits (429) are still retried, as are network and 5xx errors.
 */
export function shouldRetryQuery(failureCount: number, error: unknown) {
  if (failureCount >= 1) return false;
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return error.status === 408 || error.status === 429;
  }
  return true;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: shouldRetryQuery,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <PwaRegister />
      {children}
    </QueryClientProvider>
  );
}
