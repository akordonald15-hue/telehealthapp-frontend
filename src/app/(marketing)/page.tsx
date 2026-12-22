import type { Metadata } from "next";

import { LandingPage } from "@/components/marketing/landing-page";
import { socialLinks } from "@/components/marketing/landing_page_v2/content";
import { PUBLIC_ORIGIN } from "@/features/advertising/policy";
import { faqItems } from "@/features/marketing/data";
import { BRAND_NAME, BRAND_SUPPORT_EMAIL } from "@/lib/brand";

const title = `${BRAND_NAME} | Online Doctor Consultations & Home Care in Nigeria`;
const description =
  "See a licensed doctor online from ₦2,000, or book a nurse for home care from ₦5,000 in Akwa Ibom State. Trusted digital healthcare from Caretekk, Nigeria.";

// The share image comes from opengraph-image.jpg in this folder.
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: BRAND_NAME,
    locale: "en_NG",
    title,
    description,
  },
  twitter: { card: "summary_large_image", title, description },
};

// Tells search engines who runs the site and where it serves, and lets the FAQ show as rich results.
const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "MedicalOrganization",
    name: BRAND_NAME,
    legalName: "Caretekk Health Technologies Ltd",
    url: PUBLIC_ORIGIN,
    logo: `${PUBLIC_ORIGIN}/pwa/icon-512.png`,
    email: BRAND_SUPPORT_EMAIL,
    description,
    areaServed: [
      { "@type": "Country", name: "Nigeria" },
      { "@type": "State", name: "Akwa Ibom" },
    ],
    sameAs: socialLinks.filter((link) => link.href.startsWith("http")).map((link) => link.href),
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer.join(" ") },
    })),
  },
];

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        // `<` is escaped so the text can never close the script tag early.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\u003c") }}
      />
      <LandingPage />
    </>
  );
}
