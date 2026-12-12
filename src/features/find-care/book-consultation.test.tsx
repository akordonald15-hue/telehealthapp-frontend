import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const params = vi.hoisted(() => ({ value: new URLSearchParams() }));
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useSearchParams: () => params.value, useRouter: () => router }));

const mocks = vi.hoisted(() => ({ doctors: vi.fn(), book: vi.fn(), profile: vi.fn(), payment: vi.fn(), retry: vi.fn(), submitTransfer: vi.fn() }));
vi.mock("@/lib/api/endpoints", () => ({
  appointmentsApi: { availableDoctors: mocks.doctors, book: mocks.book },
  profilesApi: { me: mocks.profile },
  paymentsApi: { detail: mocks.payment, retry: mocks.retry, submitTransfer: mocks.submitTransfer },
}));
vi.mock("@/lib/auth/use-auth", () => ({ useCurrentUser: () => ({ data: { id: 7, role: "patient" } }) }));
// The reward picker has its own tests; here it only needs to exist.
vi.mock("@/features/referral-program/reward-selector", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/referral-program/reward-selector")>()),
  RewardSelector: () => <p>Rewards</p>,
}));

import type { PaymentInitiation, ProviderDoctor } from "@/lib/types/backend";

import { BookConsultation } from "./book-consultation";

const page = <T,>(results: T[]) => ({ count: results.length, next: null, previous: null, results });
const doctor = {
  id: 20,
  display_name: "Amina Bello",
  profile_image_url: null,
  specialties: [{ id: 1, name: "General Practice" }],
  license_no: "MDCN-1",
  availability_status: "offline",
  next_available_time: null,
  unavailable_consultation_slots: [],
  rating: null,
  active_workload: 0,
  updated_at: "2026-12-09T09:00:00Z",
} as unknown as ProviderDoctor;

function payment(overrides: Partial<PaymentInitiation>): PaymentInitiation {
  return {
    payment_id: 90,
    provider: "paystack",
    amount: "2000.00",
    currency: "NGN",
    status: "pending",
    appointment_id: 55,
    homecare_request_id: null,
    authorization_url: "https://checkout.paystack.com/abc",
    external_ref: "ref-1",
    ...overrides,
  };
}

const assign = vi.fn();

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return render(<BookConsultation />, { wrapper });
}

