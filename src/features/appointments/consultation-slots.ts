import { lagosCalendarDate, lagosSelectionToInstant } from "@/lib/appointment-time";

// Use the same hourly choices as the existing scheduling sheet. These are
// candidate times, not a promise of availability; PR3 validates under its lock.
export const hourlyConsultationSlots = Array.from({ length: 10 }, (_, i) => 8 + i);

export function earliestConsultationSlot(now: Date, unavailable: string[] = []) {
  const blocked = new Set(unavailable.map((value) => new Date(value).getTime()));
  for (let day = 0; day < 2; day++) {
    for (const hour of hourlyConsultationSlots) {
      const slot = new Date(now);
      slot.setDate(slot.getDate() + day);
      slot.setHours(hour, 0, 0, 0);
      if (slot.getTime() > now.getTime() && !blocked.has(slot.getTime())) return slot;
    }
  }
  return null;
}

const pad = (value: number) => String(value).padStart(2, "0");

/** The next free hourly consultation slots (8 AM - 5 PM WAT) over the coming two weeks, as instants. */
export function upcomingConsultationSlots(unavailable: string[] = [], now = new Date(), count = 6) {
  const blocked = new Set(unavailable.map((value) => new Date(value).getTime()));
  const today = lagosCalendarDate(now);
  const slots: string[] = [];
  for (let offset = 0; offset < 14 && slots.length < count; offset++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    const date = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
    for (const hour of hourlyConsultationSlots) {
      const instant = lagosSelectionToInstant(`${date}T${pad(hour)}:00`);
      const time = new Date(instant).getTime();
      if (time <= now.getTime() || blocked.has(time)) continue;
      slots.push(instant);
      if (slots.length === count) break;
    }
  }
  return slots;
}
