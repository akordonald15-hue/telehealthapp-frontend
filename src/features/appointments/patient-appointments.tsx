"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import {
  ArrowRightIcon,
  Button,
  buttonClassName,
  CalendarIcon,
  CancelIcon,
  CheckIcon,
  Dialog,
  GoogleDocsIcon,
  Input,
  Pill,
  type PillTone,
  SearchIcon,
  StarIcon,
} from "@/components/ds";
import { lagosCalendarDate, lagosSelectionToInstant } from "@/lib/appointment-time";
import { appointmentsApi, paymentsApi } from "@/lib/api/endpoints";
import { getFriendlyErrorMessage } from "@/lib/ui/error-copy";
import type { Appointment, AppointmentStatus, Payment, ProviderDoctor } from "@/lib/types/backend";
import { cn } from "@/lib/utils";

import { hourlyConsultationSlots } from "./consultation-slots";
import { canRateAppointment, ConsultationReviewForm, ConsultationReviewSummary } from "./consultation-review";

// Patient appointments, built to the Figma "Appointment" screens (FINAL DESIGN page): the list with
// stat cards, search and filters, plus the Details, Reschedule and Cancel dialogs. Booking a new
// appointment stays on /appointments/book.

// ---------- formatting ----------

// Consultations happen in Nigerian time (WAT), so every label is shown in WAT whatever the device zone.
const TIME_ZONE = "Africa/Lagos";
// The API doesn't send a consultation length; calendar entries use 30 minutes.
const CALENDAR_DURATION_MS = 30 * 60_000;

function dateKey(value: Date | string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
}

function dayDiff(value: string) {
  return (Date.parse(dateKey(value)) - Date.parse(dateKey(new Date()))) / 86_400_000;
}

/** "9:00 AM" */
function clock(value: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(value));
}

/** "Tomorrow 9:00 AM" / "Today 6:00 PM" / "12 Nov 2026, 9:00 AM" */
export function whenLabel(value: string) {
  const diff = dayDiff(value);
  if (diff === 0) return `Today ${clock(value)}`;
  if (diff === 1) return `Tomorrow ${clock(value)}`;
  if (diff === -1) return `Yesterday ${clock(value)}`;
  const date = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
  return `${date}, ${clock(value)}`;
}

/** Slot chips: "Today 3:30PM" / "Wed 11:00AM" */
function slotLabel(value: string) {
  const diff = dayDiff(value);
  const day =
    diff === 0
      ? "Today"
      : diff === 1
        ? "Tomorrow"
        : new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, weekday: "short" }).format(new Date(value));
  return `${day} ${clock(value).replace(/\s/g, "")}`;
}

function naira(amount: string | number) {
  const value = Number(amount);
  return Number.isFinite(value) ? `NGN ${value.toLocaleString("en-NG", { maximumFractionDigits: 2 })}` : `NGN ${amount}`;
}

function reference(item: Appointment) {
  return `CTK-${item.id}`;
}

function doctorName(item: Appointment) {
  const name = item.doctor_profile?.display_name?.trim();
  if (!name) return "Caretekk doctor";
  return /^dr\.?\s/i.test(name) ? name : `Dr. ${name}`;
}

