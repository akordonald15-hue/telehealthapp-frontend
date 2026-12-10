"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useMemo, useState } from "react";

import { ArrowRightIcon, Button, buttonClassName, Input, NavArrowRightIcon, Pill, SearchIcon } from "@/components/ds";
import { shouldHideDoctorFromPatientRecommendations, sortRecommendedDoctors } from "@/features/appointments/doctor-ranking";
import { Chip, DoctorAvatar, doctorTitle, FilterChip, Skeleton } from "@/features/patient/blocks";
import { appointmentsApi } from "@/lib/api/endpoints";
import { getFriendlyErrorMessage } from "@/lib/ui/error-copy";
import type { ProviderDoctor } from "@/lib/types/backend";
import { cn } from "@/lib/utils";

// Find care, built to the Figma "FInd care" screen (FINAL DESIGN page): search, speciality chips,
// quick filters and a paged grid of doctors. "Connect Now" opens booking with that doctor chosen.
// Adapted to what the API offers:
// - Doctors have no individual fee; consultations are priced by the server from NGN 2,000.
// - Nurses are booked through home care, so "Home Care Nurses" and "Home Visit" open that flow.
// - There is no in-clinic option, so the "In Clinic" filter is left out.

const TIME_ZONE = "Africa/Lagos";
const PAGE_SIZE = 4;
const ALL = "all";

function dateKey(value: Date | string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
}

function clock(value: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit", hour12: true })
    .format(new Date(value))
    .replace(/\s/g, "");
}

export function isAvailableToday(doctor: ProviderDoctor, now = new Date()) {
  if (doctor.availability_status === "available") return true;
  return Boolean(doctor.next_available_time && dateKey(doctor.next_available_time) === dateKey(now));
}

/** "Available now", "Today 3:30PM", "Tomorrow 9:00AM" or "Wed 11:00AM". */
export function availabilityLabel(doctor: ProviderDoctor, now = new Date()) {
  if (doctor.availability_status === "available") return "Available now";
  const next = doctor.next_available_time;
  if (!next) return "Schedule for later";
  const diff = (Date.parse(dateKey(next)) - Date.parse(dateKey(now))) / 86_400_000;
  const day =
    diff <= 0 ? "Today" : diff === 1 ? "Tomorrow" : new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, weekday: "short" }).format(new Date(next));
  return `${day} ${clock(next)}`;
}

function specialtyLabel(doctor: ProviderDoctor) {
  return doctor.specialties[0]?.name ?? "General practice";
}

function DoctorCard({ doctor }: { doctor: ProviderDoctor }) {
  const name = doctorTitle(doctor.display_name);
  const today = isAvailableToday(doctor);

  return (
    <article className="grid content-between gap-6 rounded-[20px] border border-grey-200 bg-white px-5 py-6 sm:px-8 sm:py-7">
      <div className="flex items-start gap-4 sm:gap-7">
        <DoctorAvatar name={name} imageUrl={doctor.profile_image_url} />
        <div className="grid min-w-0 flex-1 gap-2">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <h3 className="font-manrope text-lg font-bold leading-6 text-black-500">{name}</h3>
            <p className="type-input-text whitespace-nowrap text-black-500">
              <span className="text-grey-500">From </span>NGN 2,000<span className="text-grey-500"> / Consult</span>
            </p>
          </div>
          {doctor.license_no ? (
            <Pill tone="verified" bordered={false} className="w-fit">
              Verified License
            </Pill>
          ) : null}
          <p className="type-helper-text text-grey-400">{specialtyLabel(doctor)}</p>
        </div>
      </div>
      <div className="flex flex-col gap-4 border-t border-grey-200 pt-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid gap-2">
          <p className="type-helper-text flex items-center gap-2 text-grey-400">
            <span aria-hidden="true" className={cn("size-3 rounded-full", today ? "bg-success-500" : "bg-grey-300")} />
            {today ? "Available:" : "Next available:"}
          </p>
          <p className="type-input-text w-fit rounded-[8px] bg-grey-50 px-3 py-2 text-black-500">{availabilityLabel(doctor)} (Video Call)</p>
        </div>
        <Link
          href={`/appointments/book?doctor=${doctor.id}`}
          aria-label={`Connect now with ${name}`}
          className={buttonClassName({ size: "compact", className: "w-full sm:w-fit" })}
        >
          Connect Now
          <ArrowRightIcon className="size-6!" />
        </Link>
      </div>
    </article>
  );
}

