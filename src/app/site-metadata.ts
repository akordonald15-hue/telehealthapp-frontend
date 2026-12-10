import type { Metadata, Viewport } from "next";

import { PUBLIC_ORIGIN } from "@/features/advertising/policy";
import { BRAND_NAME } from "@/lib/brand";

// Shared by both root layouts.
export const siteMetadata: Metadata = {
  // Lets pages give canonical and share-image URLs as paths.
  metadataBase: new URL(PUBLIC_ORIGIN),
  title: `${BRAND_NAME} | Trusted Telehealth And Home Care`,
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
};

export const siteViewport: Viewport = {
  themeColor: "#426BB3",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
