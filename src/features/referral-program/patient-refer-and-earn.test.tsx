import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/client";
import type { MyReferral, MyReferralCode, MyReferralReward } from "@/lib/types/backend";

const mocks = vi.hoisted(() => ({
  me: vi.fn(),
  referrals: vi.fn(),
  rewards: vi.fn(),
  previewReward: vi.fn(),
  user: { value: { role: "patient" } as { role: string } | undefined },
}));

vi.mock("@/lib/api/endpoints", () => ({
  referralProgramApi: { me: mocks.me, referrals: mocks.referrals, rewards: mocks.rewards, previewReward: mocks.previewReward },
}));
vi.mock("@/lib/auth/use-auth", () => ({ useCurrentUser: () => ({ data: mocks.user.value }) }));

import { PatientReferAndEarn } from "./patient-refer-and-earn";
import { ReferralProgramClient } from "./referral-program-client";

const CODE: MyReferralCode = {
  code: "DONALD7K3Q",
  is_active: true,
  share_url: "https://caretekk.com/r/DONALD7K3Q",
  share_text: "Use my code DONALD7K3Q when you book: https://caretekk.com/r/DONALD7K3Q",
  programme: {
    reward_type: "fixed_amount",
    reward_value: "2000.00",
    max_reward_amount: null,
    reward_expiry_days: 60,
    min_qualifying_paid_amount: "1000.00",
    qualification_hold_days: 7,
    qualifying_service_types: ["appointment", "homecare"],
  },
};

function reward(overrides: Partial<MyReferralReward> = {}): MyReferralReward {
  return {
    public_id: "r-1",
    status: "issued",
    reward_type: "fixed_amount",
    reward_value: "2000.00",
    max_reward_amount: null,
    applicable_services: ["appointment", "homecare"],
    issued_at: "2026-09-24T10:00:00Z",
    expires_at: "2026-11-23T10:00:00Z",
    used_at: null,
    is_redeemable: true,
    ...overrides,
  };
}

function referral(overrides: Partial<MyReferral> = {}): MyReferral {
  return {
    public_id: "ref-1",
    status: "pending",
    attached_at: "2026-09-20T10:00:00Z",
    qualifies_at: null,
    qualified_at: null,
    reward: null,
    ...overrides,
  };
}

const page = <T,>(results: T[], count = results.length) => ({ count, next: null, previous: null, results });