function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Doctor pages" className="flex items-center gap-2">
      {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
        <button
          key={number}
          type="button"
          aria-current={number === page ? "page" : undefined}
          aria-label={`Page ${number}`}
          onClick={() => onChange(number)}
          className={cn(
            "type-input-text flex size-12 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus",
            number === page ? "bg-primary-500 text-white" : "text-primary-500 hover:bg-primary-50",
          )}
        >
          {number}
        </button>
      ))}
      <button
        type="button"
        aria-label="Next page"
        disabled={page === pages}
        onClick={() => onChange(page + 1)}
        className="flex size-12 items-center justify-center rounded-full text-primary-500 transition hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus disabled:opacity-40"
      >
        <NavArrowRightIcon className="size-6" />
      </button>
    </nav>
  );
}

export function FindCare() {
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState<string>(ALL);
  const [todayOnly, setTodayOnly] = useState(true);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [page, setPage] = useState(1);

  // The same list the booking page loads, so "Connect Now" opens with it already cached.
  const doctors = useQuery({
    queryKey: ["appointments", "available-doctors"],
    queryFn: () => appointmentsApi.availableDoctors({ page_size: 50 }),
  });
  // Same rules as the booking page: no test profiles, and no one marked unavailable, since booking can't select them.
  const all = useMemo(
    () => sortRecommendedDoctors((doctors.data?.results ?? []).filter((doctor) => !shouldHideDoctorFromPatientRecommendations(doctor))),
    [doctors.data],
  );

  // Speciality chips come from the doctors on the platform, most common first.
  const specialties = useMemo(() => {
    const counts = new Map<string, number>();
    for (const doctor of all) for (const item of doctor.specialties) counts.set(item.name, (counts.get(item.name) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name]) => name);
  }, [all]);

  const query = search.trim().toLowerCase();
  const visible = all
    .filter((doctor) => specialty === ALL || doctor.specialties.some((item) => item.name === specialty))
    .filter((doctor) => !todayOnly || isAvailableToday(doctor))
    .filter((doctor) => !verifiedOnly || Boolean(doctor.license_no))
    .filter((doctor) => !query || [doctor.display_name, ...doctor.specialties.map((item) => item.name)].some((value) => value.toLowerCase().includes(query)))
    // Available now first, then the soonest next opening.
    .sort((a, b) => {
      const now = Number(b.availability_status === "available") - Number(a.availability_status === "available");
      if (now) return now;
      const at = (doctor: ProviderDoctor) => (doctor.next_available_time ? Date.parse(doctor.next_available_time) : Number.POSITIVE_INFINITY);
      return at(a) - at(b);
    });

  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = visible.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const change = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  let results: React.ReactNode;
  if (doctors.isLoading) {
    results = (
      <div className="grid gap-4 xl:grid-cols-2" aria-busy="true" aria-label="Loading doctors">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-[252px] rounded-[20px]" />
        ))}
      </div>
    );
  } else if (doctors.isError) {
    results = (
      <div className="grid justify-items-center gap-4 rounded-[20px] border border-grey-200 bg-white px-6 py-16 text-center">
        <p className="type-section-heading text-black">Doctors could not load</p>
        <p className="type-input-text max-w-md text-grey-500">{getFriendlyErrorMessage(doctors.error, "appointments")}</p>
        <Button type="button" variant="secondary" size="compact" onClick={() => doctors.refetch()}>
          Try again
        </Button>
      </div>
    );
  } else if (!shown.length) {
    results = (
      <div className="grid justify-items-center gap-3 rounded-[20px] border border-grey-200 bg-white px-6 py-16 text-center">
        <p className="type-section-heading text-black">No doctors match</p>
        <p className="type-input-text max-w-md text-grey-500">
          {todayOnly ? "No one matching is free today. Turn off “Available Today” to book a later time." : "Try another name or speciality."}
        </p>
      </div>
    );
  } else {
    results = (
      <div className="grid gap-4 xl:grid-cols-2">
        {shown.map((doctor) => (
          <DoctorCard key={doctor.id} doctor={doctor} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-[30px] lg:mt-5">
      <section aria-label="Search and filters" className="grid gap-6 rounded-[20px] border border-grey-200 bg-white px-5 py-6 sm:px-11 sm:py-10">
        <label className="relative block max-w-[546px]">
          <span className="sr-only">Search doctors</span>
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-6 -translate-y-1/2 text-grey-400" />
          <Input
            type="search"
            fieldSize="md"
            value={search}
            onChange={(event) => change(setSearch)(event.target.value)}
            placeholder="Search name or speciality"
            className="min-h-[52px]! pl-12!"
          />
        </label>
        <div className="grid gap-3 sm:flex sm:items-start sm:gap-5">
          <p className="type-helper-text shrink-0 uppercase text-black-500 sm:mt-2.5">Specialities:</p>
          <div role="group" aria-label="Specialities" className="flex flex-wrap gap-2.5">
            <Chip selected={specialty === ALL} onClick={() => change(setSpecialty)(ALL)}>
              All Care
            </Chip>
            {specialties.map((name) => (
              <Chip key={name} selected={specialty === name} onClick={() => change(setSpecialty)(name)}>
                {name}
              </Chip>
            ))}
            <Link
              href="/home-care/book"
              className="type-card-title inline-flex min-h-10 items-center justify-center rounded-[20px] bg-grey-50 px-[23px] py-2.5 text-grey-500 transition hover:bg-primary-50 hover:text-primary-500 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus"
            >
              Home Care Nurses
            </Link>
          </div>
        </div>
        <div className="grid gap-3 border-t border-grey-200 pt-6 sm:flex sm:items-center sm:gap-5">
          <p className="type-helper-text shrink-0 uppercase text-black-500">Quick filters:</p>
          <div role="group" aria-label="Quick filters" className="flex flex-wrap gap-2.5">
            <FilterChip selected={todayOnly} onClick={() => change(setTodayOnly)(!todayOnly)}>
              Available Today
            </FilterChip>
            <FilterChip selected={verifiedOnly} onClick={() => change(setVerifiedOnly)(!verifiedOnly)}>
              Verified Only
            </FilterChip>
            <Link
              href="/home-care/book"
              className="type-card-title inline-flex min-h-11 items-center gap-2 rounded-[20px] bg-grey-50 px-5 py-2.5 text-grey-500 transition hover:bg-primary-50 hover:text-primary-500 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus"
            >
              Home Visit
              <ArrowRightIcon className="size-5" />
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="find-care-results" className="grid gap-6">
        <div className="grid gap-1">
          <h2 id="find-care-results" className="type-page-title font-semibold! text-black">
            Recommended doctors
          </h2>
          <p className="type-helper-text text-grey-400">Verified doctors you can see by video call.</p>
        </div>
        {results}
        {visible.length ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="type-body-sm text-grey-500" aria-live="polite">
              Showing {(current - 1) * PAGE_SIZE + 1}-{Math.min(current * PAGE_SIZE, visible.length)} of {visible.length}{" "}
              {visible.length === 1 ? "doctor" : "doctors"}
            </p>
            <Pagination page={current} pages={pages} onChange={setPage} />
          </div>
        ) : null}
      </section>
    </div>
  );
}
