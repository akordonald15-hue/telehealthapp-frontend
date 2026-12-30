import Image from "next/image";
import Link from "next/link";
import { isPrivacyPolicyPublished } from "@/features/privacy/release";

import { footerCompanyLinks, footerServiceLinks } from "@/features/marketing/data";
import { BRAND_NAME, BRAND_SUPPORT_EMAIL } from "@/lib/brand";

// Values follow the Figma frames: `md:` = "Home - Tablet" (Frame 160), `lg:` = "Home" desktop (Frame 79),
// except desktop font sizes, which were reduced from Figma on request.
// There is no mobile footer in Figma, so the base styles are a scaled-down tablet layout.

const socialLinks = [
  { label: "LinkedIn", href: "https://www.linkedin.com/company/caretekk-health-technologies-ltd/", icon: "linkedin", w: 36, h: 34 },
  { label: "Facebook", href: "https://www.facebook.com/profile.php?id=61590257786343", icon: "facebook", w: 17, h: 29 },
  { label: "Instagram", href: "https://www.instagram.com/caretekk_health/", icon: "instagram", w: 30, h: 30 },
  { label: "TikTok", href: "https://www.tiktok.com/@caretekk.health", icon: "tiktok", w: 25, h: 27 },
  { label: "Email", href: `mailto:${BRAND_SUPPORT_EMAIL}`, icon: "email", w: 31, h: 22 },
];

const formShadow =
  "shadow-[0_9px_20px_rgba(158,154,154,0.10),0_36px_36px_rgba(158,154,154,0.09),0_81px_48px_rgba(158,154,154,0.05),0_144px_57px_rgba(158,154,154,0.01)]";

