"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Check, Copy, Share2 } from "lucide-react";

import { ArrowRightIcon, Button, buttonClassName, CheckIcon, GiftIcon, Pill, UserIcon, type PillTone } from "@/components/ds";
import { Chip, IconTile, Skeleton, StatCard } from "@/features/patient/blocks";
import { getFriendlyErrorMessage } from "@/lib/ui/error-copy";
import type { MyReferral, MyReferralReward, ReferralProgrammeTerms } from "@/lib/types/backend";

import { formatNaira, formatReferralDate, rewardHeadline } from "./format";
import { isProgrammeUnavailable, useMyReferrals, useMyRewards, useReferralCode } from "./use-referral-program";

// Patient Refer and Earn, built to the Figma "Earn" screens (FINAL DESIGN page). Only what the referral
// API backs is drawn, so parts of the design are adapted or left out:
// - Rewards are discounts on a future booking, not cash: there is no wallet, so "Wallet balance",
//   "Total earned" and "Move to wallet" are left out. Every figure comes from the server.
// - There is no invite-by-phone or "Remind" endpoint, so sharing stays code/link based (copy, native
//   share, WhatsApp link).
// - The backend never reveals who was referred and only knows a referral once a friend signs up with
//   the code, so rows are anonymous and there is no "Invited" filter.

const PAGE_SIZE = 50;

// ---------- sharing ----------

const noopSubscribe = () => () => {};

/** Native share is a browser capability, so it is read after hydration rather than during SSR. */
function useCanNativeShare() {
  return useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false,
  );
}

function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return { copied, copy };
}

function CopyLinkButton({ shareUrl }: { shareUrl: string }) {
  const { copied, copy } = useCopy();
  return (
    <Button type="button" variant="neutral" size="compact" onClick={() => copy(shareUrl)} aria-live="polite" className="flex-1 sm:flex-none">
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      {copied ? "Link copied" : "Copy link"}
    </Button>
  );
}

// ---------- hero ----------

function ProgrammeTerms({ programme }: { programme: ReferralProgrammeTerms }) {
  return (
    <ul className="type-helper-text grid gap-1 text-grey-500">
      <li>
        Your friend must be new to Caretekk and spend at least {formatNaira(programme.min_qualifying_paid_amount)} on their
        first paid service.
      </li>
      {programme.max_reward_amount ? <li>Maximum discount {formatNaira(programme.max_reward_amount)}.</li> : null}
      <li>
        Your reward arrives {programme.qualification_hold_days} days after their service is completed, and lasts{" "}
        {programme.reward_expiry_days} days.
      </li>
    </ul>
  );
}

