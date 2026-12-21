import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const params = vi.hoisted(() => ({ value: new URLSearchParams() }));
vi.mock("next/navigation", () => ({ useSearchParams: () => params.value }));

const mocks = vi.hoisted(() => ({ carePlans: vi.fn(), doctors: vi.fn() }));
vi.mock("@/lib/api/endpoints", () => ({
  profilesApi: { carePlans: mocks.carePlans },
  appointmentsApi: { availableDoctors: mocks.doctors },
}));

import type { CarePlan } from "@/lib/types/backend";

import { isActivePlan, PatientCarePlans, planItems } from "./patient-care-plans";

const day = 86_400_000;
// Dates as the app sees them: in Lagos time, not UTC (they differ between 11pm and midnight UTC).
const isoDate = (offsetDays: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(Date.now() + offsetDays * day),
  );
const page = <T,>(results: T[]) => ({ count: results.length, next: null, previous: null, results });

function plan(overrides: Partial<CarePlan>): CarePlan {
  return {
    id: 1,
    patient: 7,
    doctor: 3,
    doctor_name: "Amina Bello",
    appointment: 10,
    appointment_scheduled_at: null,
    complaint_summary: "Recurring headache management",
    assessment_note: "",
    care_steps: "- Drink 2 liters of water daily\n- Sleep before 11 PM on weekdays",
    medications: "1. Paracetamol 500mg when needed",
    lifestyle_advice: "",
    referral_recommendation: "",
    follow_up_date: isoDate(3),
    warning_signs: "",
    created_at: new Date(Date.now() - 2 * day).toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return render(<PatientCarePlans />, { wrapper });
}

beforeEach(() => {
  params.value = new URLSearchParams();
  mocks.carePlans.mockReset();
  mocks.doctors.mockReset().mockResolvedValue(page([]));
});

describe("planItems", () => {
  it("turns doctor-written lines into items without their bullets or numbers", () => {
    expect(planItems("- Rest\n• Fluids\n\n2) Return if worse\n  3. Walk daily  ")).toEqual(["Rest", "Fluids", "Return if worse", "Walk daily"]);
    expect(planItems("")).toEqual([]);
    expect(planItems(null)).toEqual([]);
  });
});

describe("isActivePlan", () => {
  it("is active until the follow-up date has passed, and when none is set", () => {
    expect(isActivePlan(plan({ follow_up_date: isoDate(0) }))).toBe(true);
    expect(isActivePlan(plan({ follow_up_date: null }))).toBe(true);
    expect(isActivePlan(plan({ follow_up_date: isoDate(-5) }))).toBe(false);
  });
});

describe("PatientCarePlans", () => {
  it("counts active and past plans and lists each one", async () => {
    mocks.carePlans.mockResolvedValue(
      page([plan({ id: 1 }), plan({ id: 2, doctor_name: "Dr. Effiong Etim", complaint_summary: "Blood pressure", follow_up_date: isoDate(-10) })]),
    );
    renderPage();

    const active = (await screen.findByText("Active", { selector: "p" })).parentElement!;
    expect(within(active).getByText("1")).toBeInTheDocument();
    const past = screen.getByText("Past", { selector: "p" }).parentElement!;
    expect(within(past).getByText("1")).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "Dr. Amina Bello" })).toBeInTheDocument();
    expect(screen.getAllByText("2 care steps · 1 medication")).toHaveLength(2);
    expect(screen.getByText(/Next: Follow-up with Dr. Amina Bello/)).toBeInTheDocument();
    expect(screen.getByText(/Follow-up was/)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Open Plan/ })[0]).toHaveAttribute("href", "/care-plan?plan=1");
  });

  it("opens a plan's steps, medication and warning signs from the link", async () => {
    params.value = new URLSearchParams("plan=1");
    mocks.carePlans.mockResolvedValue(page([plan({ warning_signs: "Sudden severe headache" })]));
    renderPage();

    expect(await screen.findByRole("heading", { level: 1, name: "Recurring headache management" })).toBeInTheDocument();
    expect(screen.getByText("Drink 2 liters of water daily")).toBeInTheDocument();
    expect(screen.getByText("Paracetamol 500mg when needed")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "When to get help" })).toBeInTheDocument();
    expect(screen.getByText("Sudden severe headache")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /All care plans/ })).toHaveAttribute("href", "/care-plan");
  });

  it("falls back to the list when the linked plan isn't there", async () => {
    params.value = new URLSearchParams("plan=99");
    mocks.carePlans.mockResolvedValue(page([plan({})]));
    renderPage();

    expect(await screen.findByText(/That care plan isn’t available/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Dr. Amina Bello" })).toBeInTheDocument();
  });

  it("shows the empty state with a way to book", async () => {
    mocks.carePlans.mockResolvedValue(page([]));
    renderPage();

    expect(await screen.findByRole("heading", { name: "No Care Plan Yet" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Book Appointment/ })).toHaveAttribute("href", "/appointments/book");
  });
});