function initials(name: string) {
  return name
    .replace(/^dr\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

// ---------- status ----------

type Group = "upcoming" | "past" | "cancelled";
const finished: AppointmentStatus[] = ["completed", "cancelled", "missed"];
const active: AppointmentStatus[] = ["confirmed", "scheduled", "accepted", "in_progress"];
const cancellable: AppointmentStatus[] = ["pending_payment", "awaiting_payment_verification", "payment_rejected", "confirmed", "scheduled", "accepted"];
const reschedulable: AppointmentStatus[] = ["confirmed", "scheduled", "accepted"];

function group(item: Appointment): Group {
  if (item.status === "cancelled") return "cancelled";
  // Same rule as the dashboard: still "upcoming" for an hour after the start time.
  if (!finished.includes(item.status) && new Date(item.scheduled_at).getTime() >= Date.now() - 60 * 60_000) return "upcoming";
  return "past";
}

function statusPill(item: Appointment): { label: string; tone: PillTone } {
  switch (item.status) {
    case "pending_payment":
      return { label: "Awaiting payment", tone: "warning" };
    case "awaiting_payment_verification":
      return { label: "Payment being verified", tone: "warning" };
    case "payment_rejected":
      return { label: "Payment not confirmed", tone: "danger" };
    case "in_progress":
      return { label: "In progress", tone: "info" };
    case "completed":
      return { label: "Completed", tone: "success" };
    case "cancelled":
      return { label: "Cancelled", tone: "danger" };
    case "missed":
      return { label: "Missed", tone: "neutral" };
    default:
      return group(item) === "upcoming" ? { label: "Upcoming", tone: "brand" } : { label: "Past", tone: "neutral" };
  }
}

function paidLabel(item: Appointment, payments: Payment[]) {
  const forAppointment = payments.filter((payment) => payment.appointment === item.id);
  const refunded = forAppointment.find((payment) => payment.status === "refunded");
  if (refunded) return `Refunded ${naira(refunded.amount)}`;
  const paid = forAppointment.find((payment) => payment.status === "success");
  if (paid) return naira(paid.amount);
  if (item.status === "pending_payment" || item.status === "awaiting_payment_verification") return "Pending";
  return "Not paid";
}

// ---------- reschedule slots ----------

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/** The next free hourly consultation slots (8 AM - 5 PM WAT) over the coming two weeks. */
export function rescheduleSlots(current: string, unavailable: string[] = [], now = new Date(), count = 6) {
  const blocked = new Set([current, ...unavailable].map((value) => new Date(value).getTime()));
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

// ---------- calendar ----------

function icsDate(value: number) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function icsText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
}

export function appointmentIcs(item: Appointment) {
  const start = new Date(item.scheduled_at).getTime();
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Caretekk//Appointments//EN",
    "BEGIN:VEVENT",
    `UID:appointment-${item.id}@caretekk.com`,
    `DTSTAMP:${icsDate(Date.now())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(start + CALENDAR_DURATION_MS)}`,
    `SUMMARY:${icsText(`Caretekk consultation with ${doctorName(item)}`)}`,
    `DESCRIPTION:${icsText(`Reference ${reference(item)}. Join from Messages in your Caretekk account.`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

function downloadIcs(item: Appointment) {
  const url = URL.createObjectURL(new Blob([appointmentIcs(item)], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `caretekk-${reference(item)}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// ---------- building blocks ----------

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-[12px] bg-grey-100", className)} />;
}

const tileTones = {
  primary: "bg-primary-50 text-primary-500",
  warning: "bg-warning-50 text-warning-500",
  danger: "bg-danger-500/30 text-danger-500",
  info: "bg-info-100 text-primary-500",
};

function IconTile({ icon: Icon, tone }: { icon: React.ComponentType<{ className?: string }>; tone: keyof typeof tileTones }) {
  return (
    <span className={cn("flex size-[52px] shrink-0 items-center justify-center rounded-[8px]", tileTones[tone])}>
      <Icon className="size-6" />
    </span>
  );
}

function StatCard({ icon, tone, label, value, loading }: { icon: React.ComponentType<{ className?: string }>; tone: keyof typeof tileTones; label: string; value: number; loading: boolean }) {
  return (
    <div className="flex items-center gap-4 rounded-[20px] border border-grey-200 bg-white px-[29px] py-[33px]">
      <IconTile icon={icon} tone={tone} />
      <div className="grid gap-2">
        <p className="type-input-text text-grey-500">{label}</p>
        {loading ? <Skeleton className="h-7 w-10" /> : <p className="type-page-title text-black-500">{value}</p>}
      </div>
    </div>
  );
}

function Avatar({ name, doctor }: { name: string; doctor?: ProviderDoctor }) {
  return (
    <span className="relative size-[66px] shrink-0">
      {doctor?.profile_image_url ? (
        // eslint-disable-next-line @next/next/no-img-element -- provider images come from the API's own storage
        <img src={doctor.profile_image_url} alt="" className="size-[65px] rounded-full object-cover" />
      ) : (
        <span className="flex size-[65px] items-center justify-center rounded-full bg-primary-100 font-manrope text-lg font-bold text-primary-500" aria-hidden="true">
          {initials(name)}
        </span>
      )}
      <span className="absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-[8px] border-2 border-white bg-success-500 text-white">
        <CheckIcon className="size-4" />
      </span>
    </span>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid content-start gap-[5px]">
      <dt className="type-helper-text text-black-500">{label}</dt>
      <dd className="font-manrope text-sm leading-4 text-grey-400">{value}</dd>
    </div>
  );
}

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "type-card-title inline-flex min-h-10 items-center justify-center rounded-[20px] px-[23px] py-2.5 transition focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus",
        selected ? "bg-primary-500 text-white" : "bg-grey-50 text-grey-500 hover:bg-primary-50 hover:text-primary-500",
      )}
    >
      {children}
    </button>
  );
}