function HeroCard() {
  const codeQuery = useReferralCode();
  const canNativeShare = useCanNativeShare();
  const codeCopy = useCopy();

  if (codeQuery.isPending) {
    return <Skeleton className="h-[230px] rounded-[20px]" />;
  }

  if (isProgrammeUnavailable(codeQuery.error)) {
    return (
      <div role="status" className="grid gap-2 rounded-[20px] border border-warning-200 bg-warning-50 px-5 py-6 sm:px-11">
        <h2 className="type-card-title text-warning-800">Referral programme is temporarily unavailable</h2>
        <p className="type-input-text text-warning-800">
          Invites are paused right now. Everything else in Caretekk works as normal — please check back later.
        </p>
      </div>
    );
  }

  if (codeQuery.isError || !codeQuery.data) {
    return (
      <div className="grid justify-items-center gap-4 rounded-[20px] border border-grey-200 bg-white px-6 py-12 text-center">
        <p className="type-section-heading text-black">Your referral code could not load</p>
        <p className="type-input-text max-w-md text-grey-500">{getFriendlyErrorMessage(codeQuery.error)}</p>
        <Button type="button" variant="secondary" size="compact" onClick={() => codeQuery.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { code, share_url: shareUrl, share_text: shareText, programme } = codeQuery.data;
  // A plain wa.me link: no WhatsApp API integration in this phase.
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  return (
    <section aria-labelledby="refer-hero-title" className="grid gap-5 rounded-[20px] border border-grey-200 bg-white px-5 py-7 sm:px-11 sm:py-10">
      <div className="grid gap-2">
        <h2 id="refer-hero-title" className="type-section-heading text-black-500">
          {programme ? `Invite a friend, get ${rewardHeadline(programme)}` : "Invite friends to Caretekk"}
        </h2>
        {programme ? (
          <>
            <p className="type-input-text text-grey-500">
              When a friend you invite completes their first paid service, you get {rewardHeadline(programme)} your next booking.
            </p>
            <ProgrammeTerms programme={programme} />
          </>
        ) : (
          <p className="type-input-text text-grey-500">Share your code with someone who hasn’t used Caretekk before.</p>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
        <div className="flex min-h-[60px] flex-1 items-center justify-between gap-3 rounded-[12px] border-[1.5px] border-primary-500 bg-primary-50 px-3 py-2">
          <div className="grid min-w-0">
            <span className="type-helper-text text-grey-600">Your code</span>
            <span
              // Selectable so a patient can long-press to copy on mobile.
              className="select-all break-all font-manrope text-base font-bold tracking-[0.08em] text-black-500"
              data-testid="referral-code"
            >
              {code}
            </span>
          </div>
          <button
            type="button"
            onClick={() => codeCopy.copy(code)}
            aria-label={codeCopy.copied ? "Code copied" : "Copy code"}
            className="flex size-11 shrink-0 items-center justify-center rounded-[8px] text-primary-500 transition hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus"
          >
            {codeCopy.copied ? <Check className="size-5" aria-hidden /> : <Copy className="size-5" aria-hidden />}
          </button>
          <span className="sr-only" aria-live="polite">
            {codeCopy.copied ? "Code copied" : ""}
          </span>
        </div>
        {canNativeShare ? (
          <Button
            type="button"
            variant="secondary"
            className="sm:min-w-[164px]"
            onClick={async () => {
              try {
                await navigator.share({ title: "Caretekk", text: shareText, url: shareUrl });
              } catch {
                // A cancelled share is not a failure worth reporting.
              }
            }}
          >
            Share
            <Share2 aria-hidden />
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="type-helper-text min-w-0 break-all text-grey-500">{shareUrl}</p>
        <div className="flex flex-wrap gap-2">
          <CopyLinkButton shareUrl={shareUrl} />
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer noopener"
            className={buttonClassName({ variant: "neutral", size: "compact", className: "flex-1 !text-success-700 sm:flex-none" })}
          >
            Share on WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}

// ---------- stats ----------

function Stats() {
  const referrals = useMyReferrals(1, PAGE_SIZE);
  const rewards = useMyRewards();
  const redeemable = useMyRewards({ redeemableOnly: true });

  // A failed count would read as a real zero; the sections below show the error and a retry instead.
  if (referrals.isError || rewards.isError || redeemable.isError) return null;

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <StatCard icon={UserIcon} tone="primary" label="Friends invited" value={referrals.data?.count ?? 0} loading={referrals.isPending} />
      <StatCard icon={CheckIcon} tone="info" label="Rewards earned" value={rewards.data?.count ?? 0} loading={rewards.isPending} />
      <StatCard icon={GiftIcon} tone="warning" label="Ready to use" value={redeemable.data?.count ?? 0} loading={redeemable.isPending} />
    </div>
  );
}

// ---------- rewards ----------

const rewardStatusCopy: Record<string, { label: string; tone: PillTone }> = {
  issued: { label: "Available", tone: "success" },
  reserved: { label: "Reserved for a pending booking", tone: "warning" },
  used: { label: "Used", tone: "neutral" },
  expired: { label: "Expired", tone: "neutral" },
  revoked: { label: "No longer available", tone: "neutral" },
};

function RewardRow({ reward }: { reward: MyReferralReward }) {
  const status = rewardStatusCopy[reward.status] ?? { label: reward.status, tone: "neutral" as const };
  return (
    <li className="grid gap-2 border-t border-grey-200 py-4 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="grid gap-0.5">
          <p className="font-manrope text-lg font-bold leading-6 text-black-500">{rewardHeadline(reward)}</p>
          {reward.max_reward_amount ? (
            <p className="type-helper-text text-grey-500">Up to {formatNaira(reward.max_reward_amount)}</p>
          ) : null}
        </div>
        <Pill tone={reward.is_redeemable ? "success" : status.tone} size="card">
          {status.label}
        </Pill>
      </div>
      <p className="type-helper-text text-grey-500">
        {reward.status === "used" && reward.used_at
          ? `Used ${formatReferralDate(reward.used_at)}`
          : reward.status === "expired"
            ? `Expired ${formatReferralDate(reward.expires_at)}`
            : `Expires ${formatReferralDate(reward.expires_at)}`}
      </p>
      {reward.status === "reserved" ? (
        <p className="type-helper-text rounded-[12px] border border-warning-200 bg-warning-50 p-3 text-warning-800">
          This reward is reserved for a pending booking. Cancel that booking if you want to release the reward.
        </p>
      ) : null}
    </li>
  );
}

function RewardsCard() {
  const rewards = useMyRewards();

  if (rewards.isPending) {
    return <Skeleton className="h-[110px] rounded-[20px]" />;
  }

  if (rewards.isError) {
    return (
      <div className="flex flex-col gap-4 rounded-[20px] border border-grey-200 bg-white px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-11">
        <div className="grid gap-1">
          <p className="type-card-title text-black-500">Your rewards could not load</p>
          <p className="type-helper-text text-grey-500">{getFriendlyErrorMessage(rewards.error)}</p>
        </div>
        <Button type="button" variant="secondary" size="compact" onClick={() => rewards.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const results = rewards.data?.results ?? [];

  if (!results.length) {
    return (
      <div className="grid gap-1 rounded-[20px] border border-grey-200 bg-white px-5 py-6 sm:px-11 sm:py-8">
        <h2 className="type-card-title text-black-500">No rewards to claim yet</h2>
        <p className="type-helper-text text-grey-500">Rewards appear here once a friend completes their first paid service.</p>
      </div>
    );
  }

  const hasRedeemable = results.some((reward) => reward.is_redeemable);

  return (
    <section aria-labelledby="refer-rewards-title" className="grid gap-5 rounded-[20px] border border-grey-200 bg-white px-5 py-6 sm:px-11 sm:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid gap-1">
          <h2 id="refer-rewards-title" className="type-card-title text-black-500">
            Your rewards
          </h2>
          <p className="type-helper-text text-grey-500">
            Apply an available reward at checkout when you book a consultation or home care. The discount is worked out when
            you pay.
          </p>
        </div>
        {hasRedeemable ? (
          <Link href="/find-care" className={buttonClassName({ size: "compact", className: "w-full shrink-0 sm:w-fit" })}>
            Book and use a reward
            <ArrowRightIcon className="size-5!" />
          </Link>
        ) : null}
      </div>
      <ul className="grid">
        {results.map((reward) => (
          <RewardRow key={reward.public_id} reward={reward} />
        ))}
      </ul>
    </section>
  );
}

// ---------- referrals ----------

type Filter = "all" | "signed_up" | "rewarded";

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "signed_up", label: "Signed up" },
  { value: "rewarded", label: "Rewarded" },
];

const inProgress = new Set<MyReferral["status"]>(["pending", "qualifying", "under_review"]);

export function matchesFilter(referral: MyReferral, filter: Filter) {
  if (filter === "signed_up") return inProgress.has(referral.status);
  if (filter === "rewarded") return referral.status === "successful";
  return true;
}

/** Patient-facing wording for the backend's referral status. Never colour alone. */
export function referralStatus(referral: MyReferral): { label: string; tone: PillTone; detail: string } {
  switch (referral.status) {
    case "pending":
      return { label: "Signed up", tone: "info", detail: "Waiting for their first paid service" };
    case "qualifying":
      return { label: "Qualifying", tone: "warning", detail: "Their service is completing" };
    case "under_review":
      return { label: "Under review", tone: "warning", detail: "We are checking this invite" };
    case "successful":
      return referral.reward?.status === "used"
        ? { label: "Claimed", tone: "success", detail: "You used this reward" }
        : { label: "Rewarded", tone: "success", detail: "Reward earned" };
    case "not_qualified":
      return { label: "Not qualified", tone: "neutral", detail: "This invite did not qualify" };
    case "expired":
      return { label: "Expired", tone: "neutral", detail: "This invite expired before it qualified" };
    default:
      return { label: "Signed up", tone: "info", detail: "Waiting for their first paid service" };
  }
}

function ReferralRow({ referral, reward }: { referral: MyReferral; reward?: MyReferralReward }) {
  const status = referralStatus(referral);
  return (
    <li className="flex items-start gap-4 border-t border-grey-200 py-5 first:border-t-0 first:pt-0 last:pb-0">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-500" aria-hidden="true">
        <UserIcon className="size-6" />
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="grid gap-0.5">
          {/* Deliberately anonymous: the backend never reveals who was referred. */}
          <p className="font-manrope text-base font-bold leading-6 text-black-500">A friend joined</p>
          <p className="type-helper-text text-grey-500">Joined {formatReferralDate(referral.attached_at)}</p>
          <p className="type-helper-text text-grey-400">{status.detail}</p>
        </div>
        <div className="grid justify-items-start gap-2 sm:justify-items-end">
          {reward ? <p className="type-input-text font-medium text-success-500">{rewardHeadline(reward)}</p> : null}
          <Pill tone={status.tone} size="card" className="min-w-[90px]">
            {status.label}
          </Pill>
        </div>
      </div>
    </li>
  );
}

function ReferralsCard({ shareUrl }: { shareUrl: string }) {
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<Filter>("all");
  const referrals = useMyReferrals(page, PAGE_SIZE);
  // Rewards carry the server's own value; a referral only links to its reward by id.
  const rewards = useMyRewards();
  const linkCopy = useCopy();

  let body: React.ReactNode;
  if (referrals.isPending) {
    body = (
      <div className="grid gap-4" aria-busy="true" aria-label="Loading your referrals">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    );
  } else if (referrals.isError) {
    body = (
      <div className="grid justify-items-center gap-4 py-8 text-center">
        <p className="type-card-title text-black">Your referrals could not load</p>
        <p className="type-input-text max-w-md text-grey-500">{getFriendlyErrorMessage(referrals.error)}</p>
        <Button type="button" variant="secondary" size="compact" onClick={() => referrals.refetch()}>
          Try again
        </Button>
      </div>
    );
  } else if (!referrals.data?.count) {
    body = (
      <div className="grid justify-items-center gap-4 py-8 text-center">
        <IconTile icon={UserIcon} tone="info" />
        <p className="type-card-title text-black">{"You haven't referred anyone yet"}</p>
        <p className="type-input-text max-w-md text-grey-500">{"Share your referral link with someone who hasn't used Caretekk before."}</p>
        {shareUrl ? (
          <Button type="button" size="compact" onClick={() => linkCopy.copy(shareUrl)} aria-live="polite">
            {linkCopy.copied ? "Link copied" : "Share referral link"}
          </Button>
        ) : null}
      </div>
    );
  } else {
    const results = referrals.data.results;
    const visible = results.filter((referral) => matchesFilter(referral, filter));
    const rewardFor = (referral: MyReferral) =>
      referral.reward ? rewards.data?.results.find((item) => item.public_id === referral.reward?.public_id) : undefined;

    body = (
      <div className="grid gap-6">
        <div className="flex flex-wrap gap-3" role="group" aria-label="Filter referrals">
          {filters.map((item) => (
            <Chip key={item.value} selected={filter === item.value} onClick={() => setFilter(item.value)}>
              {item.label}
            </Chip>
          ))}
        </div>
        <div className="rounded-[20px] border border-grey-200 px-4 py-5 sm:px-7">
          {visible.length ? (
            <ul className="grid">
              {visible.map((referral) => (
                <ReferralRow key={referral.public_id} referral={referral} reward={rewardFor(referral)} />
              ))}
            </ul>
          ) : (
            <p className="type-input-text py-6 text-center text-grey-500">
              {filter === "rewarded" ? "No rewarded referrals yet." : "No friends waiting on their first paid service."}
            </p>
          )}
        </div>
        {referrals.data.next || page > 1 ? (
          <div className="flex items-center justify-between gap-2">
            <Button type="button" variant="neutral" size="compact" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button type="button" variant="neutral" size="compact" disabled={!referrals.data.next} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <section aria-labelledby="refer-referrals-title" className="overflow-hidden rounded-[20px] border border-grey-200 bg-white">
      <div className="bg-primary-50 px-5 py-5 sm:px-6">
        <h2 id="refer-referrals-title" className="type-section-heading text-black-500">
          Your Referrals
        </h2>
      </div>
      <div className="px-5 py-6 sm:px-6">{body}</div>
    </section>
  );
}

// ---------- page ----------

export function PatientReferAndEarn() {
  const codeQuery = useReferralCode();
  const programmeUnavailable = isProgrammeUnavailable(codeQuery.error);

  return (
    <div className="grid gap-[30px] lg:mt-5">
      <HeroCard />
      {!programmeUnavailable ? (
        <>
          <Stats />
          <RewardsCard />
          <ReferralsCard shareUrl={codeQuery.data?.share_url ?? ""} />
        </>
      ) : null}
    </div>
  );
}
