import type { CSSProperties } from "react";
import { Inter_Tight, Lexend, Manrope } from "next/font/google";
import localFont from "next/font/local";
import "../globals.css";
import { Providers } from "@/app/providers";
import { AdvertisingBoundary } from "@/features/advertising/advertising-boundary";
export { siteMetadata as metadata, siteViewport as viewport } from "@/app/site-metadata";

const lexend = Lexend({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
  variable: "--font-lexend",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--ds-font-manrope",
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

// Inter Tight keeps "₦" in an 88 KB file the page needs nothing else from. This 1 KB file holds that glyph alone.
const naira = localFont({
  src: "./inter-tight-naira.woff2",
  weight: "400 600",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20A6" }],
});

const interTightWithNaira = { "--ds-font-inter-tight": `${naira.style.fontFamily}, ${interTight.style.fontFamily}` } as CSSProperties;

// Mirrors DocumentShell in src/app/document.tsx, without the Google sign-in script the landing page never uses.
export default function MarketingRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`h-full ${lexend.variable} ${manrope.variable}`} style={interTightWithNaira} suppressHydrationWarning>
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
