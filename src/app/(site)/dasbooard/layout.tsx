import type { Metadata } from "next";

import { notForSearch } from "@/app/site-metadata";

// Internal team dashboard: never in search results.
export const metadata: Metadata = notForSearch;

export default function InternalDashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
