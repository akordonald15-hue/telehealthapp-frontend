import type { Metadata } from "next";

import { notForSearch } from "@/app/site-metadata";
import { RequireAuth } from "@/components/layout/require-auth";

export const metadata: Metadata = notForSearch;

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <RequireAuth>{children}</RequireAuth>;
}
