"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { BRAND_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { navLinks } from "./content";
import styles from "./navbar.module.css";
import { CONTAINER, PillLink } from "./ui";

const linkColor = (index: number) => (index === 0 ? "text-[#1E40AF]" : "text-grey-500");

// The lines of the menu icon. When the button is expanded the outer two meet in the middle as an X.
const BAR =
  "origin-center transition-[translate,rotate,scale,opacity] duration-300 ease-[cubic-bezier(0.65,0,0.35,1)] [transform-box:fill-box] motion-reduce:transition-none";

// Each row of the open menu rises in slightly after the one above it.
const ROW =
  "transition-[opacity,translate] duration-300 ease-out starting:translate-y-1.5 starting:opacity-0 motion-reduce:transition-none";
const rowDelay = (index: number) => ({ transitionDelay: `${60 + index * 30}ms` });

// On page load the items in the bar drop into place one after the other, in the order of --i.
// The stylesheet only animates them while the bar has `data-intro`, so resizing the window later does not replay it.
const INTRO_MS = 1500;
const dropOrder = (index: number) => ({ "--i": index }) as CSSProperties;

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [intro, setIntro] = useState(true);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setIntro(false), INTRO_MS);
    return () => clearTimeout(timer);
  }, []);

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
          data-intro={intro ? "" : undefined}
          className="flex h-[76px] items-center justify-between rounded-[50px] bg-white pl-6 pr-3 shadow-[0_2px_6px_-2px_rgb(19_25_39/0.08),0_2px_4px_-2px_rgb(19_25_39/0.12)] lg:h-[101px] lg:px-8 xl:px-[50px]"
        >
          <Link
            href="/"
            prefetch={false}
            aria-label={`${BRAND_NAME} home`}
            className={cn(styles.drop, "flex shrink-0 items-center gap-[5px]")}
          >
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
              <li key={link.href} className={styles.drop} style={dropOrder(index + 1)}>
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
            <PillLink href="/register" variant="clear" className={cn(styles.drop, "[--i:6]")}>
              Signup
            </PillLink>
            <PillLink href="/login" className={cn(styles.drop, "[--i:7]")}>
              Login
            </PillLink>
          </div>

          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls="lp2-mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
            className={cn(
              styles.drop,
              "group flex size-12 items-center justify-center rounded-full bg-primary-50 text-primary-500 outline-none transition-[background-color,color,scale] duration-300 [--i:1] hover:bg-primary-100 active:scale-95 focus-visible:shadow-[0_0_0_3px_#AEB6FB] aria-expanded:bg-primary-500 aria-expanded:text-white motion-reduce:transition-none lg:hidden",
            )}
          >
            {/* The middle line is a heartbeat, like the one in the Caretekk logo. It beats every few seconds while the
                menu is closed; when it opens, the pulse flattens away and the outer lines cross into an X. */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-6"
            >
              <path d="M4 6h16" className={cn(BAR, "group-aria-expanded:translate-y-[6px] group-aria-expanded:rotate-45")} />
              <path
                d="M3 12h5l1.5-3 3 6 1.5-3H21"
                pathLength={1}
                className={cn(BAR, styles.pulse, "group-aria-expanded:scale-x-0 group-aria-expanded:opacity-0")}
              />
              <path d="M4 18h16" className={cn(BAR, "group-aria-expanded:-translate-y-[6px] group-aria-expanded:-rotate-45")} />
            </svg>
          </button>
        </nav>

        {/* Stays in the page so it can animate out; `hidden` only takes effect once the closing transition has finished. */}
        <div
          id="lp2-mobile-menu"
          className={cn(
            "absolute inset-x-0 top-full mt-2 origin-top rounded-3xl bg-white p-5 shadow-300 transition-[opacity,translate,scale,display] transition-discrete motion-reduce:transition-none lg:hidden",
            open
              ? "block duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] starting:-translate-y-3 starting:scale-[0.97] starting:opacity-0"
              : "hidden -translate-y-3 scale-[0.97] opacity-0 duration-200 ease-in",
          )}
        >
          <ul className="flex flex-col">
            {navLinks.map((link, index) => (
              <li key={link.href} className={ROW} style={rowDelay(index)}>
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
          <div className={cn(ROW, "mt-3 flex gap-2")} style={rowDelay(navLinks.length)}>
            <PillLink href="/register" variant="clear" className="flex-1" onClick={() => setOpen(false)}>
              Signup
            </PillLink>
            <PillLink href="/login" className="flex-1" onClick={() => setOpen(false)}>
              Login
            </PillLink>
          </div>
        </div>
      </div>
    </header>
  );
}
