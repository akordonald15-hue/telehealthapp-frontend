"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

import {
  ArrowRightIcon,
  BellNotificationIcon,
  GiftIcon,
  HealthcareIcon,
  HealthShieldIcon,
  HelpCircleIcon,
  MessageTextIcon,
  NavArrowDownIcon,
  SettingsIcon,
  StarIcon,
  VerifiedUserIcon,
  ViewGridIcon,
} from "@/components/ds";
import { BRAND_NAME } from "@/lib/brand";
import type { User } from "@/lib/types/backend";
import { cn } from "@/lib/utils";

// Patient sidebar and top bar, built to the Figma "Dashboard- filled" screen (FINAL DESIGN page,
// light background version). Desktop only (lg+); phones keep the app shell's top bar and bottom nav.

type IconType = React.ComponentType<{ className?: string }>;

// Figma's My Care is Appointment, Care plan, Health Record and History; the other links stay so
// home care requests, referrals and billing remain reachable.
const myCareLinks = [
  { href: "/appointments", label: "Appointments", title: "Appointments" },
  { href: "/care-plan", label: "Care plan", title: "Care plan" },
  { href: "/records", label: "Health Record", title: "Health record" },
  { href: "/history", label: "History", title: "History" },
  { href: "/home-care/requests", label: "Home care requests", title: "Home care requests" },
  { href: "/referrals", label: "Referrals", title: "Referrals" },
  { href: "/payments", label: "Billing history", title: "Billing history" },
] as const;

const pageTitles: Array<[string, string]> = [
  ["/dashboard", "Dashboard"],
  ["/messages", "Messages"],
  ["/refer", "Earn"],
  ["/help", "Help & Support"],
  ["/profile", "Profile & Settings"],
  ["/find-care/book", "Book consultation"],
  ["/find-care", "Find care"],
  ["/home-care/book", "Find Care"],
  ["/appointments/book", "Book Appointment"],
  ...myCareLinks.map((item) => [item.href, item.title] as [string, string]),
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function patientPageTitle(pathname: string) {
  return pageTitles.find(([href]) => isActive(pathname, href))?.[1] ?? "Dashboard";
}

// Figma: 52px rows, 14px padding, 12px radius, 8px icon gap, Inter Tight 16/20 500; active = primary-50 / primary-500.
const itemStyles =
  "flex min-h-[52px] w-full items-center gap-2 rounded-[12px] p-3.5 font-inter-tight text-base font-medium leading-5 text-black-500 transition hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus";

function NavItem({ href, label, icon: Icon, active, count }: { href: string; label: string; icon: IconType; active: boolean; count?: number }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={cn(itemStyles, active && "bg-primary-50 text-primary-500")}>
      <Icon className="size-6 shrink-0" />
      <span className="flex-1 truncate">{label}</span>
      {count ? (
        <span className="rounded-full bg-primary-50 px-1 text-primary-500" aria-label={`${count} unread`}>
          {count}
        </span>
      ) : null}
    </Link>
  );
}

function NavGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <p className="type-nav-item uppercase text-grey-500">{title}</p>
      <div className="grid">{children}</div>
    </div>
  );
}

