import Image from "next/image";
import Link from "next/link";
import { Facebook, Instagram, Linkedin } from "lucide-react";

import { BRAND_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { footerColumns, socialLinks } from "./content";
import { BODY, CONTAINER, SECTION_GAP } from "./ui";

const socialIcons = { Facebook, LinkedIn: Linkedin, Instagram };
const LINK = "block w-fit text-[18px] leading-6 font-medium text-white underline-offset-4 hover:underline";

export function Footer() {
  return (
    <footer className={cn(SECTION_GAP, "bg-black-500 pt-16 text-white lg:pt-[100px]")}>
      <div className={cn(CONTAINER, "flex flex-col gap-12 lg:flex-row lg:justify-between")}>
        <div className="max-w-[572px]">
          <Link href="/" aria-label={`${BRAND_NAME} home`} className="flex w-fit items-center gap-1.5">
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
            With caretekk you can find care solutions with a personal approach, clear communication, and a commitment to treating
            every individual
          </p>
          <ul className="mt-[33px] flex gap-4">
            {socialLinks.map((social) => {
              const Icon = socialIcons[social.label];

              return (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={social.label}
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
      <p className="px-5 pb-[55px] pt-[50px] text-center text-[18px] leading-6 font-medium">Copyright @ Caretekk.com</p>
    </footer>
  );
}