beforeEach(() => {
  params.value = new URLSearchParams("doctor=20");
  vi.stubGlobal("location", { origin: "https://app.caretekk.com", assign });
  window.sessionStorage.clear();
  window.localStorage.clear();
  for (const mock of [...Object.values(mocks), assign, router.push]) mock.mockReset();
  mocks.doctors.mockResolvedValue(page([doctor]));
  mocks.profile.mockResolvedValue({ profile_complete: true });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function fillDetails() {
  const firstSlot = (await screen.findByRole("group", { name: "Pick a time" })).querySelector("button[aria-pressed]") as HTMLButtonElement;
  const continueButton = screen.getByRole("button", { name: /Continue to payment/ });
  expect(continueButton).toBeDisabled();
  fireEvent.click(firstSlot);
  fireEvent.change(screen.getByLabelText("What brings you in?"), { target: { value: "Headache for three days" } });
  fireEvent.click(continueButton);
}

describe("BookConsultation", () => {
  it("books the chosen time and sends the patient to Paystack", async () => {
    mocks.book.mockResolvedValue({ appointment: { id: 55, scheduled_at: "2026-12-11T09:00:00Z" }, payment: payment({}) });
    renderPage();
    await fillDetails();

    expect(screen.getByRole("heading", { name: "Payment" })).toBeInTheDocument();
    expect(screen.queryByText(/Debit or credit card/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Continue to pay/ }));

    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://checkout.paystack.com/abc"));
    expect(mocks.book.mock.calls[0][0]).toMatchObject({
      doctor: 20,
      reason: "Headache for three days",
      callback_url: "https://app.caretekk.com/find-care/book?checkout=return",
    });
    expect(Date.parse(mocks.book.mock.calls[0][0].scheduled_at)).toBeGreaterThan(Date.now());
    expect(JSON.parse(window.sessionStorage.getItem("caretekk:find-care:checkout")!)).toMatchObject({ appointmentId: 55, paymentId: 90, doctorId: 20 });
  });

  it("asks before paying a changed price", async () => {
    mocks.book.mockResolvedValue({
      appointment: { id: 55, scheduled_at: "2026-12-11T09:00:00Z" },
      payment: payment({ repriced: true, pricing: { service_value: "2500.00", discount: "0.00", amount_due: "2500.00", currency: "NGN", reward_applied: false } } as Partial<PaymentInitiation>),
    });
    renderPage();
    await fillDetails();
    fireEvent.click(screen.getByRole("button", { name: /Continue to pay/ }));

    await waitFor(() => expect(mocks.book).toHaveBeenCalled());
    expect((await screen.findAllByText(/2,500/)).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /Continue to pay/ })).not.toBeInTheDocument();
    expect(assign).not.toHaveBeenCalled();
  });

  it("shows bank transfer details when the server chooses a transfer", async () => {
    mocks.book.mockResolvedValue({
      appointment: { id: 55, scheduled_at: "2026-12-11T09:00:00Z" },
      payment: payment({
        provider: "bank_transfer",
        status: "awaiting_transfer",
        authorization_url: null,
        bank_transfer: { bank_name: "Test Bank", account_name: "Caretekk", account_number: "0123456789", instructions: "", reference: "CTK-55" },
      }),
    });
    mocks.payment.mockResolvedValue({ status: "awaiting_transfer" });
    renderPage();
    await fillDetails();
    fireEvent.click(screen.getByRole("button", { name: /Continue to pay/ }));

    expect(await screen.findByText("0123456789")).toBeInTheDocument();
    expect(assign).not.toHaveBeenCalled();
  });

  it("confirms the booking when Paystack sends the patient back after paying", async () => {
    window.sessionStorage.setItem(
      "caretekk:find-care:checkout",
      JSON.stringify({ appointmentId: 55, paymentId: 90, doctorId: 20, doctorName: "Dr. Amina Bello", scheduledAt: "2026-12-11T09:00:00Z", savedAt: Date.now() }),
    );
    params.value = new URLSearchParams("checkout=return&reference=ref-1");
    mocks.payment.mockResolvedValue({ status: "success" });
    renderPage();

    const dialog = await screen.findByRole("dialog", { name: "Booking Confirmed" });
    expect(dialog).toHaveTextContent("Reference CTK-55");
    expect(screen.getByRole("link", { name: "Join waiting room" })).toHaveAttribute("href", "/messages");
    expect(screen.getByRole("link", { name: "View in my care" })).toHaveAttribute("href", "/appointments");
  });

  it("offers to try again when the payment failed", async () => {
    window.sessionStorage.setItem(
      "caretekk:find-care:checkout",
      JSON.stringify({ appointmentId: 55, paymentId: 90, doctorId: 20, doctorName: "Dr. Amina Bello", scheduledAt: "2026-12-11T09:00:00Z", savedAt: Date.now() }),
    );
    params.value = new URLSearchParams("checkout=return");
    mocks.payment.mockResolvedValue({ status: "failed" });
    mocks.retry.mockResolvedValue(payment({ authorization_url: "https://checkout.paystack.com/retry" }));
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://checkout.paystack.com/retry"));
  });

  it("asks for a complete profile before booking", async () => {
    mocks.profile.mockResolvedValue({ profile_complete: false });
    renderPage();
    expect(await screen.findByText("Complete your profile to book")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Update profile" })).toHaveAttribute("href", "/profile");
  });

  it("explains when the doctor can no longer be booked", async () => {
    params.value = new URLSearchParams("doctor=999");
    renderPage();
    expect(await screen.findByText("This doctor can’t be booked right now")).toBeInTheDocument();
  });
});
