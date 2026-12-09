"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { useCurrentUser } from "@/lib/auth/use-auth";

import { AppointmentsClient } from "./appointments-client";
import { PatientAppointments } from "./patient-appointments";

// Booking links that used to point at /appointments; patients book on /appointments/book now.
const bookingParams = ["welcome", "triage_session"];

export function AppointmentsRoute() {
  const user = useCurrentUser().data;
  const router = useRouter();
  const searchParams = useSearchParams();
  const isPatient = user?.role === "patient";
  const bookingLink = bookingParams.some((name) => searchParams.has(name));

  useEffect(() => {
    if (isPatient && bookingLink) router.replace(`/appointments/book?${searchParams.toString()}`);
  }, [bookingLink, isPatient, router, searchParams]);

  if (!user) return null;
  // Patients get the redesigned list; doctors and admins keep their consultation queue.
  if (isPatient) return bookingLink ? null : <PatientAppointments />;
  return <AppointmentsClient />;
}
