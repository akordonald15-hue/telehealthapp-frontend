"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { ArrowRightIcon, Input, MailIcon, MessageTextIcon, SearchIcon } from "@/components/ds";
import { faqItems } from "@/features/marketing/data";
import { Chip } from "@/features/patient/blocks";
import { BRAND_SUPPORT_EMAIL } from "@/lib/brand";
import { cn } from "@/lib/utils";

// Help & Support, built to the Figma "Help and support" screen. There is no ticket or live-chat
// API, so "My Tickets", "Create a ticket" and "Live chat" are left out; patients reach the care team
// in Messages and support by email. Answers describe how the app works today; don't promise
// timelines or opening hours here that support hasn't agreed.

export const topics = [
  { key: "booking", label: "Booking" },
  { key: "payments", label: "Payment and refunds" },
  { key: "consultations", label: "Consultations" },
  { key: "account", label: "Account" },
  { key: "safety", label: "Safety and verification" },
] as const;

type Topic = (typeof topics)[number]["key"];
export type Faq = { topic: Topic; question: string; answer: string[] };

const landing = (question: string) => faqItems.find((item) => item.question === question)?.answer ?? [];

export const faqs: Faq[] = [
  {
    topic: "booking",
    question: "How do I book a consultation?",
    answer: [
      "Go to Find care, choose a doctor and select Connect Now. Pick a time, tell the doctor what brings you in, then pay.",
      "You can also use Book Appointment, where our assistant asks how you're feeling and recommends a doctor.",
    ],
  },
  {
    topic: "booking",
    question: "Can I reschedule or cancel a booking?",
    answer: [
      "Yes. Open Appointments under My care. You can move a confirmed appointment to another available time, or cancel an appointment before it takes place.",
    ],
  },
  { topic: "booking", question: "What if I need care urgently?", answer: landing("What if I need care urgently, not next week?") },
  { topic: "booking", question: "Do you only serve Akwa Ibom?", answer: landing("Do you only serve Akwa Ibom?") },
  {
    topic: "payments",
    question: "How much does a consultation cost?",
    answer: landing("Is Caretekk more expensive than a regular hospital visit?").slice(0, 1),
  },
  {
    topic: "payments",
    question: "Which payment method should I use?",
    answer: [
      "You don't need to choose. When you continue to pay, Caretekk sets up the payment: you'll either pay securely on Paystack, or get bank transfer details.",
      "If you pay by bank transfer, upload your receipt on the payment page so we can confirm it.",
    ],
  },
  {
    topic: "payments",
    question: "When will I get a refund?",
    answer: [
      "If you're due a refund, our team reviews the booking and processes it. Email us with your booking reference (it starts with CTK-) and we'll keep you updated.",
    ],
  },
  {
    topic: "payments",
    question: "Can I use my referral rewards?",
    answer: [
      "Yes. If you have a reward, you can apply it on the payment step when you book a consultation or a home visit. The amount you'll pay is shown before you pay.",
    ],
  },
  {
    topic: "consultations",
    question: "How does an online consultation work?",
    answer: [
      "Consultations take place in Messages as a secure chat with your doctor. At your appointment time, open the conversation and tell the doctor you're ready; the doctor then starts the consultation.",
      "You can send messages, photos, files and voice notes during the consultation.",
    ],
  },
  {
    topic: "consultations",
    question: "What if the practitioner doesn't join?",
    answer: [
      "If your doctor doesn't start the consultation, email us with your booking reference (it starts with CTK-) and we'll follow up.",
      "After a consultation, if it ended too early or your issue wasn't addressed, you can raise a dispute from the conversation in Messages.",
    ],
  },
  {
    topic: "account",
    question: "How do I update my details?",
    answer: ["Go to Profile and Settings to update your personal details, such as your phone number, date of birth, state and LGA."],
  },
  {
    topic: "account",
    question: "Why do I need to complete my profile before booking?",
    answer: ["Doctors need your name, phone, date of birth, gender, state and LGA before a consultation, so booking asks you to complete your profile first."],
  },
  { topic: "safety", question: "How do I know the doctor or nurse is qualified?", answer: landing("How do I know the doctor or nurse is actually qualified?") },
  { topic: "safety", question: "Is my information safe with Caretekk?", answer: landing("Is my family's information safe with Caretekk?") },
];

/** FAQs in a topic ("all" for every topic) whose question or answer mentions the search text. */
export function filterFaqs(items: Faq[], topic: Topic | "all", search: string) {
  const query = search.trim().toLowerCase();
  return items.filter(
    (item) => (topic === "all" || item.topic === topic) && (!query || [item.question, ...item.answer].some((text) => text.toLowerCase().includes(query))),
  );
}

