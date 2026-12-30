import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicPageMetadata } from "@/app/site-metadata";
import { PrivacyPolicyContent } from "@/features/privacy/privacy-policy";
import { canPublishPrivacyPolicy, isPrivacyPolicyPublished, privacyReview } from "@/features/privacy/release";
import content from "@/features/privacy/content.json";

const published = isPrivacyPolicyPublished() && canPublishPrivacyPolicy(privacyReview, content);

export const metadata: Metadata = {
  ...publicPageMetadata({
    title: "Privacy policy",
    description: "How Caretekk handles personal information, care records, payments and communication, and how to make a privacy request.",
    path: "/privacy",
  }),
  robots: { index: published, follow: published },
};

export default function PrivacyPage() {
  // Unresolved copy is never returned publicly, even if these files are deployed accidentally.
  if (!published) notFound();
  return <PrivacyPolicyContent effectiveDate={privacyReview.effectiveDate} />;
}