function FilterChip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className="type-card-title inline-flex min-h-11 items-center gap-[15px] rounded-[20px] bg-grey-50 py-2.5 pl-[18px] pr-5 text-grey-500 transition hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus"
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-6 items-center justify-center rounded-[8px] text-white",
          selected ? "bg-primary-500" : "border-[1.5px] border-grey-400",
        )}
      >
        {selected ? <CheckIcon className="size-4" /> : null}
      </span>
      {children}
    </button>
  );
}

// ---------- appointment card ----------

function AppointmentCard({
  item,
  doctor,
  paid,
  onDetails,
  onReschedule,
}: {
  item: Appointment;
  doctor?: ProviderDoctor;
  paid: string;
  onDetails: () => void;
  onReschedule: () => void;
}) {
  const name = doctorName(item);
  const pill = statusPill(item);
  const upcoming = group(item) === "upcoming";
  const unpaid = item.status === "pending_payment" || item.status === "payment_rejected";

  return (
    <article className="grid gap-3 rounded-[20px] border border-grey-200 bg-white px-5 pb-6 pt-6 sm:px-[49px] sm:pt-[31px]">
      <div className="grid gap-[34px]">
        <div className="flex flex-col-reverse items-start gap-4 sm:flex-row sm:justify-between">
          <div className="flex min-w-0 items-center gap-5 sm:gap-[29px]">
            <Avatar name={name} doctor={doctor} />
            <div className="grid min-w-0 gap-3">
              <div className="grid justify-items-start gap-[9px]">
                <h3 className="type-section-heading truncate text-black">{name}</h3>
                <Pill tone="verified" size="card">
                  Verified License
                </Pill>
              </div>
              <p className="font-manrope text-sm leading-4 text-grey-400">{doctor?.specialties?.[0]?.name || "Doctor"}</p>
            </div>
          </div>
          <Pill tone={pill.tone} size="card" className="min-w-[97px]">
            {pill.label}
          </Pill>
        </div>
        <dl className="grid grid-cols-2 gap-x-[30px] gap-y-4 sm:max-w-[680px] sm:grid-cols-4">
          <Fact label="When" value={whenLabel(item.scheduled_at)} />
          <Fact label="Type" value="Virtual consultation" />
          <Fact label="Reference" value={reference(item)} />
          <Fact label="Paid" value={paid} />
        </dl>
      </div>
      <div className="grid gap-[22px] border-t border-grey-200 pt-[22px]">
        {item.rating ? <ConsultationReviewSummary rating={item.rating} /> : null}
        {canRateAppointment(item) ? <ConsultationReviewForm appointmentId={item.id} /> : null}
        <div className="flex flex-wrap justify-end gap-3 sm:gap-[21px]">
          {upcoming && reschedulable.includes(item.status) ? (
            <Button type="button" variant="soft" size="compact" onClick={onReschedule}>
              Reschedule
            </Button>
          ) : null}
          <Button type="button" variant="soft" size="compact" onClick={onDetails}>
            Details
          </Button>
          {upcoming && unpaid ? (
            <Link href="/payments" className={buttonClassName({ size: "compact" })}>
              Complete payment
              <ArrowRightIcon className="size-6!" />
            </Link>
          ) : upcoming && active.includes(item.status) ? (
            // Consultations run in Messages; the patient marks themselves ready there.
            <Link href="/messages" className={buttonClassName({ size: "compact" })}>
              Join waiting room
              <ArrowRightIcon className="size-6!" />
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}

// ---------- dialogs ----------

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-6">
      <dt className="type-card-title text-black-500">{label}</dt>
      <dd className="type-card-title text-right text-black">{value}</dd>
    </div>
  );
}

function DetailsDialog({ item, paid, onClose, onCancel }: { item: Appointment; paid: string; onClose: () => void; onCancel: () => void }) {
  const upcoming = group(item) === "upcoming";
  return (
    <Dialog open onClose={onClose} title="Appointment details" icon={CheckIcon}>
      <div className="mt-[50px] grid gap-10">
        <div className="grid gap-2.5 sm:px-2">
          <dl className="grid gap-[30px]">
            <DetailRow label="Practitioner" value={doctorName(item)} />
            <DetailRow label="When" value={whenLabel(item.scheduled_at)} />
            <DetailRow label="Type" value="Virtual consultation" />
            <DetailRow label="Reference" value={reference(item)} />
            <DetailRow label="Status" value={statusPill(item).label} />
            <DetailRow label="Paid" value={paid} />
          </dl>
          {item.reason ? (
            <div className="mt-2.5 grid gap-2.5">
              <p className="type-card-title text-black-500">Reason for visit</p>
              <p className="type-card-title text-grey-500">{item.reason}</p>
            </div>
          ) : null}
        </div>
        {upcoming || cancellable.includes(item.status) ? (
          <div className="grid gap-3">
            {upcoming ? (
              <Button type="button" size="lg" className="w-full" onClick={() => downloadIcs(item)}>
                Add to Calendar
              </Button>
            ) : null}
            {upcoming && cancellable.includes(item.status) ? (
              <Button type="button" variant="ghost" size="compact" className="mx-auto text-danger-500! hover:bg-danger-50!" onClick={onCancel}>
                Cancel appointment
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}

function RescheduleDialog({ item, doctor, onClose }: { item: Appointment; doctor?: ProviderDoctor; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);
  const slots = useMemo(() => rescheduleSlots(item.scheduled_at, doctor?.unavailable_consultation_slots), [doctor?.unavailable_consultation_slots, item.scheduled_at]);
  const reschedule = useMutation({
    mutationFn: (scheduled_at: string) => appointmentsApi.reschedule(item.id, { scheduled_at }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["appointments"] });
      onClose();
    },
  });

  return (
    <Dialog
      open
      onClose={onClose}
      title="Reschedule Appointment"
      icon={CheckIcon}
      description={`${doctorName(item)} · currently ${whenLabel(item.scheduled_at)}. Pick a new time below.`}
    >
      <div className="mt-[53px] grid gap-[45px]">
        <div role="radiogroup" aria-label="New time" className="grid grid-cols-2 gap-x-5 gap-y-[21px] sm:mx-auto sm:grid-cols-3">
          {slots.map((slot) => (
            <Chip key={slot} selected={selected === slot} onClick={() => setSelected(slot)}>
              {slotLabel(slot)}
            </Chip>
          ))}
        </div>
        {reschedule.error ? (
          <p role="alert" className="type-body-md -mt-6 text-center text-danger-500">
            {getFriendlyErrorMessage(reschedule.error, "appointments")}
          </p>
        ) : null}
        <div className="grid gap-5 sm:grid-cols-2">
          <Button type="button" variant="secondary" size="lg" onClick={onClose}>
            Keep Current time
          </Button>
          <Button
            type="button"
            size="lg"
            disabled={!selected || reschedule.isPending}
            onClick={() => selected && reschedule.mutate(selected)}
          >
            {reschedule.isPending ? "Saving..." : "Confirm new time"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function CancelDialog({ item, onClose }: { item: Appointment; onClose: () => void }) {
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => appointmentsApi.cancel(item.id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["appointments"] }),
        queryClient.invalidateQueries({ queryKey: ["payments"] }),
      ]);
      onClose();
    },
  });

  return (
    <Dialog
      open
      onClose={onClose}
      title="Cancel Appointment?"
      icon={CancelIcon}
      iconTone="danger"
      description={`${doctorName(item)} · ${whenLabel(item.scheduled_at)}.`}
    >
      <div className="mt-[47px] grid gap-5">
        {cancel.error ? (
          <p role="alert" className="type-body-md text-center text-danger-500">
            {getFriendlyErrorMessage(cancel.error, "appointments")}
          </p>
        ) : null}
        <div className="grid gap-5 sm:grid-cols-2">
          <Button type="button" variant="secondary" size="lg" onClick={onClose}>
            Keep Appointment
          </Button>
          <Button type="button" variant="danger" size="lg" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
            {cancel.isPending ? "Cancelling..." : "Cancel Appointment"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

// ---------- page ----------

const filters: Array<{ value: "all" | Group; label: string }> = [
  { value: "all", label: "All" },
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "cancelled", label: "Cancelled" },
];

type OpenDialog = { kind: "details" | "reschedule" | "cancel"; id: number } | null;

export function PatientAppointments() {
  const searchParams = useSearchParams();
  const linked = Number(searchParams.get("appointment"));
  const [dialog, setDialog] = useState<OpenDialog>(linked > 0 ? { kind: "details", id: linked } : null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | Group>("all");

  const appointments = useQuery({
    queryKey: ["appointments", "patient", "list"],
    queryFn: () => appointmentsApi.list({ page_size: 100 }),
  });
  const payments = useQuery({
    queryKey: ["payments", "patient", "appointments"],
    queryFn: () => paymentsApi.list({ page_size: 100 }),
  });
  const doctors = useQuery({
    queryKey: ["appointments", "available-doctors"],
    queryFn: () => appointmentsApi.availableDoctors({ page_size: 50 }),
  });

  const items = useMemo(
    () => [...(appointments.data?.results ?? [])].sort((a, b) => new Date(b.scheduled_at).getTime() - new Date(a.scheduled_at).getTime()),
    [appointments.data],
  );
  const paymentList = payments.data?.results ?? [];
  const doctorFor = (item: Appointment) => doctors.data?.results.find((doctor) => doctor.id === item.doctor);
  const counts = { upcoming: 0, past: 0, cancelled: 0 };
  for (const item of items) counts[group(item)] += 1;

  const query = search.trim().toLowerCase().replace(/\s+/g, "");
  const visible = items
    .filter((item) => filter === "all" || group(item) === filter)
    .filter((item) => {
      if (!query) return true;
      return [doctorName(item), reference(item), item.reason].some((value) => value?.toLowerCase().replace(/\s+/g, "").includes(query));
    });
  // Upcoming first, soonest at the top; then everything else, newest first.
  visible.sort((a, b) => {
    const aUp = group(a) === "upcoming";
    const bUp = group(b) === "upcoming";
    if (aUp !== bUp) return aUp ? -1 : 1;
    const diff = new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime();
    return aUp ? diff : -diff;
  });

  const current = dialog ? items.find((item) => item.id === dialog.id) : undefined;
  const close = () => setDialog(null);

  const bookButton = (
    <Link href="/appointments/book" className={buttonClassName({ size: "compact", className: "w-fit" })}>
      Book Appointment
      <ArrowRightIcon className="size-6!" />
    </Link>
  );

  let body: React.ReactNode;
  if (appointments.isLoading) {
    body = (
      <div className="grid gap-[15px]" aria-busy="true" aria-label="Loading appointments">
        <Skeleton className="h-[260px] rounded-[20px]" />
        <Skeleton className="h-[260px] rounded-[20px]" />
      </div>
    );
  } else if (appointments.isError) {
    body = (
      <div className="grid justify-items-center gap-4 rounded-[20px] border border-grey-200 bg-white px-6 py-16 text-center">
        <p className="type-section-heading text-black">Appointments could not load</p>
        <p className="type-input-text max-w-md text-grey-500">{getFriendlyErrorMessage(appointments.error, "appointments")}</p>
        <Button type="button" variant="secondary" size="compact" onClick={() => appointments.refetch()}>
          Try again
        </Button>
      </div>
    );
  } else if (visible.length) {
    body = (
      <div className="grid gap-[15px]">
        {visible.map((item) => (
          <AppointmentCard
            key={item.id}
            item={item}
            doctor={doctorFor(item)}
            paid={paidLabel(item, paymentList)}
            onDetails={() => setDialog({ kind: "details", id: item.id })}
            onReschedule={() => setDialog({ kind: "reschedule", id: item.id })}
          />
        ))}
      </div>
    );
  } else {
    body = (
      <div className="rounded-[20px] border border-grey-200 bg-white px-6 py-16 text-center">
        <p className="type-section-heading text-black">No appointments match</p>
        <p className="type-input-text mt-2 text-grey-500">Try another name or reference, or choose a different filter.</p>
      </div>
    );
  }

  if (!appointments.isLoading && !appointments.isError && !items.length) {
    return (
      <div className="flex min-h-[calc(100dvh-200px)] items-center justify-center rounded-[20px] border border-grey-200 bg-white px-6 py-16 lg:mt-5 lg:min-h-[940px]">
        <div className="grid max-w-[452px] justify-items-center gap-[25px] text-center">
          <IconTile icon={CalendarIcon} tone="info" />
          <h2 className="type-page-title text-black">No Appointments Yet</h2>
          <p className="type-input-text text-grey-500">Find a verified doctor or nurse, pick a time and pay securely. Your appointments will live here.</p>
          <Link href="/appointments/book" className={buttonClassName({ size: "compact", className: "min-w-[204px]" })}>
            Find care
            <SearchIcon className="size-6!" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-[28px] lg:-mt-1">
      <div className="flex justify-end">{bookButton}</div>
      <div className="grid gap-[30px]">
        <div className="grid gap-5">
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard icon={GoogleDocsIcon} tone="primary" label="Upcoming" value={counts.upcoming} loading={appointments.isLoading} />
            <StatCard icon={CalendarIcon} tone="warning" label="Past" value={counts.past} loading={appointments.isLoading} />
            <StatCard icon={CancelIcon} tone="danger" label="Cancelled" value={counts.cancelled} loading={appointments.isLoading} />
          </div>
          <div className="grid gap-[26px] rounded-[20px] border border-grey-200 bg-white px-5 py-6 sm:px-11 sm:py-10">
            <label className="relative block max-w-[546px]">
              <span className="sr-only">Search appointments</span>
              <StarIcon className="pointer-events-none absolute left-3 top-1/2 size-6 -translate-y-1/2 text-grey-400" />
              <Input
                type="search"
                fieldSize="md"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search names or reference"
                className="min-h-[52px]! pl-12!"
              />
            </label>
            <div role="group" aria-label="Filter appointments" className="flex flex-wrap gap-2.5">
              {filters.map((option) => (
                <FilterChip key={option.value} selected={filter === option.value} onClick={() => setFilter(option.value)}>
                  {option.label}
                </FilterChip>
              ))}
            </div>
          </div>
        </div>
        {body}
      </div>

      {current && dialog?.kind === "details" ? (
        <DetailsDialog item={current} paid={paidLabel(current, paymentList)} onClose={close} onCancel={() => setDialog({ kind: "cancel", id: current.id })} />
      ) : null}
      {current && dialog?.kind === "reschedule" ? <RescheduleDialog item={current} doctor={doctorFor(current)} onClose={close} /> : null}
      {current && dialog?.kind === "cancel" ? <CancelDialog item={current} onClose={close} /> : null}
    </div>
  );
}
