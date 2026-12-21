import type { Metadata } from "next";

import { notForSearch } from "@/app/site-metadata";
import { AppShell } from "@/components/layout/app-shell";
import { RequireAuth } from "@/components/layout/require-auth";
import { NotificationSessionBoundary } from "@/features/notifications/session-boundary";

export const metadata: Metadata = notForSearch;

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <NotificationSessionBoundary />
      <AppShell>{children}</AppShell>
    </RequireAuth>
  );
}
