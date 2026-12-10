"use client";

import { ReferralsClient } from "@/features/referrals/referrals-client";
import { useCurrentUser } from "@/lib/auth/use-auth";

import { PatientCarePlans } from "./patient-care-plans";

export function CarePlanRoute() {
  const user = useCurrentUser().data;
  if (!user) return null;
  // Patients get the redesigned screens; doctors and admins keep the existing list until theirs is designed.
  return user.role === "patient" ? <PatientCarePlans /> : <ReferralsClient mode="care-plan" />;
}
