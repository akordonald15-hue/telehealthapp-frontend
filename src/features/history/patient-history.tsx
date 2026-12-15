"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { Button, buttonClassName, GoogleDocsIcon, Pill } from "@/components/ds";
import { doctorTitle, IconTile, Skeleton } from "@/features/patient/blocks";
import { appointmentsApi, homeCareApi } from "@/lib/api/endpoints";
import { getFriendlyErrorMessage } from "@/lib/ui/error-copy";
import type { Appointment, HomeCareRequestListItem, HomeCareRequestStatus, ProviderDoctor } from "@/lib/types/backend";

// Patient history, built to the Figma "History" screens (filled and empty): the patient's completed
// care, i.e. finished consultations and home care visits. Each row opens the existing detail view:
// the appointment details dialog on /appointments, or the home care request page. The design's family
// labels ("Mrs. Ima Johnson (mother)") and record categories have no backend, so rows are tagged only
// with what they are: a consultation or a home care visit.

const TIME_ZONE = "Africa/Lagos";
const completedHomeCare: HomeCareRequestStatus[] = ["care_completed", "patient_confirmed"];

/** "3 Oct 2026" */
function historyDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

export type HistoryItem = {
  key: string;
  kind: "consultation" | "home-care";
  title: string;
  date: string;
  provider: string;
  href: string;
};

export function consultationItem(item: Appointment, doctors: ProviderDoctor[] = []): HistoryItem {
  const provider = doctors.find((doctor) => doctor.id === item.doctor);
  const specialty = provider?.specialties?.[0]?.name;
  return {
    key: `appointment-${item.id}`,
    kind: "consultation",
    title: "Virtual consultation",
    date: item.scheduled_at,
    provider: [doctorTitle(item.doctor_profile?.display_name || provider?.display_name), specialty].filter(Boolean).join(", "),
    href: `/appointments?appointment=${item.id}`,
  };
}

export function homeCareItem(item: HomeCareRequestListItem): HistoryItem {
  const assignment = item.current_assignment;
  const nurse = assignment?.nurse?.display_name?.trim();
  return {
    key: `home-care-${item.id}`,
    kind: "home-care",
    title: item.service_name_snapshot?.trim() || "Home care visit",
    date: assignment?.care_completed_at || item.requested_window_start || item.updated_at,
    provider: nurse ? `${nurse}, Home care` : "Caretekk nursing team",
    href: `/home-care/requests/${item.id}`,
  };
}

/** Completed consultations and home care visits, newest first. */
export function historyItems(appointments: Appointment[], requests: HomeCareRequestListItem[], doctors: ProviderDoctor[] = []) {
  return [
    ...appointments.filter((item) => item.status === "completed").map((item) => consultationItem(item, doctors)),
    ...requests.filter((item) => completedHomeCare.includes(item.status)).map(homeCareItem),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

function HistoryRow({ item }: { item: HistoryItem }) {
  return (
    <li className="flex flex-col gap-3 border-b border-grey-200 py-5 first:pt-0 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 gap-[9px]">
        <IconTile icon={GoogleDocsIcon} tone="primary" />
        <div className="grid min-w-0 content-center gap-1">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <h3 className="type-body-giant text-black-500">{item.title}</h3>
            <Pill tone="warning">{item.kind === "consultation" ? "Consultation" : "Home care"}</Pill>
          </div>
          <p className="type-body-md text-grey-500">
            {historyDate(item.date)} · {item.provider}
          </p>
        </div>
      </div>
      <Link
        href={item.href}
        aria-label={`View details: ${item.title}, ${historyDate(item.date)}`}
        className={buttonClassName({ variant: "neutral", size: "compact", className: "shrink-0 self-start sm:ml-4 sm:self-center" })}
      >
        View details
      </Link>
    </li>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby="history-title" className="overflow-hidden rounded-[20px] border border-grey-200 bg-white lg:mt-5">
      <div className="flex min-h-[72px] items-center border-b border-grey-200 bg-primary-50 px-5 py-4 sm:px-6">
        <h2 id="history-title" className="type-page-title text-black">
          {title}
        </h2>
      </div>
      <div className="px-5 py-6 sm:px-6 sm:pt-8">{children}</div>
    </section>
  );
}

export function PatientHistory() {
  const appointments = useQuery({
    queryKey: ["appointments", "patient", "list"],
    queryFn: () => appointmentsApi.list({ page_size: 100 }),
  });
  const homeCare = useQuery({
    queryKey: ["home-care", "requests", "patient", "history"],
    queryFn: () => homeCareApi.requests({ page_size: 100 }),
  });
  // Cached from the appointments page; adds each doctor's specialty when it's there.
  const doctors = useQuery({
    queryKey: ["appointments", "available-doctors"],
    queryFn: () => appointmentsApi.availableDoctors({ page_size: 50 }),
  });

  if (appointments.isLoading || homeCare.isLoading) {
    return (
      <div className="grid gap-3 lg:mt-5" aria-busy="true" aria-label="Loading history">
        <Skeleton className="h-[110px] rounded-[20px]" />
        <Skeleton className="h-[110px] rounded-[20px]" />
        <Skeleton className="h-[110px] rounded-[20px]" />
      </div>
    );
  }

  if (appointments.isError && homeCare.isError) {
    return (
      <div className="grid justify-items-center gap-4 rounded-[20px] border border-grey-200 bg-white px-6 py-16 text-center lg:mt-5">
        <p className="type-section-heading text-black">History could not load</p>
        <p className="type-input-text max-w-md text-grey-500">{getFriendlyErrorMessage(appointments.error, "appointments")}</p>
        <Button
          type="button"
          variant="secondary"
          size="compact"
          onClick={() => {
            void appointments.refetch();
            void homeCare.refetch();
          }}
        >
          Try again
        </Button>
      </div>
    );
  }

  const items = historyItems(appointments.data?.results ?? [], homeCare.data?.results ?? [], doctors.data?.results ?? []);
  // One source failing shouldn't hide the other: say which part is missing and offer a retry.
  const failed = appointments.isError ? appointments : homeCare.isError ? homeCare : null;
  const warning = failed ? (
    <div role="alert" className="mb-5 flex flex-col gap-3 rounded-[12px] border border-warning-200 bg-warning-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="type-input-text text-warning-800">
        {appointments.isError ? "Your consultations could not load." : "Your home care visits could not load."}
      </p>
      <Button type="button" variant="secondary" size="compact" className="shrink-0" onClick={() => failed.refetch()}>
        Try again
      </Button>
    </div>
  ) : null;

  if (!items.length) {
    return (
      <Panel title="History">
        {warning}
        <div className="grid justify-items-center gap-4 rounded-[20px] border border-grey-200 px-6 py-8 text-center">
          <IconTile icon={GoogleDocsIcon} tone="primary" />
          <p className="type-body-giant text-black-500">No history yet</p>
          <p className="type-input-text max-w-[300px] text-grey-500">Completed consultations and visits will be listed here.</p>
        </div>
      </Panel>
    );
  }

  return (
    <Panel title="Completed care">
      {warning}
      <ul className="grid">
        {items.map((item) => (
          <HistoryRow key={item.key} item={item} />
        ))}
      </ul>
    </Panel>
  );
}
