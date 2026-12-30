export type PrivacyReview = {
  approved: boolean;
  effectiveDate: string | null;
  unresolvedDecisions: readonly string[];
};

// Source-reviewed release only. No environment variable can publish unfinished copy.
export const privacyReview: Readonly<PrivacyReview> = {
  approved: true,
  effectiveDate: "2026-12-30",
  unresolvedDecisions: [],
};

function hasUnresolvedCopy(value: unknown): boolean {
  if (typeof value === "string") {
    return /\[[^\]]+\](?!\((?:https?:\/\/|mailto:))/.test(value) || /\b(?:TBD|TODO)\b/.test(value);
  }
  if (Array.isArray(value)) return value.some(hasUnresolvedCopy);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (Array.isArray(record.publicationBlockers) && record.publicationBlockers.length) return true;
    return Object.values(record).some(hasUnresolvedCopy);
  }
  return false;
}

export function canPublishPrivacyPolicy(review: PrivacyReview, copy: unknown): boolean {
  if (!review.approved || review.unresolvedDecisions.length || !review.effectiveDate) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(review.effectiveDate)) return false;
  const date = new Date(`${review.effectiveDate}T00:00:00Z`);
  if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== review.effectiveDate) return false;
  return !hasUnresolvedCopy(copy);
}

export function isPrivacyPolicyPublished(): boolean {
  // Shared with the footer: never import unpublished policy text here.
  // The server page separately checks the actual copy before returning it.
  return canPublishPrivacyPolicy(privacyReview, "");
}
