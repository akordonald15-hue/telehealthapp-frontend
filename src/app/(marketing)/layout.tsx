import type { CSSProperties } from "react";
import localFont from "next/font/local";
import "../globals.css";
import { Providers } from "@/app/providers";
import { AdvertisingBoundary } from "@/features/advertising/advertising-boundary";
export { siteMetadata as metadata, siteViewport as viewport } from "@/app/site-metadata";

// Inter Tight keeps "₦" in an 88 KB file the page needs nothing else from. This 1 KB file holds that glyph alone.
const naira = localFont({
  src: "./inter-tight-naira.woff2",
  weight: "400 600",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20A6" }],
});

const localFontStacks = {
  "--font-lexend": "Arial, Helvetica, sans-serif",
  "--ds-font-manrope": "Arial, Helvetica, sans-serif",
  "--ds-font-inter-tight": `${naira.style.fontFamily}, Arial, Helvetica, sans-serif`,
} as CSSProperties;

// Mirrors DocumentShell in src/app/document.tsx, without the Google sign-in script the landing page never uses.
export default function MarketingRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full" style={localFontStacks} suppressHydrationWarning>
      <body className="min-h-full bg-[#F9FAFB] text-[#1F2937] antialiased">
        <Providers>
          <AdvertisingBoundary
            enabled={process.env.NEXT_PUBLIC_META_PIXEL_ENABLED === "true" && process.env.VERCEL_ENV === "production"}
            pixelId={process.env.NEXT_PUBLIC_META_PIXEL_ID || ""}
          >
            {children}
          </AdvertisingBoundary>
        </Providers>
      </body>
    </html>
  );
}