function PlusIcon({ open }: { open: boolean }) {
  return (
    <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-black-500 text-white">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5">
        <path d="M5 12h14" />
        {open ? null : <path d="M12 5v14" />}
      </svg>
    </span>
  );
}

function FaqItem({ item }: { item: Faq }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li className="rounded-[20px] bg-white shadow-[0_4px_20px_-12px_rgba(15,23,42,0.18)]">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((value) => !value)}
          className="flex w-full items-center justify-between gap-4 rounded-[20px] px-5 py-6 text-left focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus sm:px-8"
        >
          <span className="font-manrope text-lg font-medium leading-6 text-black-500 sm:text-xl">{item.question}</span>
          <PlusIcon open={open} />
        </button>
      </h3>
      <div id={id} hidden={!open} className="type-input-text grid gap-3 px-5 pb-6 text-grey-500 sm:px-8">
        {item.answer.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </li>
  );
}

function ContactCard({ icon: Icon, title, children, href, external }: { icon: React.ComponentType<{ className?: string }>; title: string; children: React.ReactNode; href: string; external?: boolean }) {
  const className =
    "group grid content-start gap-5 rounded-[20px] border border-grey-200 bg-white p-6 transition hover:border-primary-200 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus sm:p-8";
  const body = (
    <>
      <span className="flex size-[52px] items-center justify-center rounded-[8px] bg-primary-50 text-primary-500">
        <Icon className="size-6" />
      </span>
      <span className="grid gap-2">
        <span className="flex items-center gap-2 font-manrope text-lg font-medium text-black-500">
          {title}
          <ArrowRightIcon className="size-5 text-primary-500 transition group-hover:translate-x-0.5" />
        </span>
        <span className="type-input-text text-grey-500">{children}</span>
      </span>
    </>
  );
  return external ? (
    <a href={href} className={className}>
      {body}
    </a>
  ) : (
    <Link href={href} className={className}>
      {body}
    </Link>
  );
}

export function HelpSupport() {
  const [topic, setTopic] = useState<Topic | "all">("all");
  const [search, setSearch] = useState("");
  const shown = filterFaqs(faqs, topic, search);

  return (
    <div className="grid gap-[30px] lg:mt-5">
      <section aria-labelledby="help-title" className="grid gap-6 rounded-[20px] border border-grey-200 bg-white px-5 py-6 sm:px-[60px] sm:py-10">
        <h2 id="help-title" className="type-page-title font-semibold! text-black">
          How can we help?
        </h2>
        <label className="relative block">
          <span className="sr-only">Search help</span>
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-6 -translate-y-1/2 text-grey-400" />
          <Input type="search" fieldSize="md" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search questions" className="min-h-[52px]! pl-12!" />
        </label>
        <div role="group" aria-label="Topics" className="flex flex-wrap gap-2.5">
          <Chip selected={topic === "all"} onClick={() => setTopic("all")}>
            All topics
          </Chip>
          {topics.map((item) => (
            <Chip key={item.key} selected={topic === item.key} onClick={() => setTopic(item.key)}>
              {item.label}
            </Chip>
          ))}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <ContactCard icon={MessageTextIcon} title="Message your care team" href="/messages">
          Questions about a consultation? Chat with your doctor or nurse in Messages.
        </ContactCard>
        <ContactCard icon={MailIcon} title="Email us" href={`mailto:${BRAND_SUPPORT_EMAIL}`} external>
          {BRAND_SUPPORT_EMAIL}
          <span className="block">For payment, account or safety issues. Include your booking reference if you have one.</span>
        </ContactCard>
      </div>

      <section aria-labelledby="faq-title" className="grid gap-6">
        <h2 id="faq-title" className="type-page-title font-semibold! text-black">
          Frequently asked questions
        </h2>
        {shown.length ? (
          <ul className="grid gap-4">
            {shown.map((item) => (
              <FaqItem key={item.question} item={item} />
            ))}
          </ul>
        ) : (
          <div className={cn("grid justify-items-center gap-3 rounded-[20px] border border-grey-200 bg-white px-6 py-14 text-center")}>
            <p className="type-section-heading text-black">No answers match</p>
            <p className="type-input-text max-w-md text-grey-500">
              Try another word, or email us at{" "}
              <a href={`mailto:${BRAND_SUPPORT_EMAIL}`} className="text-primary-500 underline">
                {BRAND_SUPPORT_EMAIL}
              </a>
              .
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