export function SiteFooter() {
  return (
    <footer
      id="contact"
      className="relative overflow-hidden rounded-[30px] text-white lg:mx-[10px] lg:mb-[9px]"
      // Inline so the white text never ends up on the page background if the utility CSS is missing.
      style={{
        backgroundColor: "#2563eb",
        backgroundImage: "linear-gradient(180deg, #2563eb 0%, #2563eb 85%, #60a5fa 100%)",
      }}
    >
      {/* Keep the Figma dot/grid geometry; quieter patterns preserve white text contrast. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.05) 2px, transparent 2.5px)",
          backgroundSize: "24px 24px",
          backgroundPosition: "-10px -10px",
        }}
      />
      <Image
        src="/img/footer/grid.svg"
        unoptimized
        alt=""
        aria-hidden="true"
        width={4638}
        height={1460}
        className="pointer-events-none absolute -left-[1670px] -top-[350px] w-[4638px] max-w-none opacity-10"
      />

      <div className="relative px-5 pb-12 pt-14 md:pb-[71px] md:px-[57px] md:pt-[92px] lg:pb-[90px] lg:pt-[148px]">
        {/* Newsletter */}
        {/* Side by side only when the full desktop row (613 + 112 + 672px) roughly fits; otherwise stacked like the tablet frame. */}
        <div className="flex flex-col gap-10 md:gap-[112px] xl:flex-row xl:items-center xl:justify-between xl:gap-8">
          <div className="max-w-[613px] xl:min-w-0 xl:flex-1">
            <h2 className="text-3xl font-bold leading-[1.2] md:text-[49px] lg:text-[38px]">Subscribe To Our Newsletter.</h2>
            <p className="mt-4 text-base leading-[1.5] md:mt-5 md:text-[23px] lg:text-lg">
              {`Health tips, new services, and updates from ${BRAND_NAME} straight to your inbox. No spam, just what's useful for your family.`}
            </p>
          </div>
          <NewsletterForm />
        </div>

        {/* Brand + links */}
        <div className="mt-14 md:mt-[141px] md:pl-[18px] lg:mt-[166px] lg:grid lg:grid-cols-[minmax(0,452px)_208px_255px] lg:items-start lg:gap-x-[clamp(32px,6vw,90px)]">
          <div className="md:max-w-[541px] lg:max-w-none">
            <Link
              href="/"
              aria-label={`${BRAND_NAME} home`}
              className="inline-flex h-[50px] items-center gap-1 rounded-[10px] bg-white pr-3 md:h-[63px] md:w-[241px] md:gap-[5px] md:pr-0"
            >
              <Image src="/img/footer/logo-mark.png" alt="" width={63} height={44} className="h-[35px] w-auto md:h-[44px]" />
              <Image src="/img/footer/logo-name.png" alt={BRAND_NAME} width={173} height={44} className="h-[35px] w-auto md:h-[44px]" />
            </Link>
            <p className="mt-6 text-lg font-light leading-[1.5] md:mt-[30px] md:text-[27px] lg:text-xl">
              Trusted digital healthcare for online doctor consultations, records, and follow-up care. Home visits are currently available in Akwa Ibom State, Nigeria.
            </p>
            {/* Circles are 56px (phones) / 75px (md+) at most, but shrink together so all icons always fit on one row,
                e.g. on 320px phones and in the narrow brand column of small laptops. */}
            <div className="mt-8 flex gap-2.5 md:mt-[47px] md:gap-[14px]">
              {socialLinks.map(({ label, href, icon, w, h }) => {
                const circle =
                  "flex aspect-square min-w-0 max-w-14 flex-1 items-center justify-center rounded-full border border-[#1e40af] bg-[#eff6ff] md:max-w-[75px]";
                const glyph = (
                  // Each icon keeps its Figma size relative to the 75px Figma circle, so it scales with the circle.
                  <Image
                    src={`/img/footer/${icon}.svg`}
                    alt=""
                    width={w}
                    height={h}
                    unoptimized
                    style={{ width: `${(w / 75) * 100}%` }}
                    className="h-auto"
                  />
                );
                const external = href.startsWith("http");
                return (
                  <a
                    key={label}
                    href={href}
                    aria-label={label === "Email" ? "Email support" : `${BRAND_NAME} on ${label}`}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={`${circle} transition hover:bg-white`}
                  >
                    {glyph}
                  </a>
                );
              })}
            </div>
          </div>

          <div className="mt-14 flex gap-12 md:mt-[116px] md:gap-[91px] lg:contents">
            <FooterColumn title="Company" links={footerCompanyLinks} className="md:w-[208px]" />
            <FooterColumn title="Services" links={footerServiceLinks} className="md:w-[255px]" />
          </div>
        </div>

        {isPrivacyPolicyPublished() && <p className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm"><Link href="/privacy" prefetch={false} className="underline underline-offset-4">Privacy policy</Link><Link href="/privacy/deletion" prefetch={false} className="underline underline-offset-4">Data deletion requests</Link></p>}

        <p className="mt-8 text-sm"><Link href="/privacy/advertising" prefetch={false} className="underline underline-offset-4">Advertising privacy and preferences</Link></p>

        {/* Wordmark (exported from Figma) */}
        <Image
          src="/img/footer/wordmark.svg"
          unoptimized
          alt=""
          aria-hidden="true"
          width={956}
          height={165}
          className="mx-auto mt-14 h-auto w-full max-w-[956px] md:mt-[116px] lg:mt-[122px]"
        />
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
  className = "",
}: {
  title: string;
  links: Array<{ label: string; href: string }>;
  className?: string;
}) {
  return (
    <div className={`lg:mt-[18px] ${className}`}>
      <h3 className="text-xl font-semibold leading-[1.5] md:text-[27px] lg:text-[22px]">{title}</h3>
      <ul className="mt-5 space-y-4 md:mt-[30px] md:space-y-[26px]">
        {links.map((link) => (
          <li key={link.label}>
            <Link href={link.href} className="text-base font-light leading-[1.5] transition hover:underline md:text-[24px] lg:text-lg">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// globals.css sets `input, button { font: inherit }` outside any layer, which beats Tailwind utilities,
// so the input needs `!` on its font classes and the button text lives in a <span>.
// Tablet and desktop form are intentionally ~70% of the Figma size (402x90 / 249x90), on request.
function NewsletterForm() {
  return (
    <div className="w-full shrink-0 md:w-auto">
      <div className="flex w-full gap-2.5 md:w-auto md:gap-4">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          disabled
          aria-describedby="newsletter-unavailable"
          placeholder="Sign-up coming soon"
          className={`h-12 min-w-0 flex-[402] rounded-[14px] bg-[#eff6ff] px-4 text-sm! font-extralight! leading-[1.2]! text-black outline-none placeholder:text-black focus:ring-2 focus:ring-white/70 md:h-16 md:w-[320px] md:flex-none md:rounded-2xl md:px-7 md:text-lg! ${formShadow}`}
        />
        <button
          type="button"
          disabled
          aria-describedby="newsletter-unavailable"
          className={`inline-flex h-12 min-w-0 shrink-0 items-center justify-center gap-2.5 rounded-[50px] bg-[#1e40af] px-4 transition disabled:cursor-not-allowed disabled:opacity-70 md:h-16 md:w-[200px] md:flex-none md:gap-3.5 md:px-2.5 ${formShadow}`}
        >
          <span className="text-sm font-normal leading-[1.2] md:text-lg">Subscribe</span>
          {/* Vuesax arrow exported from Figma */}
          <svg viewBox="0 0 32 24" fill="none" aria-hidden="true" className="h-3.5 w-[18px] shrink-0 md:h-[18px] md:w-6">
            <path d="M20.136 1.53193L30.468 11.864L20.136 22.196" stroke="white" strokeWidth={3.06} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M1.53193 11.8635H30.179" stroke="white" strokeWidth={3.06} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <p id="newsletter-unavailable" className="mt-4 max-w-[536px] text-sm leading-relaxed">
        Newsletter sign-up is not available yet. No email address is collected.
        {" "}<a href={`mailto:${BRAND_SUPPORT_EMAIL}`} className="underline underline-offset-4">Contact support</a> for updates.
      </p>
    </div>
  );
}
