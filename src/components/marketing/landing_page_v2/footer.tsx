import Image from "next/image";
import Link from "next/link";
import { Facebook, Instagram, Linkedin, Mail } from "lucide-react";
import type { SVGProps } from "react";

import { BRAND_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { footerColumns, socialLinks } from "./content";
import { BODY, CONTAINER, SECTION_GAP } from "./ui";

// lucide has no TikTok icon; this is the glyph from the v1 footer, drawn in the current text colour.
function TikTok(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="1 0 22 24" fill="currentColor" {...props}>
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
    </svg>
  );
}

const socialIcons = { Facebook, LinkedIn: Linkedin, Instagram, TikTok, Email: Mail };
const LINK = "block w-fit text-[18px] leading-6 font-medium text-white underline-offset-4 hover:underline";

export function Footer() {
  return (
    <footer className={cn(SECTION_GAP, "bg-black-500 pt-16 text-white lg:pt-[100px]")}>
      <div className={cn(CONTAINER, "flex flex-col gap-12 lg:flex-row lg:justify-between")}>
        <div className="max-w-[572px]">
          <Link href="/" prefetch={false} aria-label={`${BRAND_NAME} home`} className="flex w-fit items-center gap-1.5">
            <Image
              src="/img/footer/logo-mark.png"
              alt=""
              width={63}
              height={44}
              className="h-[60px] w-[62px] object-cover brightness-0 invert"
            />
            <Image
              src="/img/footer/logo-name.png"
              alt={BRAND_NAME}
              width={173}
              height={44}
              className="h-[60px] w-[165px] object-cover object-left brightness-0 invert"
            />
          </Link>
          <p className={cn(BODY, "mt-5")}>
            Trusted digital healthcare for online doctor consultations, records, and follow-up care. Home visits are currently
            available in Akwa Ibom State, Nigeria.
          </p>
          <ul className="mt-[33px] flex gap-4">
            {socialLinks.map((social) => {
              const Icon = socialIcons[social.label];
              const external = social.href.startsWith("http");
              const name = social.label === "Email" ? `Email ${BRAND_NAME} support` : `${BRAND_NAME} on ${social.label}`;

              return (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target={external ? "_blank" : undefined}
                    rel={external ? "noreferrer" : undefined}
                    aria-label={external ? `${name} (opens in a new tab)` : name}
                    className="flex size-[50px] items-center justify-center rounded-full bg-[#EFF6FF] text-black-500 transition-colors hover:bg-white"
                  >
                    <Icon aria-hidden="true" className="size-6" strokeWidth={1.5} />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex flex-wrap gap-10">
          {footerColumns.map((column) => (
            <nav key={column.title} aria-label={column.title} className="w-[188px]">
              <h2 className="font-manrope text-2xl leading-7 font-bold tracking-[-0.01em]">{column.title}</h2>
              <ul className="mt-4 flex flex-col gap-4">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {link.href.startsWith("/") ? (
                      <Link href={link.href} prefetch={false} className={LINK}>
                        {link.label}
                      </Link>
                    ) : (
                      <a href={link.href} className={LINK}>
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <hr className="mt-[57px] border-[#50555C]" />
      <p className="px-5 pb-[55px] pt-[50px] text-center text-[18px] leading-6 font-medium">
        © {new Date().getFullYear()} Caretekk Health Technologies Ltd. All rights reserved.
      </p>
    </footer>
  );
}
