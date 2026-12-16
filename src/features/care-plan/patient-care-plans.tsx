"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  Button,
  buttonClassName,
  CalendarIcon,
  GoogleDocsIcon,
  HealthShieldIcon,
  Pill,
} from "@/components/ds";
import { DoctorAvatar, doctorTitle, IconTile, Skeleton, StatCard } from "@/features/patient/blocks";
import { appointmentsApi, profilesApi } from "@/lib/api/endpoints";
import { getFriendlyErrorMessage } from "@/lib/ui/error-copy";
import type { CarePlan } from "@/lib/types/backend";
import { cn } from "@/lib/utils";

// Patient care plans, built to the Figma "Care plan" and "Care plan / Read more" screens (FINAL DESIGN
// page). The API stores each plan as doctor-written text, so a few parts of the design are adapted:
// - Plans have no status, so "Active" means the follow-up date is today or later (or not set yet) and
//   "Past" means it has gone by.
// - Goals can't be ticked off or tracked, so the progress bar is left out and the checkboxes become
//   numbered steps.
// - Lifestyle advice, warning signs and referrals are shown too: they are part of the doctor's advice.

const TIME_ZONE = "Africa/Lagos";

function dateKey(value: Date | string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(value),
  );
}

/** "12 Nov", or "12 Nov 2025" outside the current year. */
function shortDate(value: string) {
  const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(value);
  const sameYear = dateKey(date).slice(0, 4) === dateKey(new Date()).slice(0, 4);
  return new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) }).format(date);
}

/** Follow-up dates are calendar days: "Today", "Tomorrow" or "12 Nov". */
function followUpLabel(value: string) {
  const diff = (Date.parse(dateKey(value)) - Date.parse(dateKey(new Date()))) / 86_400_000;
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return shortDate(value);
}

export function isActivePlan(plan: CarePlan, now = new Date()) {
  return !plan.follow_up_date || dateKey(plan.follow_up_date) >= dateKey(now);
}

