import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const params = vi.hoisted(() => ({ value: new URLSearchParams() }));
vi.mock("next/navigation", () => ({ useSearchParams: () => params.value }));

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  doctors: vi.fn(),
  payments: vi.fn(),
  cancel: vi.fn(),
  reschedule: vi.fn(),
}));
vi.mock("@/lib/api/endpoints", () => ({
  appointmentsApi: { list: mocks.list, availableDoctors: mocks.doctors, cancel: mocks.cancel, reschedule: mocks.reschedule, rate: vi.fn() },
  paymentsApi: { list: mocks.payments },
}));

import type { Appointment } from "@/lib/types/backend";

import { appointmentIcs, PatientAppointments, rescheduleSlots } from "./patient-appointments";

const hour = 60 * 60_000;
const page = <T,>(results: T[]) => ({ count: results.length, next: null, previous: null, results });

function appointment(overrides: Partial<Appointment>): Appointment {
  return {
    id: 1,
    patient: 7,
    doctor: 3,
    doctor_profile: { id: 3, display_name: "Amina Bello" },
    scheduled_at: new Date(Date.now() + 26 * hour).toISOString(),
    status: "confirmed",
    reason: "Follow-up on recurring headaches",
    notes: "",
    ...overrides,
  };
}

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  params.value = new URLSearchParams();
  mocks.list.mockResolvedValue(
    page([
      appointment({ id: 48101 }),
      appointment({ id: 48102, status: "completed", scheduled_at: new Date(Date.now() - 72 * hour).toISOString(), rating: null }),
      appointment({ id: 48103, status: "cancelled", doctor_profile: { id: 4, display_name: "Dr. Tunde Ajayi" } }),
    ]),
  );
  mocks.doctors.mockResolvedValue(page([{ id: 3, display_name: "Amina Bello", specialties: [{ id: 1, name: "Consultant Physician" }], profile_image_url: null }]));
  mocks.payments.mockResolvedValue(page([{ id: 9, appointment: 48101, amount: "5500.00", currency: "NGN", status: "success" }]));
  mocks.cancel.mockResolvedValue({ detail: "ok" });
  mocks.reschedule.mockResolvedValue({ detail: "ok" });
});

afterEach(() => vi.clearAllMocks());

describe("patient appointments", () => {
  it("shows counts, cards with real reference and payment, and filters", async () => {
    render(<PatientAppointments />, { wrapper });

    const card = (await screen.findByText("CTK-48101")).closest("article")!;
    expect(within(card).getByText("Dr. Amina Bello")).toBeInTheDocument();
    expect(within(card).getByText("Consultant Physician")).toBeInTheDocument();
    expect(within(card).getByText("NGN 5,500")).toBeInTheDocument();
    expect(within(card).getByText("Upcoming")).toBeInTheDocument();
    expect(within(card).getByRole("link", { name: /join waiting room/i })).toHaveAttribute("href", "/messages");
    expect(screen.getByRole("link", { name: /book appointment/i })).toHaveAttribute("href", "/appointments/book");

    await userEvent.click(screen.getByRole("button", { name: "Cancelled" }));
    expect(screen.queryByText("CTK-48101")).not.toBeInTheDocument();
    expect(screen.getByText("CTK-48103")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "All" }));
    await userEvent.type(screen.getByRole("searchbox", { name: /search appointments/i }), "ctk-48102");
    expect(screen.getByText("CTK-48102")).toBeInTheDocument();
    expect(screen.queryByText("CTK-48101")).not.toBeInTheDocument();
  });

  it("opens details from a dashboard link and cancels from there", async () => {
    params.value = new URLSearchParams("appointment=48101");
    render(<PatientAppointments />, { wrapper });

    const details = await screen.findByRole("dialog", { name: "Appointment details" });
    expect(within(details).getByText("Follow-up on recurring headaches")).toBeInTheDocument();
    expect(within(details).getByRole("button", { name: /add to calendar/i })).toBeInTheDocument();

    await userEvent.click(within(details).getByRole("button", { name: /cancel appointment/i }));
    const confirm = screen.getByRole("dialog", { name: "Cancel Appointment?" });
    await userEvent.click(within(confirm).getByRole("button", { name: "Cancel Appointment" }));
    await waitFor(() => expect(mocks.cancel).toHaveBeenCalledWith(48101));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("reschedules to a chosen free slot", async () => {
    render(<PatientAppointments />, { wrapper });

    const card = (await screen.findByText("CTK-48101")).closest("article")!;
    await userEvent.click(within(card).getByRole("button", { name: "Reschedule" }));
    const dialog = screen.getByRole("dialog", { name: "Reschedule Appointment" });
    const confirm = within(dialog).getByRole("button", { name: /confirm new time/i });
    expect(confirm).toBeDisabled();

    const slots = within(within(dialog).getByRole("radiogroup")).getAllByRole("button");
    expect(slots).toHaveLength(6);
    await userEvent.click(slots[0]);
    await userEvent.click(confirm);
    await waitFor(() => expect(mocks.reschedule).toHaveBeenCalledWith(48101, { scheduled_at: expect.any(String) }));
  });

  it("shows the empty state with a link to booking", async () => {
    mocks.list.mockResolvedValue(page([]));
    render(<PatientAppointments />, { wrapper });

    expect(await screen.findByText("No Appointments Yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /find care/i })).toHaveAttribute("href", "/appointments/book");
  });
});

describe("rescheduleSlots", () => {
  it("offers future 8 AM - 5 PM WAT hours, skipping the current and booked times", () => {
    // 16:30 WAT on a Monday.
    const now = new Date("2026-12-07T15:30:00Z");
    const slots = rescheduleSlots("2026-12-08T08:00:00Z", ["2026-12-08T09:00:00Z"], now);
    expect(slots).toEqual([
      "2026-12-07T16:00:00.000Z", // 5 PM today
      "2026-12-08T07:00:00.000Z", // 8 AM tomorrow
      "2026-12-08T10:00:00.000Z", // 9 AM is current, 10 AM booked
      "2026-12-08T11:00:00.000Z",
      "2026-12-08T12:00:00.000Z",
      "2026-12-08T13:00:00.000Z",
    ]);
  });
});

describe("appointmentIcs", () => {
  it("builds a calendar entry in UTC with the reference", () => {
    const ics = appointmentIcs(appointment({ id: 5, scheduled_at: "2026-12-08T08:00:00Z" }));
    expect(ics).toContain("DTSTART:20261208T080000Z");
    expect(ics).toContain("DTEND:20261208T083000Z");
    expect(ics).toContain("CTK-5");
  });
});
