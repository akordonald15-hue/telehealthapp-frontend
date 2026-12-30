import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import Script from "next/script";
import "./globals.css";
import { Providers } from "@/app/providers";
import { siteMetadata, siteViewport } from "@/app/site-metadata";

// Local system stacks keep builds independent of Google Fonts.
const localFontStacks = {
  "--font-lexend": "Arial, Helvetica, sans-serif",
  "--ds-font-manrope": "Arial, Helvetica, sans-serif",
  "--ds-font-inter-tight": "Arial, Helvetica, sans-serif",
} as CSSProperties;

export const metadata: Metadata = siteMetadata;
export const viewport: Viewport = siteViewport;

export default function DocumentShell({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Browser extensions (e.g. QuillBot) add attributes to <html> before hydration; this only silences that element.
    <html lang="en" className="h-full" style={localFontStacks} suppressHydrationWarning>
      <body className="min-h-full bg-[#F9FAFB] text-[#1F2937] antialiased">
        <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
