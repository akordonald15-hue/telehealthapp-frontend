import type { Metadata } from "next";
import { Suspense } from "react";

import { publicPageMetadata } from "@/app/site-metadata";

import { AuthLayout } from "@/components/layout/auth-layout";
import { RegisterForm } from "@/features/auth/register-form";

export const metadata: Metadata = {
  ...publicPageMetadata({
    title: "Create your account",
    description: "Create a free Caretekk account to see a licensed doctor online or book a nurse for home care in Akwa Ibom State, Nigeria.",
    path: "/register",
  }),
  robots: { index: true, follow: true },
};

export default function RegisterPage() {
  return (
    <AuthLayout title="Create your account">
      <Suspense fallback={null}>
        <RegisterForm />
      </Suspense>
    </AuthLayout>
  );
}
