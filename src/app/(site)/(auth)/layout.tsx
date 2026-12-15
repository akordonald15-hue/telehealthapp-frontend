import type { Metadata } from "next";

import { notForSearch } from "@/app/site-metadata";

// Password, email-verification and setup screens are one-off steps, not pages to find in search.
export const metadata: Metadata = notForSearch;

export default function AuthGroupLayout({ children }: { children: React.ReactNode }) {
  return children;
}
