import Image from "next/image";
import { BadgeCheck, CircleCheck, ClipboardList, HandHeart, Lock, Mail, Stethoscope } from "lucide-react";

import { cn } from "@/lib/utils";
import { steps } from "./content";
import styles from "./steps.module.css";
import { Accent, BODY, CARD_TITLE, CONTAINER, SECTION_GAP, SectionHeader } from "./ui";

const FIELD = "flex h-10 items-center gap-2 rounded-xl border bg-white px-3 text-sm text-black-500";
const LABEL = "text-xs font-medium text-grey-500";
const SCREEN_TITLE = "text-[15px] leading-5 font-semibold text-black-500";

function ScreenHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <Image src="/img/footer/logo-mark.png" alt="" width={63} height={44} className="h-6 w-[calc(1.5rem*63/44)] shrink-0" />
      <div className="min-w-0">
        <p className={SCREEN_TITLE}>{title}</p>
        {subtitle ? <p className="truncate text-xs text-grey-500">{subtitle}</p> : null}
      </div>
    </div>
  );
}

// Step 1: the sign-up form, with the email typing itself in.
function SignUpScreen() {
  return (
    <div className="flex h-full flex-col gap-3 p-5">
      <ScreenHeader title="Create your account" subtitle="It takes less than a minute" />
      <div className="mt-1 flex flex-col gap-1.5">
        <span className={LABEL}>Email address</span>
        <div className={cn(FIELD, "border-success-300 shadow-[0_0_0_3px] shadow-success-100")}>
          <Mail className="size-4 shrink-0 text-success-500" strokeWidth={1.75} />
          <span className={cn(styles.typing, "whitespace-nowrap")}>amaka@example.com</span>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className={LABEL}>Password</span>
        <div className={cn(FIELD, "border-grey-200")}>
          <Lock className="size-4 shrink-0 text-grey-400" strokeWidth={1.75} />
          <span className="tracking-[0.2em] text-grey-500">••••••••</span>
        </div>
      </div>
      <span
        className={cn(
          styles.press,
          "mt-auto flex h-10 items-center justify-center rounded-full bg-success-500 text-sm font-semibold text-white",
        )}
      >
        Create account
      </span>
    </div>
  );
}

const CODE = ["4", "8", "2", "9", "1", "6"];

// Step 2: the 6-digit code filling in, then the email is verified.
function ConfirmEmailScreen() {
  return (
    <div className="flex h-full flex-col gap-4 p-5">
      <div className="flex items-center gap-2.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#FFF7E5] text-warning-500">
          <Mail className="size-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <p className={SCREEN_TITLE}>Check your email</p>
          <p className="truncate text-xs text-grey-500">We sent a 6-digit code to amaka@example.com</p>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-6 gap-1.5 sm:gap-2">
        {CODE.map((digit, index) => (
          <span
            key={index}
            className="flex h-12 items-center justify-center rounded-xl border border-warning-200 bg-[#FFF7E5] text-xl font-semibold text-black-500"
          >
            <span className={styles.digit} style={{ animationDelay: `${0.3 + index * 0.35}s` }}>
              {digit}
            </span>
          </span>
        ))}
      </div>
      <p className="text-center text-xs text-grey-500">
        Didn’t get it? <span className="font-medium text-warning-600">Resend code</span>
      </p>
      <span
        className={cn(
          styles.verified,
          "mt-auto flex h-10 items-center justify-center gap-2 rounded-full bg-success-50 text-sm font-semibold text-success-600",
        )}
      >
        <BadgeCheck className="size-5" strokeWidth={1.75} />
        Email verified
      </span>
    </div>
  );
}

const CARE_PATHS = [
  { label: "Book a doctor", detail: "Video consultation", Icon: Stethoscope },
  { label: "Request a nurse", detail: "Home visit", Icon: HandHeart },
  { label: "Start a care check-in", detail: "Answer a few questions", Icon: ClipboardList },
];

// Step 3: the three ways into care, with the selection moving between them.
function CarePathScreen() {
  return (
    <div className="flex h-full flex-col gap-3 p-5">
      <ScreenHeader title="How can we help today?" />
      <ul className="mt-1 flex flex-col gap-2.5">
        {CARE_PATHS.map(({ label, detail, Icon }, index) => (
          <li key={label} className="relative flex h-[58px] items-center gap-3 rounded-xl border border-grey-200 px-3">
            {/* The highlight takes turns: each option starts its share of the 6s loop 2s after the one before. */}
            <span
              className={cn(
                styles.choice,
                "absolute -inset-px rounded-xl border-2 border-info-500 bg-info-50",
                index > 0 && "opacity-0",
              )}
              style={{ animationDelay: `${-((6 - index * 2) % 6)}s` }}
            >
              <CircleCheck className="absolute top-1/2 right-3 size-5 -translate-y-1/2 fill-info-500 text-white" strokeWidth={2} />
            </span>
            <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-info-100 text-info-600">
              <Icon className="size-[18px]" strokeWidth={1.75} />
            </span>
            <span className="relative min-w-0">
              <span className="block truncate text-sm font-semibold text-black-500">{label}</span>
              <span className="block truncate text-xs text-grey-500">{detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const SCREENS = [SignUpScreen, ConfirmEmailScreen, CarePathScreen];

export function Steps() {
  return (
    <section id="how-it-works" className={cn(CONTAINER, SECTION_GAP, "scroll-mt-6")}>
      <SectionHeader
        pill="How it works"
        title={
          <>
            Care in <Accent>three simple steps</Accent>
          </>
        }
        description="With Caretekk you can find care solutions with a personal approach, clear communication, and a commitment to treating every individual"
        descriptionClassName="text-[#605F63]"
      />

      <ol className="mt-10 grid gap-8 lg:mt-[59px] lg:grid-cols-3">
        {steps.map((step, index) => {
          const Screen = SCREENS[index];

          return (
            <li
              key={step.title}
              data-loop
              className="relative flex h-[512px] flex-col overflow-hidden rounded-3xl bg-grey-50 max-lg:mx-auto max-lg:w-full max-lg:max-w-[480px]"
            >
              {/* A simplified picture of the real screen for this step; the title and text below say the same in words. */}
              <div
                aria-hidden="true"
                className="mx-6 mt-12 h-[284px] shrink-0 overflow-hidden rounded-3xl border border-grey-100 bg-white shadow-[0_12px_32px_-12px_rgb(16_24_40/0.12)]"
              >
                <Screen />
              </div>

              <div className="flex flex-1 flex-col items-center gap-3 px-[25px] pt-8 text-center">
                <h3 className={cn(CARD_TITLE, "text-black-500")}>{step.title}</h3>
                <p className={cn(BODY, "text-grey-500", step.descriptionClassName)}>{step.description}</p>
              </div>

              <span
                aria-hidden="true"
                className="absolute -left-3 -top-0.5 flex size-[59px] items-center justify-center rounded-full bg-primary-500 font-manrope text-[26px] leading-[1.5] font-extrabold text-white"
              >
                {index + 1}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
