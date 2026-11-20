"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { faqItems } from "./content";
import { Accent, BODY, CONTAINER, H3, SECTION_GAP, SectionPill } from "./ui";

const ROW = "flex w-full items-center justify-between gap-4 px-6 py-[25.5px] text-left sm:px-8";
const QUESTION = "text-base leading-6 font-medium text-[#0B1C30] sm:text-[18px]";

function PlusIcon({ open = false }: { open?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full bg-black-500 text-white transition-transform",
        open && "rotate-45",
      )}
    >
      <Plus className="size-5" strokeWidth={1.5} />
    </span>
  );
}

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
            From signing up to booking an appointment Caretekk got you covered
          </p>
        </div>
      </div>

      <ul className="flex flex-col gap-6">
        {faqItems.map((item, index) => {
          const open = openIndex === index;
          const panelId = `lp2-faq-panel-${index}`;

          return (
            <li key={index} className="rounded-3xl bg-info-50 shadow-100">
              {item.answer ? (
                <>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(open ? null : index)}
                    className={cn(ROW, "rounded-3xl outline-none focus-visible:shadow-[0_0_0_3px_#AEB6FB]")}
                  >
                    <span className={QUESTION}>{item.question}</span>
                    <PlusIcon open={open} />
                  </button>
                  <div id={panelId} hidden={!open} className={cn(BODY, "px-6 pb-7 text-grey-500 sm:px-8")}>
                    {item.answer}
                  </div>
                </>
              ) : (
                <div className={ROW}>
                  <span className={QUESTION}>{item.question}</span>
                  <PlusIcon />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
