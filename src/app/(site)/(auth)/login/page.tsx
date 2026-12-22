import type { Metadata } from "next";
import { Suspense } from "react";

import { publicPageMetadata } from "@/app/site-metadata";

import { AuthLayout } from "@/components/layout/auth-layout";
import { LoginForm } from "@/features/auth/login-form";

export const metadata: Metadata = {
  ...publicPageMetadata({
    title: "Log in",
    description: "Log in to Caretekk to book a doctor online, message your care team and see your health records.",
    path: "/login",
  }),
  robots: { index: true, follow: true },
};

export default function LoginPage() {
  return (
    <AuthLayout title="Welcome back">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
