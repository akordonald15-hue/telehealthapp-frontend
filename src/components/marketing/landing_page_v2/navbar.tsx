"use client";

import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useRef, useState } from "react";

import { BRAND_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { navLinks } from "./content";
import { CONTAINER, PillLink } from "./ui";

const linkColor = (index: number) => (index === 0 ? "text-[#1E40AF]" : "text-grey-500");

export function Navbar() {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  return (
    <header
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggleRef.current?.focus();
        }
      }}
      className="relative z-30 bg-info-100 pt-5 lg:pt-10"
    >
      <div className={cn(CONTAINER, "relative")}>
        <nav
          aria-label="Main"
          className="flex h-[76px] items-center justify-between rounded-[50px] bg-white pl-6 pr-3 shadow-[0_2px_6px_-2px_rgb(19_25_39/0.08),0_2px_4px_-2px_rgb(19_25_39/0.12)] lg:h-[101px] lg:px-8 xl:px-[50px]"
        >
          <Link href="/" prefetch={false} aria-label={`${BRAND_NAME} home`} className="flex shrink-0 items-center gap-[5px]">
            <Image
              src="/img/footer/logo-mark.png"
              alt=""
              width={63}
              height={44}
              priority
              className="h-9 w-[38px] object-cover lg:h-11 lg:w-[46px]"
            />
            <Image
              src="/img/footer/logo-name.png"
              alt={BRAND_NAME}
              width={173}
              height={44}
              priority
              className="h-9 w-[99px] object-cover object-left lg:h-11 lg:w-[121px]"
            />
          </Link>

          <ul className="hidden items-center gap-6 lg:flex xl:gap-8">
            {navLinks.map((link, index) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  aria-current={index === 0 ? "page" : undefined}
                  className={cn("text-base leading-5 font-medium transition-colors hover:text-[#1E40AF]", linkColor(index))}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="hidden items-center gap-2 lg:flex">
            <PillLink href="/register" variant="clear">
              Signup
            </PillLink>
            <PillLink href="/login">Login</PillLink>
          </div>

          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls="lp2-mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
            className="flex size-12 items-center justify-center rounded-full text-black-500 transition-colors hover:bg-primary-50 lg:hidden"
          >
            {open ? <X aria-hidden="true" className="size-6" /> : <Menu aria-hidden="true" className="size-6" />}
          </button>
        </nav>

        {open ? (
          <div id="lp2-mobile-menu" className="absolute inset-x-0 top-full mt-2 rounded-3xl bg-white p-5 shadow-300 lg:hidden">
            <ul className="flex flex-col">
              {navLinks.map((link, index) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className={cn("block rounded-xl px-3 py-3 text-base leading-5 font-medium hover:bg-primary-50", linkColor(index))}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex gap-2">
              <PillLink href="/register" variant="clear" className="flex-1" onClick={() => setOpen(false)}>
                Signup
              </PillLink>
              <PillLink href="/login" className="flex-1" onClick={() => setOpen(false)}>
                Login
              </PillLink>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
