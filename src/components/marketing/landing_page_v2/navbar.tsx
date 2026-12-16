"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { BRAND_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { navLinks } from "./content";
import styles from "./navbar.module.css";
import { CONTAINER, PillLink } from "./ui";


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

// The section the reader is in: the last one whose top has passed 40% of the screen, or Home before any of them.
function useActiveSection() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      let current = 0;
      navLinks.forEach((link, index) => {
        if (index === 0) return;
        const section = document.querySelector(link.href);
        if (section && section.getBoundingClientRect().top <= line) current = index;
      });
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  return active;
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const active = useActiveSection();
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
      className="relative z-30 bg-info-100 pt-5 lg:pt-8"
    >
      <div className={cn(CONTAINER, "relative")}>
        <nav
          aria-label="Main"
          data-intro={intro ? "" : undefined}
          className="flex h-[76px] items-center justify-between rounded-[50px] bg-white pl-6 pr-3 shadow-[0_2px_6px_-2px_rgb(19_25_39/0.08),0_2px_4px_-2px_rgb(19_25_39/0.12)] lg:mx-auto lg:h-[76px] lg:max-w-[1120px] lg:pl-7 lg:pr-3"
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
              className="h-9 w-[38px] object-cover"
            />
            <Image
              src="/img/footer/logo-name.png"
              alt={BRAND_NAME}
              width={173}
              height={44}
              priority
              className="h-9 w-[99px] object-cover object-left"
            />
          </Link>

          {/* The links sit in a soft track; the section being read gets a white pill that follows the scroll. */}
          <ul className="hidden items-center gap-0.5 rounded-full bg-grey-50 p-1 lg:flex xl:gap-1">
            {navLinks.map((link, index) => (
              <li key={link.href} className={styles.drop} style={dropOrder(index + 1)}>
                <a
                  href={link.href}
                  aria-current={index === active ? "location" : undefined}
                  className={cn(
                    "block rounded-full px-3 py-2 text-[15px] leading-5 font-medium whitespace-nowrap outline-none transition-[background-color,color,box-shadow] duration-300 focus-visible:shadow-[0_0_0_3px_#AEB6FB] xl:px-4 xl:text-base",
                    index === active
                      ? "bg-white text-primary-500 shadow-[0_2px_8px_-2px_rgb(19_25_39/0.12)]"
                      : "text-grey-500 hover:bg-white/70 hover:text-black-500",
                  )}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="hidden items-center gap-2 lg:flex">
            <PillLink href="/register" variant="clear" className={cn(styles.drop, "h-10! border-[1.5px] border-primary-500 px-5! text-base! hover:bg-primary-50 [--i:6]")}>
              Signup
            </PillLink>
            <PillLink href="/login" className={cn(styles.drop, "group h-10! gap-1.5 px-5! text-base! [--i:7]")}>
              Login
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" className="size-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none">
                <path d="M4 12h14M13 6.5 18.5 12 13 17.5" />
              </svg>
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
            "absolute inset-x-0 top-full mt-2 origin-top rounded-[28px] bg-white p-3 shadow-[0_24px_48px_-16px_rgb(19_25_39/0.25)] transition-[opacity,translate,scale,display] transition-discrete motion-reduce:transition-none lg:hidden",
            open
              ? "block duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] starting:-translate-y-3 starting:scale-[0.97] starting:opacity-0"
              : "hidden -translate-y-3 scale-[0.97] opacity-0 duration-200 ease-in",
          )}
        >
          {/* Numbered rows with an arrow that slides on tap; the current page is highlighted with a pulsing dot. */}
          <ul className="flex flex-col divide-y divide-grey-100">
            {navLinks.map((link, index) => (
              <li key={link.href} className={ROW} style={rowDelay(index)}>
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  aria-current={index === active ? "location" : undefined}
                  className={cn(
                    "group/row my-1 flex items-center gap-4 rounded-2xl px-3 py-3 outline-none transition-colors hover:bg-primary-50 focus-visible:shadow-[0_0_0_3px_#AEB6FB] active:bg-primary-100",
                    index === active && "bg-primary-50",
                  )}
                >
                  <span className="w-6 font-manrope text-xs font-bold text-primary-400 tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                  <span className="flex flex-1 items-center gap-2 font-manrope text-lg leading-6 font-bold text-black-500">
                    {link.label}
                    {index === active && (
                      <span aria-hidden="true" className="relative flex size-2">
                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary-400 opacity-60 motion-reduce:animate-none" />
                        <span className="relative inline-flex size-2 rounded-full bg-primary-500" />
                      </span>
                    )}
                  </span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-5 text-primary-500 transition-transform duration-200 group-hover/row:translate-x-1 group-active/row:translate-x-1 motion-reduce:transition-none"
                  >
                    <path d="M4 12h14M13 6.5 18.5 12 13 17.5" />
                  </svg>
                </a>
              </li>
            ))}
          </ul>

          {/* The account buttons sit on a brand-blue panel, like the install prompt. */}
          <div
            className={cn(ROW, "relative mt-4 overflow-hidden rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 p-4 text-white")}
            style={rowDelay(navLinks.length)}
          >
            <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 size-24 rounded-full bg-white/10" />
            <p className="relative font-manrope text-base leading-6 font-bold">Care, when you need it</p>
            <p className="relative text-sm leading-5 text-white/75">See a doctor online or book a nurse at home.</p>
            <div className="relative mt-4 flex gap-2">
              <Link
                href="/register"
                prefetch={false}
                onClick={() => setOpen(false)}
                className="flex h-11 flex-1 items-center justify-center rounded-full border border-white/50 text-sm font-semibold text-white outline-none transition-colors hover:bg-white/10 focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
              >
                Signup
              </Link>
              <Link
                href="/login"
                prefetch={false}
                onClick={() => setOpen(false)}
                className="flex h-11 flex-1 items-center justify-center rounded-full bg-white text-sm font-bold text-primary-600 outline-none transition-transform active:scale-[0.98] focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
              >
                Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
