import type { CSSProperties } from "react";
import { ArrowDownUp, ArrowLeft, BadgeCheck, Check, EllipsisVertical, MessageSquareText, Share2, ShieldCheck, Star, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { ChatThread, SwapChips, type ChatItem } from "./chat-animations";
import { NotificationChip } from "./notification-chip";
import { images } from "./content";
import { Accent, BODY, CARD_TITLE, CONTAINER, ImageSlot, SECTION_GAP, SectionHeader } from "./ui";

// The mock-ups are drawn on a 640px-wide stage; --u is one design pixel at the card's current width.
const STAGE = { "--u": "calc(100cqw / 640)" } as CSSProperties;
const u = (n: number) => `calc(var(--u) * ${n})`;
const pos = (x: number, y: number): CSSProperties => ({ left: u(x), top: u(y) });
const size = (w: number, h: number): CSSProperties => ({ width: u(w), height: u(h) });
const type = (fontSize: number, lineHeight: number): CSSProperties => ({ fontSize: u(fontSize), lineHeight: u(lineHeight) });

const CHIP = "absolute [--c:calc(var(--u)*1.344)]";

// Zoomed and anchored left so the doctor's face sits beside the doctor card instead of behind it.
const PHOTO_FRAME: CSSProperties = { width: "136%", aspectRatio: "1769 / 2211", top: "min(0px, calc(33% - 47.5cqw))" };

const inboxMessages = [
  "I need a caregiver to take care of my sick mom",
  "Can a nurse come home to check my dad’s blood pressure?",
  "I’d like to book a doctor’s visit for my daughter today",
];

const chatItems: ChatItem[] = [
  { author: "Emem Nyong", text: "I need a nurse who would administer treatment for my mom for 4 weeks", sentAt: "2:30pm" },
  { author: "Doctor Mike", text: "A nurse can start tomorrow morning. Shall I book the first visit?", sentAt: "2:31pm" },
  { author: "Emem Nyong", text: "Yes please. Mornings work best for us, thank you doctor", sentAt: "2:32pm" },
];

const stats = [
  { label: "Active Patient", value: "200", delta: "+60 added this month", deltaClassName: "text-success-500" },
  { label: "Inpatient", value: "5", delta: "+1 added this month", deltaClassName: "text-danger-500" },
  { label: "Emergency cases", value: "40", delta: "+60 added this month", deltaClassName: "text-success-500" },
  { label: "HMO Patients", value: "50", delta: "+10 added this month", deltaClassName: "text-success-500" },
];

function DashboardMock() {
  return (
    <div className="absolute overflow-hidden bg-grey-50 font-medium" style={{ ...pos(62, 102), ...size(412, 400), borderRadius: u(24) }}>
      <div className="flex items-center justify-between border-b border-grey-200 bg-white" style={{ height: u(89), paddingInline: u(14) }}>
        <div>
          <p className="text-grey-500" style={type(10, 12)}>
            Caretekk
          </p>
          <p className="text-black" style={{ ...type(18, 24), marginTop: u(4) }}>
            Patient
          </p>
        </div>
        <span
          className="flex items-center bg-primary-500 text-white"
          style={{ ...type(12, 16), height: u(32), paddingInline: u(20), borderRadius: u(8) }}
        >
          Add Patient
        </span>
      </div>

      <div className="grid grid-cols-2" style={{ columnGap: u(12), rowGap: u(14), padding: `${u(24)} ${u(14)} 0` }}>
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="border border-grey-200 bg-white"
            style={{ height: u(96), borderRadius: u(12), padding: `${u(14)} ${u(16)}` }}
          >
            <p className="text-grey-500" style={type(10, 12)}>
              {stat.label}
            </p>
            <p className="font-manrope font-bold tracking-[-0.01em] text-black-500" style={{ ...type(24, 28), marginTop: u(8) }}>
              {stat.value}
            </p>
            <p className={stat.deltaClassName} style={{ ...type(10, 12), marginTop: u(8) }}>
              {stat.delta}
            </p>
          </div>
        ))}
      </div>

      <div className="flex" style={{ gap: u(11), padding: `${u(24)} ${u(14)} 0` }}>
        <div
          className="flex min-w-0 flex-1 items-center border-[1.5px] border-grey-200 bg-white"
          style={{ height: u(52), borderRadius: u(8), gap: u(12), paddingInline: u(12) }}
        >
          <Star className="shrink-0 text-black-500" strokeWidth={1.5} style={size(24, 24)} />
          <span className="truncate font-manrope font-normal text-grey-400" style={type(14, 16)}>
            Search names, patients, HMOs...
          </span>
        </div>
        <div
          className="flex shrink-0 items-center justify-center border-[1.5px] border-grey-200 bg-white text-black-500"
          style={{ ...size(51, 52), borderRadius: u(8) }}
        >
          <ArrowDownUp strokeWidth={1.5} style={size(24, 24)} />
        </div>
      </div>
    </div>
  );
}

