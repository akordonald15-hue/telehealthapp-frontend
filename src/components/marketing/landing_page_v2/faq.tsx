"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";

import { faqItems } from "@/features/marketing/data";
import { cn } from "@/lib/utils";
import { Accent, BODY, CONTAINER, H3, SECTION_GAP, SectionPill } from "./ui";

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section
      id="faq"
      aria-labelledby="lp2-faq-title"
      className={cn(CONTAINER, SECTION_GAP, "grid scroll-mt-6 gap-10 lg:grid-cols-[minmax(0,524px)_minmax(0,677px)] lg:justify-between")}
    >
      <div className="flex flex-col items-start gap-6">
        <SectionPill>FAQ</SectionPill>
        <div className="flex flex-col gap-4">
          <h2 id="lp2-faq-title" className={cn(H3, "text-black-500")}>
            Got questions? <br />
            <Accent>We’ve got you covered</Accent>
          </h2>
          <p className={cn(BODY, "max-w-[484px] text-grey-500")}>
            From signing up to booking an appointment, Caretekk has you covered
          </p>
        </div>
      </div>

      <ul className="flex flex-col gap-6">
        {faqItems.map((item, index) => {
          const open = openIndex === index;
          const panelId = `lp2-faq-panel-${index}`;

          return (
            <li key={item.question} className="rounded-3xl bg-info-50 shadow-100">
              <h3>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(open ? null : index)}
                  className={cn(
                    "flex w-full items-center justify-between gap-4 rounded-3xl px-6 py-[25.5px] text-left outline-none transition-colors focus-visible:shadow-[0_0_0_3px_#AEB6FB] sm:px-8",
                    open && "rounded-b-none bg-grey-50",
                  )}
                >
                  <span className="text-base leading-6 font-medium text-[#0B1C30] sm:text-[18px]">{item.question}</span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full",
                      open ? "text-black-500" : "bg-black-500 text-white",
                    )}
                  >
                    {open ? <Minus className="size-5" strokeWidth={1.5} /> : <Plus className="size-5" strokeWidth={1.5} />}
                  </span>
                </button>
              </h3>
              <div id={panelId} hidden={!open} className={cn(BODY, "space-y-3 px-6 pb-9 pt-6 text-black-500 sm:px-8")}>
                {item.answer.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