/** The sidebar's links; the phone menu shows the same ones. */
function PatientNavLinks({ unreadCount }: { unreadCount: number }) {
  const pathname = usePathname();
  const inMyCare = myCareLinks.some((item) => isActive(pathname, item.href));
  const [myCareOpen, setMyCareOpen] = useState(inMyCare);
  const myCareId = useId();

  return (
    <div className="grid gap-6">
      <NavGroup title="Main menu">
        <NavItem href="/dashboard" label="Dashboard" icon={ViewGridIcon} active={isActive(pathname, "/dashboard")} />
        <NavItem href="/find-care" label="Find Care" icon={HealthShieldIcon} active={isActive(pathname, "/find-care") || isActive(pathname, "/home-care/book")} />
        <div>
          <button
            type="button"
            aria-expanded={myCareOpen}
            aria-controls={myCareId}
            onClick={() => setMyCareOpen((open) => !open)}
            className={cn(itemStyles, inMyCare && !myCareOpen && "bg-primary-50 text-primary-500")}
          >
            <HealthcareIcon className="size-6 shrink-0" />
            <span className="flex-1 truncate text-left">My Care</span>
            <NavArrowDownIcon className={cn("size-6 shrink-0 transition-transform", myCareOpen && "rotate-180")} />
          </button>
          {myCareOpen ? (
            <div id={myCareId} className="grid gap-0.5 pb-1 pl-8">
              {myCareLinks.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-10 items-center rounded-[12px] px-3.5 font-inter-tight text-sm font-medium leading-4 text-grey-600 transition hover:bg-primary-50 hover:text-black-500 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus",
                      active && "bg-primary-50 text-primary-500",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ) : null}
        </div>
        <NavItem href="/messages" label="Messages" icon={MessageTextIcon} active={isActive(pathname, "/messages")} count={unreadCount} />
        <NavItem href="/refer" label="Refer and Earn" icon={GiftIcon} active={isActive(pathname, "/refer")} />
      </NavGroup>

      <NavGroup title="Support">
        <NavItem href="/help" label="Help and Support" icon={HelpCircleIcon} active={isActive(pathname, "/help")} />
      </NavGroup>

      <NavGroup title="Account">
        <NavItem href="/profile" label="Profile and Settings" icon={SettingsIcon} active={isActive(pathname, "/profile")} />
      </NavGroup>
    </div>
  );
}

export function PatientSidebar({ user, unreadCount, location }: { user: User; unreadCount: number; location?: string }) {
  return (
    <nav
      aria-label="Main navigation"
      className="sticky top-0 hidden h-[100dvh] w-[266px] shrink-0 flex-col overflow-y-auto border-r border-grey-200 bg-white lg:flex"
    >
      <Link href="/dashboard" className="ml-6 mt-[34px] w-fit rounded-[4px] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus">
        <Image src="/img/logo-dashboard.png" alt={`${BRAND_NAME} home`} width={128} height={32} priority />
      </Link>

      <div className="mt-6 px-4">
        <PatientNavLinks unreadCount={unreadCount} />
      </div>

      <div className="mt-auto px-4 pb-4 pt-8">
        <div className="grid gap-5 rounded-[20px] border border-grey-200 bg-grey-50 p-4">
          <div className="grid gap-3">
            <p className="flex items-center gap-2 font-inter-tight text-base font-medium leading-5 text-black-500">
              <VerifiedUserIcon className="size-6 shrink-0" />
              Verify care only
            </p>
            <p className="font-inter-tight text-[13px] font-medium leading-4 tracking-[-0.13px] text-grey-500">
              Every doctor and nurse in Caretekk is credentially checked
            </p>
          </div>
          {/* Figma: 48px tall, text padded 8px, then the 24px arrow, left-aligned with the text above. */}
          <Link
            href="/#trust"
            className="inline-flex min-h-12 w-fit items-center whitespace-nowrap rounded-[12px] font-inter-tight text-base font-medium leading-5 text-primary-500 transition hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus"
          >
            <span className="px-2">How we verify you</span>
            <ArrowRightIcon className="size-6 shrink-0" />
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-2.5 border-t border-grey-200 p-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- avatar URLs come from the API's storage host */}
        <img
          src={user.avatar_url || "/img/avatar-default.png"}
          alt=""
          width={50}
          height={50}
          className="size-[50px] shrink-0 rounded-full object-cover"
        />
        <span className="min-w-0">
          <span className="block truncate font-inter-tight text-sm font-medium leading-4 text-black-900">{user.full_name || "Caretekk patient"}</span>
          {location ? <span className="block truncate font-inter-tight text-xs font-medium leading-4 text-grey-500">{location}</span> : null}
        </span>
      </div>
    </nav>
  );
}

export function PatientTopBar({ unreadCount }: { unreadCount: number }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 hidden min-h-[92px] items-center justify-between gap-6 border-b border-grey-200 bg-white px-10 lg:flex">
      <h1 className="type-heading-3 truncate text-black-500">{patientPageTitle(pathname)}</h1>
      <div className="flex items-center gap-4">
        {/* No search page exists yet: this opens doctor booking, where patients choose a doctor. */}
        <Link
          href="/appointments/book"
          className="flex min-h-[52px] w-[350px] items-center gap-3 rounded-[8px] border-[1.5px] border-grey-200 bg-grey-50 px-3 py-3.5 font-manrope text-sm leading-4 text-grey-400 transition hover:border-grey-400 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus"
        >
          <StarIcon className="size-6 shrink-0" />
          Search doctors and nurses...
        </Link>
        <Link
          href="/messages"
          aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
          className="flex size-[52px] items-center justify-center rounded-[8px] bg-primary-50 text-primary-500 transition hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus"
        >
          <BellNotificationIcon className="size-6" />
        </Link>
      </div>
    </header>
  );
}

/** Phones and tablets: the sidebar's links in a slide-in menu, opened from the top bar. */
export function PatientMobileMenu({ unreadCount }: { unreadCount: number }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [openedAt, setOpenedAt] = useState(pathname);
  // Close once the patient has moved to another page.
  if (open && pathname !== openedAt) setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        onClick={() => {
          setOpenedAt(pathname);
          setOpen(true);
        }}
        className="inline-flex size-11 items-center justify-center rounded-full bg-white text-black-500 ring-1 ring-grey-200 transition hover:text-primary-500 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus lg:hidden"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true" className="size-6">
          <path d="M4 7h16M4 12h16M4 17h10" />
        </svg>
      </button>
      {/* Portalled to <body>: the phone header's backdrop blur would otherwise
          trap this fixed overlay inside the header's own box. */}
      {open ? createPortal(
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} className="absolute inset-0 bg-black-500/40" />
          <nav aria-label="Main navigation" className="absolute inset-y-0 left-0 flex w-[min(320px,86vw)] flex-col overflow-y-auto bg-white pb-6 shadow-xl">
            <div className="flex items-center justify-between px-6 pb-2 pt-6">
              <Image src="/img/logo-dashboard.png" alt={BRAND_NAME} width={112} height={28} />
              <button
                type="button"
                aria-label="Close menu"
                autoFocus
                onClick={() => setOpen(false)}
                className="inline-flex size-10 items-center justify-center rounded-full text-black-500 hover:bg-grey-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true" className="size-6">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <div className="mt-4 px-4">
              <PatientNavLinks unreadCount={unreadCount} />
            </div>
          </nav>
        </div>,
        document.body,
      ) : null}
    </>
  );
}