function renderPage(ui: ReactNode = <PatientReferAndEarn />) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  mocks.user.value = { role: "patient" };
  mocks.me.mockResolvedValue(CODE);
  mocks.referrals.mockResolvedValue(page([]));
  mocks.rewards.mockResolvedValue(page([]));
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("Patient Refer and Earn", () => {
  it("builds the headline and terms from the programme the server returned", async () => {
    renderPage();

    expect(await screen.findByRole("heading", { name: "Invite a friend, get ₦2,000 off" })).toBeInTheDocument();
    expect(screen.getByTestId("referral-code")).toHaveTextContent("DONALD7K3Q");
    expect(screen.getByText(/at least ₦1,000/)).toBeInTheDocument();
    expect(screen.getByText(/7 days after their service/)).toBeInTheDocument();
    expect(screen.getByText(/lasts 60 days/)).toBeInTheDocument();
  });

  it("uses the percentage and cap when the programme is a percent discount", async () => {
    mocks.me.mockResolvedValue({
      ...CODE,
      programme: { ...CODE.programme!, reward_type: "percent", reward_value: "25.00", max_reward_amount: "3000.00" },
    });
    renderPage();

    expect(await screen.findByRole("heading", { name: "Invite a friend, get 25% off" })).toBeInTheDocument();
    expect(screen.getByText(/Maximum discount ₦3,000/)).toBeInTheDocument();
  });

  it("falls back to neutral copy when no programme terms come back", async () => {
    mocks.me.mockResolvedValue({ ...CODE, programme: null });
    renderPage();

    expect(await screen.findByRole("heading", { name: "Invite friends to Caretekk" })).toBeInTheDocument();
    expect(screen.queryByText(/₦/)).not.toBeInTheDocument();
  });

  it("copies the code and the link, and links to WhatsApp", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    renderPage();

    await user.click(await screen.findByRole("button", { name: "Copy code" }));
    expect(writeText).toHaveBeenCalledWith("DONALD7K3Q");
    expect(await screen.findByRole("button", { name: "Code copied" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /copy link/i }));
    expect(writeText).toHaveBeenCalledWith("https://caretekk.com/r/DONALD7K3Q");

    const whatsapp = screen.getByRole("link", { name: /share on whatsapp/i });
    expect(whatsapp).toHaveAttribute("href", expect.stringContaining("https://wa.me/?text="));
    expect(whatsapp).toHaveAttribute("href", expect.stringContaining("DONALD7K3Q"));
  });

  it("offers native share only where the browser supports it", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    try {
      const user = userEvent.setup();
      renderPage();
      await user.click(await screen.findByRole("button", { name: "Share" }));
      expect(share).toHaveBeenCalledWith({ title: "Caretekk", text: CODE.share_text, url: CODE.share_url });
    } finally {
      // @ts-expect-error -- removing the test double
      delete navigator.share;
    }
  });

  it("shows server counts in the stat cards, with no wallet or money totals", async () => {
    mocks.referrals.mockResolvedValue(page([referral()], 4));
    mocks.rewards.mockImplementation((query?: { redeemable?: string }) =>
      Promise.resolve(query?.redeemable ? page([reward()], 1) : page([reward(), reward({ public_id: "r-2", status: "used", is_redeemable: false })], 2)),
    );
    renderPage();

    const invited = (await screen.findByText("Friends invited")).parentElement!;
    await waitFor(() => expect(invited).toHaveTextContent("4"));
    expect(screen.getByText("Rewards earned").parentElement).toHaveTextContent("2");
    expect(screen.getByText("Ready to use").parentElement).toHaveTextContent("1");
    expect(screen.queryByText(/wallet/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/total earned/i)).not.toBeInTheDocument();
  });

  it("explains there are no rewards yet, without any wallet action", async () => {
    renderPage();

    expect(await screen.findByText("No rewards to claim yet")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /move to wallet/i })).not.toBeInTheDocument();
  });

  it("lists rewards with their server values and how to use them at checkout", async () => {
    mocks.rewards.mockResolvedValue(page([reward(), reward({ public_id: "r-2", status: "reserved", is_redeemable: false })]));
    renderPage();

    const rewards = await screen.findByRole("region", { name: "Your rewards" });
    expect(within(rewards).getAllByText("₦2,000 off")).toHaveLength(2);
    expect(within(rewards).getByText("Available")).toBeInTheDocument();
    expect(within(rewards).getByText(/Cancel that booking if you want to release the reward/)).toBeInTheDocument();
    expect(within(rewards).getByText(/at checkout/)).toBeInTheDocument();
    expect(within(rewards).getByRole("link", { name: /book and use a reward/i })).toHaveAttribute("href", "/find-care");
  });

  it("maps referral statuses onto the filter chips and pills, anonymously", async () => {
    const user = userEvent.setup();
    mocks.referrals.mockResolvedValue(
      page([
        referral({ public_id: "a", status: "pending" }),
        referral({ public_id: "b", status: "successful", reward: { public_id: "r-1", status: "issued", expires_at: "2026-11-23T10:00:00Z" } }),
        referral({ public_id: "c", status: "successful", reward: { public_id: "r-2", status: "used", expires_at: "2026-11-23T10:00:00Z" } }),
        referral({ public_id: "d", status: "qualifying" }),
        referral({ public_id: "e", status: "not_qualified" }),
      ]),
    );
    mocks.rewards.mockResolvedValue(page([reward()]));
    const { container } = renderPage();

    const list = await screen.findByRole("region", { name: "Your Referrals" });
    await waitFor(() => expect(within(list).getAllByText("A friend joined")).toHaveLength(5));
    expect(within(list).getByText("Signed up", { selector: "span" })).toBeInTheDocument();
    expect(within(list).getByText("Rewarded", { selector: "span" })).toBeInTheDocument();
    expect(within(list).getByText("Claimed")).toBeInTheDocument();
    expect(within(list).getByText("Not qualified")).toBeInTheDocument();
    // The reward's value is the server's, joined by id.
    expect(within(list).getByText("₦2,000 off")).toBeInTheDocument();
    // There is no "Invited" state in the API, so there is no chip for it, and no remind action.
    expect(within(list).queryByRole("button", { name: "Invited" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /remind/i })).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/@|\+234|payment id|fraud|fingerprint/i);

    await user.click(within(list).getByRole("button", { name: "Rewarded" }));
    expect(within(list).getByRole("button", { name: "Rewarded" })).toHaveAttribute("aria-pressed", "true");
    expect(within(list).getAllByText("A friend joined")).toHaveLength(2);

    await user.click(within(list).getByRole("button", { name: "Signed up" }));
    expect(within(list).getAllByText("A friend joined")).toHaveLength(2);
    expect(within(list).getByText("Qualifying")).toBeInTheDocument();
  });

  it("shows an empty referral state with a way to share the link", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    renderPage();

    expect(await screen.findByText(/haven't referred anyone yet/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /share referral link/i }));
    expect(writeText).toHaveBeenCalledWith(CODE.share_url);
  });

  it("offers Try again when the referrals fail to load", async () => {
    const user = userEvent.setup();
    mocks.referrals.mockRejectedValueOnce(new ApiError(500, { message: "boom" } as never));
    renderPage();

    expect(await screen.findByText("Your referrals could not load")).toBeInTheDocument();
    mocks.referrals.mockResolvedValue(page([referral()]));
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("A friend joined")).toBeInTheDocument();
  });

  it("offers Try again when the code fails to load", async () => {
    mocks.me.mockRejectedValue(new ApiError(500, { message: "boom" } as never));
    renderPage();

    expect(await screen.findByText("Your referral code could not load")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Try again" }).length).toBeGreaterThan(0);
  });

  it("hides the programme instead of breaking when it is unavailable", async () => {
    mocks.me.mockRejectedValue(
      new ApiError(503, { error: "service_unavailable", message: "We couldn't reach the care service right now." } as never),
    );
    renderPage();

    expect(await screen.findByText(/temporarily unavailable/i)).toBeInTheDocument();
    expect(screen.queryByTestId("referral-code")).not.toBeInTheDocument();
    expect(screen.queryByText("Your Referrals")).not.toBeInTheDocument();
    expect(screen.queryByText("Friends invited")).not.toBeInTheDocument();
  });

  it("never offers invite-by-phone", async () => {
    renderPage();

    await screen.findByTestId("referral-code");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /send invite/i })).not.toBeInTheDocument();
  });
});

describe("/refer role switch", () => {
  it("gives patients the redesign", async () => {
    renderPage(<ReferralProgramClient />);
    expect(await screen.findByRole("heading", { name: "Invite a friend, get ₦2,000 off" })).toBeInTheDocument();
  });

  it("keeps the original page for other roles", async () => {
    mocks.user.value = { role: "doctor" };
    renderPage(<ReferralProgramClient />);
    expect(await screen.findByText("Refer & Earn")).toBeInTheDocument();
    expect(screen.queryByText("Friends invited")).not.toBeInTheDocument();
  });
});
