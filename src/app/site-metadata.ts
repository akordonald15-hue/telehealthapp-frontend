import type { Metadata, Viewport } from "next";

import { PUBLIC_ORIGIN } from "@/features/advertising/policy";
import { BRAND_NAME } from "@/lib/brand";

// Used for link previews (WhatsApp, Facebook, X) on every page that has no image of its own.
const SHARE_IMAGE = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: `${BRAND_NAME}: Get a Doctor's opinion, without the waiting room`,
};

function sharedOpenGraph(): NonNullable<Metadata["openGraph"]> {
  return { type: "website", siteName: BRAND_NAME, locale: "en_NG", images: [SHARE_IMAGE] };
}

/**
 * Title, description, canonical URL and link preview for a public page. A page's openGraph
 * replaces the layout's rather than merging with it, so the shared parts are repeated here.
 */
export function publicPageMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  const fullTitle = `${title} | ${BRAND_NAME}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { ...sharedOpenGraph(), url: path, title: fullTitle, description },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [SHARE_IMAGE.url] },
  };
}

/** For pages that are personal, behind sign-in, or internal: keep them out of search results. */
export const notForSearch: Metadata = { robots: { index: false, follow: false } };

// Shared by both root layouts.
export const siteMetadata: Metadata = {
  // Lets pages give canonical and share-image URLs as paths.
  metadataBase: new URL(PUBLIC_ORIGIN),
  title: { default: `${BRAND_NAME} | Trusted Telehealth And Home Care`, template: `%s | ${BRAND_NAME}` },
  description: `Book online appointments, message your care team, and manage records with ${BRAND_NAME}. Online consultations are subject to practitioner eligibility, applicable regulations, and appointment availability. Home visits are currently available in Akwa Ibom State, Nigeria.`,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/pwa/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/pwa/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/pwa/icon-192.png",
    apple: [{ url: "/pwa/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: BRAND_NAME,
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: sharedOpenGraph(),
  twitter: { card: "summary_large_image", images: [SHARE_IMAGE.url] },
};

export const siteViewport: Viewport = {
  themeColor: "#426BB3",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
