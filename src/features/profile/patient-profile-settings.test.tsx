import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const routerMock = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => routerMock }));

const mocks = vi.hoisted(() => ({
  profile: vi.fn(),
  updateProfile: vi.fn(),
  updateMe: vi.fn(),
  logout: vi.fn(),
}));
vi.mock("@/lib/api/endpoints", () => ({
  profilesApi: { me: mocks.profile, updateMe: mocks.updateProfile },
  authApi: { updateMe: mocks.updateMe },
}));
vi.mock("@/lib/auth/use-auth", () => ({ useLogout: () => ({ mutate: mocks.logout, isPending: false }) }));

import type { User } from "@/lib/types/backend";

import { PatientProfileSettings } from "./patient-profile-settings";

const user = { id: 7, email: "david@caretekk.test", phone: "08054492483", full_name: "David Johnson", role: "patient", must_change_password: false } as User;

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  window.localStorage.clear();
  mocks.profile.mockResolvedValue({ id: 1, dob: null, gender: "male", state: "Akwa Ibom", lga: "Eket", address: "", profile_complete: true });
  mocks.updateMe.mockResolvedValue(user);
  mocks.updateProfile.mockResolvedValue({ id: 1, profile_complete: true });
});

afterEach(() => vi.clearAllMocks());

describe("patient Profile & Settings", () => {
  it("shows the patient's details and the six Figma shortcuts", async () => {
    render(<PatientProfileSettings user={user} />, { wrapper });

    expect(await screen.findByText("Eket, Akwa Ibom")).toBeInTheDocument();
    const shortcuts = within(screen.getByRole("region", { name: "Profile Shortcuts" }));
    expect(shortcuts.getByRole("link", { name: /medical records/i })).toHaveAttribute("href", "/records");
    expect(shortcuts.getByRole("link", { name: /care plan/i })).toHaveAttribute("href", "/care-plan");
    expect(shortcuts.getByRole("link", { name: /^referrals/i })).toHaveAttribute("href", "/referrals");
    expect(shortcuts.getByRole("link", { name: /refer & earn/i })).toHaveAttribute("href", "/refer");
    expect(shortcuts.getByRole("link", { name: /settings/i })).toHaveAttribute("href", "#account-details");

    await userEvent.click(shortcuts.getByRole("button", { name: /logout/i }));
    expect(mocks.logout).toHaveBeenCalled();
  });

  it("saves account details and profile information separately", async () => {
    render(<PatientProfileSettings user={user} />, { wrapper });

    const phone = screen.getByLabelText(/phone number/i);
    await userEvent.clear(phone);
    await userEvent.type(phone, "08011112222");
    await userEvent.click(screen.getByRole("button", { name: /save details/i }));
    await waitFor(() => expect(mocks.updateMe).toHaveBeenCalledWith({ full_name: "David Johnson", phone: "08011112222" }));
    expect(await screen.findByText(/your details have been saved/i)).toBeInTheDocument();

    await userEvent.type(await screen.findByLabelText(/^address/i), "12 Hospital Road");
    await userEvent.click(screen.getByRole("button", { name: /save profile/i }));
    await waitFor(() => expect(mocks.updateProfile).toHaveBeenCalledWith({ address: "12 Hospital Road" }));
  });

  it("keeps email read-only and lets Cancel discard unsaved profile changes", async () => {
    render(<PatientProfileSettings user={user} />, { wrapper });

    expect(screen.getByLabelText(/email address/i)).toHaveAttribute("readonly");
    const cancel = screen.getByRole("button", { name: /cancel/i });
    expect(cancel).toBeDisabled();

    const address = await screen.findByLabelText(/^address/i);
    await userEvent.type(address, "Somewhere");
    expect(cancel).toBeEnabled();
    await userEvent.click(cancel);
    expect(address).toHaveValue("");
  });
});