function DashboardCard() {
  return (
    <article className="@container relative flex flex-col overflow-hidden rounded-3xl bg-primary-500 max-lg:mx-auto max-lg:w-full max-lg:max-w-[640px]">
      <ImageSlot
        src={images.whyChoose.pattern}
        tone="none"
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="absolute inset-0 opacity-10"
      />

      <div className="relative px-6 pb-[39px] pt-10 sm:px-8 sm:pt-14">
        <h3 className={cn(CARD_TITLE, "text-white")}>Fast, Honest Timing</h3>
        <p className={cn(BODY, "mt-4 max-w-[544px] text-[#DBEAFE]")}>
          Doctors confirm quickly, subject to availability. Homecare visits are matched same-day where we serve and when slots are open.
        </p>
      </div>

      <div aria-hidden="true" className="relative mt-auto" style={{ ...STAGE, height: u(486) }}>
        <div className="absolute bg-info-500" style={{ ...pos(32, 44), ...size(385, 497), borderRadius: u(24) }} />
        <DashboardMock />
        <SwapChips
          title="New message"
          time="3hs"
          messages={inboxMessages}
          className={CHIP}
          style={{ ...pos(246, 320), height: u(92) }}
        />
        <NotificationChip
          title="New message"
          body="I need a caregiver to take care of my sick mom"
          time="3hs"
          className={CHIP}
          style={pos(62, 0)}
        />
      </div>
    </article>
  );
}

function DoctorMock() {
  return (
    <div className="absolute bg-white" style={{ ...pos(84, 56), ...size(265, 258), borderRadius: u(16) }}>
      <ImageSlot
        src={images.whyChoose.doctor}
        tone="none"
        sizes="240px"
        className="absolute bg-[#BFDBFE]"
        imageClassName="object-[50%_25%]"
        style={{ ...pos(13, 12), ...size(240, 148), borderRadius: u(16) }}
      />

      <div className="absolute" style={pos(13, 172)}>
        <p className="font-medium text-black" style={type(16, 16)}>
          Doctor Mike
        </p>
        <p className="font-sans font-normal text-[#605F63]" style={type(10.75, 16)}>
          Sept, 20th 2026, 05: 30pm
        </p>
      </div>
      <EllipsisVertical className="absolute text-black-500" strokeWidth={1.5} style={{ ...pos(229, 173), ...size(24, 24) }} />

      <div className="absolute grid grid-cols-2 font-semibold" style={{ ...pos(13, 214), ...size(240, 32), gap: u(8), ...type(12, 16) }}>
        <span className="flex items-center bg-primary-500 text-white" style={{ borderRadius: u(8), paddingLeft: u(8), gap: u(8) }}>
          <ArrowLeft strokeWidth={1.5} style={size(24, 24)} />
          Join
        </span>
        <span className="flex items-center bg-info-100 text-primary-500" style={{ borderRadius: u(8), paddingLeft: u(8), gap: u(8) }}>
          <ArrowLeft strokeWidth={1.5} style={size(24, 24)} />
          Message
        </span>
      </div>
    </div>
  );
}