/** Doctors write steps as lines, often with "-", "•" or "1." in front; each line becomes one item. */
export function planItems(text: string | null | undefined) {
  return (text ?? "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•‣▪]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
}

function planTitle(plan: CarePlan) {
  return planItems(plan.complaint_summary)[0] ?? "Care plan";
}

function startedOn(plan: CarePlan) {
  return shortDate(plan.appointment_scheduled_at ?? plan.created_at);
}

// ---------- list ----------

function PlanCard({ plan, imageUrl }: { plan: CarePlan; imageUrl?: string | null }) {
  const doctor = doctorTitle(plan.doctor_name);
  const active = isActivePlan(plan);
  const steps = planItems(plan.care_steps).length;
  const medicines = planItems(plan.medications).length;
  const summary = [steps ? `${steps} care step${steps === 1 ? "" : "s"}` : null, medicines ? `${medicines} medication${medicines === 1 ? "" : "s"}` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="grid gap-4 rounded-[20px] border border-grey-200 bg-white p-4 sm:gap-6 sm:px-11 sm:py-9">
      <div className="flex items-start gap-3 sm:gap-8">
        <DoctorAvatar name={doctor} imageUrl={imageUrl} />
        <div className="grid min-w-0 flex-1 gap-2 pt-2">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <h2 className="font-manrope text-lg font-bold leading-6 text-black-500">{doctor}</h2>
            <Pill tone={active ? "brand" : "neutral"} size="card" className="min-w-[97px]">
              {active ? "Active" : "Past"}
            </Pill>
          </div>
          <p className="type-body-sm text-grey-500">
            {planTitle(plan)} · started {startedOn(plan)}
          </p>
          {summary ? <p className="type-body-sm text-grey-400">{summary}</p> : null}
        </div>
      </div>
      <div className="flex flex-col gap-3 border-t border-grey-200 pt-4 sm:flex-row sm:gap-4 sm:pt-5 sm:items-center sm:justify-between">
        <p className="type-body-sm text-grey-500">
          {plan.follow_up_date
            ? active
              ? `Next: Follow-up with ${doctor} · ${followUpLabel(plan.follow_up_date)}`
              : `Follow-up was ${followUpLabel(plan.follow_up_date)}`
            : "No follow-up scheduled yet"}
        </p>
        <Link href={`/care-plan?plan=${plan.id}`} className={buttonClassName({ size: "compact", className: "w-full sm:w-fit" })}>
          Open Plan
          <ArrowRightIcon className="size-6!" />
        </Link>
      </div>
    </article>
  );
}

// ---------- detail ----------

// Steps are numbered rather than ticked: the API can't record which ones the patient has done.
function ItemList({ items, marker, tone = "primary" }: { items: string[]; marker: "number" | "dot"; tone?: "primary" | "warning" }) {
  const List = marker === "number" ? "ol" : "ul";
  return (
    <List className="grid gap-3 sm:gap-4">
      {items.map((item, index) => (
        <li key={`${index}-${item}`} className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className={cn(
              "mt-px flex size-6 shrink-0 items-center justify-center rounded-full font-manrope text-xs font-bold",
              tone === "warning" ? "bg-warning-100 text-warning-700" : "bg-primary-50 text-primary-500",
            )}
          >
            {marker === "number" ? index + 1 : <span className="size-1.5 rounded-full bg-current" />}
          </span>
          <span className="type-input-text text-black-500">{item}</span>
        </li>
      ))}
    </List>
  );
}

function DetailSection({ title, children, tone = "plain" }: { title: string; children: React.ReactNode; tone?: "plain" | "warning" }) {
  return (
    <section className="grid gap-3 sm:gap-5">
      <h2 className="type-section-heading text-black max-sm:text-lg! max-sm:leading-6!">{title}</h2>
      <div
        className={cn(
          "rounded-[20px] border p-4 sm:px-11 sm:py-12",
          tone === "warning" ? "border-warning-200 bg-warning-50" : "border-grey-200 bg-white",
        )}
      >
        {children}
      </div>
    </section>
  );
}

function PlanDetail({ plan }: { plan: CarePlan }) {
  const doctor = doctorTitle(plan.doctor_name);
  const steps = planItems(plan.care_steps);
  const medicines = planItems(plan.medications);
  const lifestyle = planItems(plan.lifestyle_advice);
  const warnings = planItems(plan.warning_signs);
  const referral = plan.referral_recommendation?.trim();
  const facts = [doctor, `started ${startedOn(plan)}`, plan.follow_up_date ? `Review: ${followUpLabel(plan.follow_up_date)}` : null].filter(Boolean);

  return (
    <div className="grid gap-5 sm:gap-10">
      <Link href="/care-plan" className="type-input-text flex w-fit items-center gap-2 font-medium text-primary-500 hover:underline">
        <ArrowLeftIcon className="size-5" />
        All care plans
      </Link>

      <header className="grid gap-2 rounded-[20px] border border-grey-200 bg-white p-4 sm:px-14 sm:py-12">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-manrope text-xl font-bold leading-7 text-black sm:text-2xl sm:leading-8">{planTitle(plan)}</h1>
          <Pill tone={isActivePlan(plan) ? "brand" : "neutral"} size="card">
            {isActivePlan(plan) ? "Active" : "Past"}
          </Pill>
        </div>
        <p className="type-body-sm text-grey-500">{facts.join(" · ")}</p>
      </header>

      {steps.length ? (
        <DetailSection title="Care steps">
          <ItemList items={steps} marker="number" />
        </DetailSection>
      ) : null}
      {medicines.length ? (
        <DetailSection title="Medication and reminders">
          <ItemList items={medicines} marker="dot" />
        </DetailSection>
      ) : null}
      {lifestyle.length ? (
        <DetailSection title="Lifestyle advice">
          <ItemList items={lifestyle} marker="dot" />
        </DetailSection>
      ) : null}
      {warnings.length ? (
        <DetailSection title="When to get help" tone="warning">
          <p className="type-input-text mb-5 font-medium text-warning-800">Contact a doctor straight away if you notice:</p>
          <ItemList items={warnings} marker="dot" tone="warning" />
        </DetailSection>
      ) : null}
      {referral ? (
        <DetailSection title="Referral">
          <p className="type-input-text whitespace-pre-line text-black-500">{referral}</p>
        </DetailSection>
      ) : null}
      {!steps.length && !medicines.length && !lifestyle.length && !warnings.length && !referral ? (
        <div className="rounded-[20px] border border-grey-200 bg-white px-6 py-12 text-center">
          <p className="type-input-text text-grey-500">{doctor} hasn’t added care steps to this plan yet.</p>
        </div>
      ) : null}
    </div>
  );
}

// ---------- page ----------

export function PatientCarePlans() {
  const searchParams = useSearchParams();
  const openId = Number(searchParams.get("plan"));

  const plans = useQuery({
    queryKey: ["care-plans", "patient"],
    queryFn: () => profilesApi.carePlans({ page_size: 100 }),
  });
  // The same list the appointments page loads, so doctors' photos come from the cache.
  const doctors = useQuery({
    queryKey: ["appointments", "available-doctors"],
    queryFn: () => appointmentsApi.availableDoctors({ page_size: 50 }),
  });
  const imageFor = (plan: CarePlan) => doctors.data?.results.find((doctor) => doctor.id === plan.doctor)?.profile_image_url;

  if (plans.isLoading) {
    return (
      <div className="grid gap-5" aria-busy="true" aria-label="Loading care plans">
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-[122px] rounded-[20px]" />
          <Skeleton className="h-[122px] rounded-[20px]" />
        </div>
        <Skeleton className="h-[260px] rounded-[20px]" />
      </div>
    );
  }

  if (plans.isError) {
    return (
      <div className="grid justify-items-center gap-4 rounded-[20px] border border-grey-200 bg-white px-6 py-16 text-center">
        <p className="type-section-heading text-black">Care plans could not load</p>
        <p className="type-input-text max-w-md text-grey-500">{getFriendlyErrorMessage(plans.error, "records")}</p>
        <Button type="button" variant="secondary" size="compact" onClick={() => plans.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  // Newest plan first; active plans above past ones.
  const items = [...(plans.data?.results ?? [])].sort((a, b) => {
    const activeDiff = Number(isActivePlan(b)) - Number(isActivePlan(a));
    return activeDiff || new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  if (openId > 0) {
    const plan = items.find((item) => item.id === openId);
    if (plan) return <PlanDetail plan={plan} />;
  }

  if (!items.length) {
    return (
      <div className="flex min-h-[calc(100dvh-200px)] items-center justify-center rounded-[20px] border border-grey-200 bg-white px-6 py-16 lg:mt-5 lg:min-h-[940px]">
        <div className="grid max-w-[452px] justify-items-center gap-[25px] text-center">
          <IconTile icon={HealthShieldIcon} tone="info" />
          <h2 className="type-page-title text-black">No Care Plan Yet</h2>
          <p className="type-input-text text-grey-500">
            After a consultation, your doctor writes a care plan with the steps and medication to follow. It will appear here.
          </p>
          <Link href="/appointments/book" className={buttonClassName({ size: "compact", className: "min-w-[204px]" })}>
            Book Appointment
            <ArrowRightIcon className="size-6!" />
          </Link>
        </div>
      </div>
    );
  }

  const activeCount = items.filter((plan) => isActivePlan(plan)).length;

  return (
    <div className="grid gap-4 sm:gap-[30px] lg:mt-5">
      {openId > 0 ? (
        <p role="status" className="type-input-text rounded-[12px] border border-warning-200 bg-warning-50 px-4 py-3 text-warning-800">
          That care plan isn’t available. Here are all your care plans.
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-2 sm:gap-4">
        <StatCard icon={GoogleDocsIcon} tone="primary" label="Active" value={activeCount} loading={false} compact />
        <StatCard icon={CalendarIcon} tone="warning" label="Past" value={items.length - activeCount} loading={false} compact />
      </div>
      <div className="grid gap-3 sm:gap-[15px]">
        {items.map((plan) => (
          <PlanCard key={plan.id} plan={plan} imageUrl={imageFor(plan)} />
        ))}
      </div>
    </div>
  );
}
