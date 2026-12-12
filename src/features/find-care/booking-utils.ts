import { founder50Visible } from "@/features/promotions/contracts";
import type { ProviderDoctor } from "@/lib/types/backend";

const TIME_ZONE = "Africa/Lagos";

/** Consultations are priced by the server at checkout; this is the advertised starting fee. */
export const CONSULTATION_FROM = "NGN 2,000";

export function dateKey(value: Date | string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
}

function clock(value: Date | string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true })
    .format(new Date(value))
    .replace(/\s/g, "");
}

/** "Today 3:30PM", "Tomorrow 9:00AM", "Wed 11:00AM" within a week, then "19 Dec 11:00AM". In Lagos time. */
export function dayTimeLabel(value: Date | string, now = new Date()) {
  const diff = Math.round((Date.parse(dateKey(value)) - Date.parse(dateKey(now))) / 86_400_000);
  const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, ...options }).format(new Date(value));
  const day = diff <= 0 ? "Today" : diff === 1 ? "Tomorrow" : diff < 7 ? format({ weekday: "short" }) : format({ day: "numeric", month: "short" });
  return `${day} ${clock(value)}`;
}

/** Doctors take consultations from 8 AM to 6 PM Lagos time. */
export function withinConsultationHours(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", hourCycle: "h23" }).format(now));
  return hour >= 8 && hour < 18;
}

export function canConsultNow(doctor: ProviderDoctor, now = new Date()) {
  return doctor.availability_status === "available" && withinConsultationHours(now);
}

/**
 * Where "Connect Now" goes. While a promotion is running, booking stays on the existing page,
 * which holds the promotion rules; otherwise the Details, Payment and Confirmed steps.
 */
export function bookingHref(doctorId: number) {
  return founder50Visible ? `/appointments/book?doctor=${doctorId}` : `/find-care/book?doctor=${doctorId}`;
}
