"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { founder50Visible } from "@/features/promotions/contracts";
import { useCurrentUser } from "@/lib/auth/use-auth";

import { BookConsultation } from "./book-consultation";

export function BookConsultationRoute() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = useCurrentUser().data;
  const isPatient = user?.role === "patient";
  // While a promotion runs, booking stays on the existing page, which holds its rules.
  const legacy = founder50Visible && searchParams.get("checkout") !== "return";

  useEffect(() => {
    if (user && !isPatient) router.replace("/dashboard");
    else if (isPatient && legacy) router.replace(`/appointments/book?doctor=${searchParams.get("doctor") ?? ""}`);
  }, [user, isPatient, legacy, router, searchParams]);

  return isPatient && !legacy ? <BookConsultation /> : null;
}
