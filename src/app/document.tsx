import type { Metadata, Viewport } from "next";
import { Inter_Tight, Lexend, Manrope } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { Providers } from "@/app/providers";
import { siteMetadata, siteViewport } from "@/app/site-metadata";

const lexend = Lexend({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
  variable: "--font-lexend",
});

// Design-system fonts (Figma "DESIGN SYSTEM" page). Not preloaded until pages adopt them.
const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--ds-font-manrope",
  preload: false,
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--ds-font-inter-tight",
  preload: false,
});

export const metadata: Metadata = siteMetadata;
export const viewport: Viewport = siteViewport;

export default function DocumentShell({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Browser extensions (e.g. QuillBot) add attributes to <html> before hydration; this only silences that element.
    <html lang="en" className={`h-full ${lexend.variable} ${manrope.variable} ${interTight.variable}`} suppressHydrationWarning>
      <body className="min-h-full bg-[#F9FAFB] text-[#1F2937] antialiased">
        <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
