"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useCurrentUser } from "@/lib/auth/use-auth";

import { PatientHistory } from "./patient-history";

export function HistoryRoute() {
  const router = useRouter();
  const user = useCurrentUser().data;
  const isPatient = user?.role === "patient";

  // History lists a patient's own completed care; everyone else goes back to their dashboard.
  useEffect(() => {
    if (user && !isPatient) router.replace("/dashboard");
  }, [user, isPatient, router]);

  return isPatient ? <PatientHistory /> : null;
}