function ConsultCard() {
  return (
    <article className="@container relative flex flex-col overflow-hidden rounded-3xl max-lg:mx-auto max-lg:w-full max-lg:max-w-[640px]">
      <ImageSlot
        src={images.whyChoose.photo}
        alt="A smiling doctor in blue scrubs with a stethoscope"
        tone="dark"
        sizes="(min-width: 1024px) 68vw, (min-width: 640px) 870px, 136vw"
        className="absolute left-0"
        style={PHOTO_FRAME}
      />

      <div aria-hidden="true" className="relative" style={{ ...STAGE, height: u(536) }}>
        <span
          className="absolute flex items-center justify-center rounded-full bg-[#EFEFEF] text-black-500"
          style={{ ...pos(32, 163), ...size(44, 44) }}
        >
          <Share2 strokeWidth={1.5} style={size(24, 24)} />
        </span>
        <DoctorMock />
        <ChatThread items={chatItems} className={CHIP} style={pos(84, 437)} />
      </div>

      <div className="relative mx-5 mb-6 mt-auto flex min-h-[123px] items-center gap-2.5 rounded-3xl border border-white bg-white/10 px-6 py-[15px] backdrop-blur-md sm:mx-8">
        <span
          aria-hidden="true"
          className="flex size-[66px] shrink-0 items-center justify-center rounded-xl border border-[#727277]/25 bg-[#737373]"
        >
          <MessageSquareText className="size-10 fill-white text-[#737373]" strokeWidth={1.5} />
        </span>
        <div>
          <h3 className="font-manrope text-[20px] leading-[1.5] font-bold text-white">Book and chat with doctors in minutes</h3>
          <p className={cn(BODY, "text-[#EFF6FF]")}>Consult a licensed doctor online, from anywhere in Nigeria</p>
        </div>
      </div>
    </article>
  );
}

type TextCardProps = { title: string; copy: string; copyClassName: string; Icon: LucideIcon; checks: string[]; wide?: boolean };

// The checks repeat what the copy already promises, as quick badges that fill the card on wide screens.
function TextCard({ title, copy, copyClassName, Icon, checks, wide = false }: TextCardProps) {
  return (
    <article
      className={cn(
        "flex flex-col gap-6 rounded-3xl bg-grey-50 p-6 sm:p-7 lg:p-8",
        wide && "lg:flex-row lg:items-center lg:justify-between lg:gap-10",
      )}
    >
      <div>
        <span aria-hidden="true" className="mb-4 flex size-11 items-center justify-center rounded-full bg-primary-50 text-primary-500 lg:mb-5 lg:size-12">
          <Icon className="size-5 lg:size-6" strokeWidth={1.75} />
        </span>
        <h3 className={cn(CARD_TITLE, "text-black-500 max-lg:text-[22px]!")}>{title}</h3>
        <p className={cn(BODY, "mt-2 text-grey-500 max-lg:text-base! lg:mt-3", copyClassName)}>{copy}</p>
      </div>
      <ul className={cn("flex flex-wrap gap-2", wide && "lg:shrink-0 lg:flex-col lg:items-start lg:gap-3")}>
        {checks.map((check) => (
          <li
            key={check}
            className="flex items-center gap-2 rounded-full border border-grey-200 bg-white py-1.5 pl-1.5 pr-3.5 text-sm leading-5 font-medium text-black-500"
          >
            <span aria-hidden="true" className="flex size-6 items-center justify-center rounded-full bg-success-50 text-success-500">
              <Check className="size-3.5" strokeWidth={2.5} />
            </span>
            {check}
          </li>
        ))}
      </ul>
    </article>
  );
}

export function WhyChoose() {
  return (
    <section id="why-caretekk" className={cn(CONTAINER, SECTION_GAP, "scroll-mt-6")}>
      <SectionHeader
        pill="Why choose Caretekk?"
        pillTone="primary"
        title={
          <>
            A Better <Accent>place to get care</Accent> that puts your family first
          </>
        }
        description="With Caretekk you can find care solutions with a personal approach, clear communication, and a commitment to treating every individual"
      />

      <div className="mt-10 flex flex-col gap-8 lg:mt-[59px]">
        <div className="grid gap-8 lg:grid-cols-2">
          <DashboardCard />
          <ConsultCard />
        </div>
        <div className="grid gap-4 max-lg:mx-auto max-lg:w-full max-lg:max-w-[640px] sm:grid-cols-2 sm:gap-6 lg:grid-cols-[461fr_819fr] lg:gap-8">
          <TextCard
            Icon={ShieldCheck}
            title="Safety First"
            copy="Identity verification and strict clinical protocols on every visit."
            copyClassName="max-w-[405px]"
            checks={["ID verified", "Clinical protocols"]}
          />
          <TextCard
            Icon={BadgeCheck}
            title="Vetted Professionals"
            copy="Licensed, credential-checked, and interviewed before joining Caretekk."
            copyClassName="max-w-[520px]"
            checks={["Licensed", "Credential-checked", "Interviewed"]}
            wide
          />
        </div>
      </div>
    </section>
  );
}
