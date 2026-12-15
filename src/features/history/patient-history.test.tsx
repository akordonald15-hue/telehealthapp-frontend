import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ appointments: vi.fn(), doctors: vi.fn(), homeCare: vi.fn() }));
vi.mock("@/lib/api/endpoints", () => ({
  appointmentsApi: { list: mocks.appointments, availableDoctors: mocks.doctors },
  homeCareApi: { requests: mocks.homeCare },
}));

import type { Appointment, AppointmentStatus, HomeCareRequestListItem, HomeCareRequestStatus } from "@/lib/types/backend";

import { historyItems, PatientHistory } from "./patient-history";

const page = <T,>(results: T[]) => ({ count: results.length, next: null, previous: null, results });

function appointment(id: number, status: AppointmentStatus, scheduled_at: string): Appointment {
  return {
    id,
    patient: 7,
    doctor: 3,
    doctor_profile: { id: 3, display_name: "Dami Okon" },
    scheduled_at,
    status,
    reason: "",
    notes: "",
  };
}

function visit(id: number, status: HomeCareRequestStatus, completedAt: string | null): HomeCareRequestListItem {
  return {
    id,
    booking_source: "direct",
    status,
    service: 1,
    service_name_snapshot: "Wound dressing",
    service_price_snapshot: "15000.00",
    service_zone: "eket",
    contact_name_snapshot: "",
    contact_phone_snapshot: "",
    service_address_snapshot: "",
    requested_window_start: null,
    requested_window_end: null,
    current_assignment: completedAt
      ? ({ id: 1, nurse: { id: 5, display_name: "Nurse Etim", availability_status: "online" }, care_completed_at: completedAt } as unknown as HomeCareRequestListItem["current_assignment"])
      : null,
    created_at: "2026-09-01T10:00:00Z",
    updated_at: "2026-09-30T10:00:00Z",
  };
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return render(<PatientHistory />, { wrapper });
}

beforeEach(() => {
  mocks.appointments.mockReset();
  mocks.homeCare.mockReset();
  mocks.doctors.mockReset().mockResolvedValue(page([]));
});

describe("historyItems", () => {
  it("keeps only completed consultations and visits, newest first", () => {
    const items = historyItems(
      [appointment(1, "completed", "2026-10-03T09:00:00Z"), appointment(2, "cancelled", "2026-10-10T09:00:00Z"), appointment(3, "confirmed", "2026-12-20T09:00:00Z")],
      [visit(4, "patient_confirmed", "2026-09-21T12:00:00Z"), visit(5, "care_completed", "2026-10-05T12:00:00Z"), visit(6, "in_transit", null)],
    );
    expect(items.map((item) => item.key)).toEqual(["home-care-5", "appointment-1", "home-care-4"]);
    expect(items[1]).toMatchObject({ title: "Virtual consultation", provider: "Dr. Dami Okon", href: "/appointments?appointment=1" });
    expect(items[0]).toMatchObject({ title: "Wound dressing", provider: "Nurse Etim, Home care", href: "/home-care/requests/5" });
  });
});

describe("PatientHistory", () => {
  it("lists completed care with links to each item's details", async () => {
    mocks.appointments.mockResolvedValue(page([appointment(1, "completed", "2026-10-03T09:00:00Z")]));
    mocks.homeCare.mockResolvedValue(page([visit(4, "patient_confirmed", "2026-09-21T12:00:00Z")]));
    renderPage();

    expect(await screen.findByRole("heading", { name: "Completed care" })).toBeInTheDocument();
    const rows = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText("Consultation")).toBeInTheDocument();
    expect(within(rows[0]).getByText("3 Oct 2026 · Dr. Dami Okon")).toBeInTheDocument();
    expect(within(rows[0]).getByRole("link", { name: /View details/ })).toHaveAttribute("href", "/appointments?appointment=1");
    expect(within(rows[1]).getByText("Home care")).toBeInTheDocument();
    expect(within(rows[1]).getByRole("link", { name: /View details/ })).toHaveAttribute("href", "/home-care/requests/4");
  });

  it("shows the empty state when nothing is completed yet", async () => {
    mocks.appointments.mockResolvedValue(page([appointment(1, "confirmed", "2026-12-20T09:00:00Z")]));
    mocks.homeCare.mockResolvedValue(page([]));
    renderPage();

    expect(await screen.findByRole("heading", { name: "History" })).toBeInTheDocument();
    expect(screen.getByText("No history yet")).toBeInTheDocument();
    expect(screen.getByText("Completed consultations and visits will be listed here.")).toBeInTheDocument();
  });

  it("still lists consultations when home care fails, with a retry", async () => {
    mocks.appointments.mockResolvedValue(page([appointment(1, "completed", "2026-10-03T09:00:00Z")]));
    mocks.homeCare.mockRejectedValueOnce(new Error("down")).mockResolvedValueOnce(page([visit(4, "care_completed", "2026-09-21T12:00:00Z")]));
    renderPage();

    expect(await screen.findByText("Your home care visits could not load.")).toBeInTheDocument();
    expect(screen.getByText("Virtual consultation")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Wound dressing")).toBeInTheDocument();
    expect(screen.queryByText("Your home care visits could not load.")).not.toBeInTheDocument();
  });

  it("shows an error with a retry when nothing loads", async () => {
    mocks.appointments.mockRejectedValueOnce(new Error("down")).mockResolvedValue(page([]));
    mocks.homeCare.mockRejectedValueOnce(new Error("down")).mockResolvedValue(page([]));
    renderPage();

    expect(await screen.findByText("History could not load")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("No history yet")).toBeInTheDocument();
  });
});
