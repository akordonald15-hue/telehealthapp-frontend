"use client";

import { useCurrentUser } from "@/lib/auth/use-auth";

import { PatientHealthRecords } from "./patient-health-records";
import { RecordsClient } from "./records-client";

export function RecordsRoute() {
  const user = useCurrentUser().data;
  if (!user) return null;
  // Patients get the redesigned health record; doctors and admins keep the existing records tools.
  return user.role === "patient" ? <PatientHealthRecords /> : <RecordsClient />;
}
