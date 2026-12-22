/** Date-only formatting for referral surfaces. `formatDateTime` in lib/utils is too noisy for
 * an expiry line like "Expires 21 Nov 2026". */
export function formatReferralDate(value?: string | null) {
  if (!value) {
    return "";
  }
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));
  } catch {
    return value;
  }
}

/**
 * Programme and reward terms are rendered from the backend response, never hard-coded: the
 * server owns the percentage, the cap and every window, and they are configurable in production.
 */
export function rewardHeadline(terms: { reward_type: "percent" | "fixed_amount"; reward_value: string }) {
  if (terms.reward_type === "percent") {
    return `${trimAmount(terms.reward_value)}% off`;
  }
  return `${formatNaira(terms.reward_value)} off`;
}

function trimAmount(value: string) {
  // "25.00" reads better as "25" in a headline; the exact value stays in the detail line.
  return value.replace(/\.00$/, "");
}

/** Formats a backend money string for display. It never does arithmetic on it. */
export function formatNaira(value: string | null) {
  if (!value) {
    return "";
  }
  const amount = Number(value);
  if (Number.isNaN(amount)) {
    return `₦${value}`;
  }
  return `₦${amount.toLocaleString("en-NG", { maximumFractionDigits: 0 })}`;
}
