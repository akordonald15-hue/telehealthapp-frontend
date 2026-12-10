"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useCurrentUser } from "@/lib/auth/use-auth";

import { FindCare } from "./find-care";

export function FindCareRoute() {
  const router = useRouter();
  const user = useCurrentUser().data;
  const isPatient = user?.role === "patient";

  // Only patients search for doctors; everyone else goes back to their dashboard.
  useEffect(() => {
    if (user && !isPatient) router.replace("/dashboard");
  }, [user, isPatient, router]);

  return isPatient ? <FindCare /> : null;
}
