import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ doctors: vi.fn() }));
vi.mock("@/lib/api/endpoints", () => ({ appointmentsApi: { availableDoctors: mocks.doctors } }));

import type { ProviderDoctor } from "@/lib/types/backend";

import { availabilityLabel, FindCare, isAvailableToday } from "./find-care";

const page = <T,>(results: T[]) => ({ count: results.length, next: null, previous: null, results });
// 10:00 in Lagos on Wednesday 9 December 2026.
const now = new Date("2026-12-09T09:00:00Z");

function doctor(overrides: Partial<ProviderDoctor>): ProviderDoctor {
  return {
    id: 20,
    display_name: "Amina Bello",
    profile_image_url: null,
    specialties: [{ id: 1, name: "General Practice" }],
    license_no: "MDCN-1",
    availability_status: "available",
    next_available_time: null,
    rating: null,
    active_workload: 0,
    updated_at: now.toISOString(),
    ...overrides,
  } as ProviderDoctor;
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return render(<FindCare />, { wrapper });
}

beforeEach(() => {
  mocks.doctors.mockReset();
});

describe("availability", () => {
  it("labels doctors by when they can next consult, in Lagos time", () => {
    expect(availabilityLabel(doctor({}), now)).toBe("Available now");
    expect(availabilityLabel(doctor({ availability_status: "busy", next_available_time: "2026-12-09T14:30:00Z" }), now)).toBe("Today 3:30PM");
    expect(availabilityLabel(doctor({ availability_status: "offline", next_available_time: "2026-12-10T08:00:00Z" }), now)).toBe("Tomorrow 9:00AM");
    expect(availabilityLabel(doctor({ availability_status: "offline", next_available_time: "2026-12-12T10:00:00Z" }), now)).toBe("Sat 11:00AM");
    expect(availabilityLabel(doctor({ availability_status: "offline" }), now)).toBe("Schedule for later");
  });

  it("counts a doctor as available today when free now or opening later today", () => {
    expect(isAvailableToday(doctor({}), now)).toBe(true);
    expect(isAvailableToday(doctor({ availability_status: "busy", next_available_time: "2026-12-09T20:00:00Z" }), now)).toBe(true);
    // 23:30 UTC on the 9th is already the 10th in Lagos.
    expect(isAvailableToday(doctor({ availability_status: "busy", next_available_time: "2026-12-09T23:30:00Z" }), now)).toBe(false);
  });
});

describe("FindCare", () => {
  it("lists doctors with a Connect Now link into booking, hiding test and unavailable profiles", async () => {
    mocks.doctors.mockResolvedValue(
      page([
        doctor({ id: 20 }),
        doctor({ id: 21, display_name: "Test Doctor" }),
        doctor({ id: 22, display_name: "Kunle Ade", availability_status: "unavailable" }),
      ]),
    );
    renderPage();

    const link = await screen.findByRole("link", { name: "Connect now with Dr. Amina Bello" });
    expect(link).toHaveAttribute("href", "/appointments/book?doctor=20");
    expect(screen.queryByText(/Test Doctor/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Kunle Ade/)).not.toBeInTheDocument();
    expect(screen.getByText("Showing 1-1 of 1 doctor")).toBeInTheDocument();
  });

  it("filters by speciality, verification, search and availability", async () => {
    mocks.doctors.mockResolvedValue(
      page([
        doctor({ id: 20 }),
        doctor({ id: 23, display_name: "Ngozi Eze", specialties: [{ id: 2, name: "Paediatrics" }], license_no: "" }),
        doctor({ id: 24, display_name: "Femi Ola", availability_status: "offline", next_available_time: "2099-01-01T09:00:00Z" }),
      ]),
    );
    renderPage();
    await screen.findByText("Dr. Amina Bello");

    // "Available Today" is on by default, so the doctor free in 2099 only shows once it is off.
    expect(screen.queryByText("Dr. Femi Ola")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Available Today/ }));
    expect(screen.getByText("Dr. Femi Ola")).toBeInTheDocument();

    const specialities = screen.getByRole("group", { name: "Specialities" });
    fireEvent.click(within(specialities).getByRole("button", { name: "Paediatrics" }));
    expect(screen.getByText("Dr. Ngozi Eze")).toBeInTheDocument();
    expect(screen.queryByText("Dr. Amina Bello")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Verified Only/ }));
    expect(screen.getByText("No doctors match")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Verified Only/ }));
    fireEvent.click(within(specialities).getByRole("button", { name: "All Care" }));
    fireEvent.change(screen.getByRole("searchbox", { name: "Search doctors" }), { target: { value: "femi" } });
    expect(screen.getByText("Dr. Femi Ola")).toBeInTheDocument();
    expect(screen.queryByText("Dr. Amina Bello")).not.toBeInTheDocument();
  });

  it("pages through doctors four at a time", async () => {
    mocks.doctors.mockResolvedValue(page(Array.from({ length: 6 }, (_, index) => doctor({ id: 30 + index, display_name: `Doctor ${index + 1}` }))));
    renderPage();
    await screen.findByText("Showing 1-4 of 6 doctors");

    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByText("Showing 5-6 of 6 doctors")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
  });

  it("offers a retry when doctors fail to load", async () => {
    mocks.doctors.mockRejectedValue(new Error("down"));
    renderPage();
    expect(await screen.findByText("Doctors could not load")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
