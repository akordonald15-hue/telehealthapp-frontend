import { cn } from "@/lib/utils";
import { steps } from "./content";
import { Accent, BODY, CARD_TITLE, CONTAINER, SECTION_GAP, SectionHeader } from "./ui";

const tones = {
  green: { row: "border-success-200 bg-success-50", dot: "bg-success-500", bar: "bg-success-200", softBar: "bg-success-100" },
  yellow: { row: "border-warning-200 bg-[#FFF7E5]", dot: "bg-warning-500", bar: "bg-[#FFD480]", softBar: "bg-[#FFEECC]" },
  blue: { row: "border-primary-200 bg-info-50", dot: "bg-info-500", bar: "bg-info-300", softBar: "bg-info-100" },
  grey: { row: "border-grey-300 bg-grey-100", dot: "bg-grey-500", bar: "bg-grey-300", softBar: "bg-success-100" },
};

function SkeletonRow({ tone, className }: { tone: keyof typeof tones; className: string }) {
  const styles = tones[tone];

  return (
    <div className={cn("absolute inset-x-[18px] flex h-[69px] gap-[13px] rounded-2xl border pl-[19px] pr-7 pt-4", styles.row, className)}>
      <span className={cn("size-3.5 shrink-0 rounded-full", styles.dot)} />
      <span className="flex flex-1 flex-col gap-2.5">
        <span className={cn("h-3 rounded-lg", styles.bar)} />
        <span className={cn("h-3 rounded-lg", styles.softBar)} />
      </span>
    </div>
  );
}

export function Steps() {
  return (
    <section id="how-it-works" className={cn(CONTAINER, SECTION_GAP, "scroll-mt-6")}>
      <SectionHeader
        pill="How to get started?"
        title={
          <>
            Contact or Book care <Accent>in just 3 steps</Accent>
          </>
        }
        description="With caretekk you can find care solutions with a personal approach, clear communication, and a commitment to treating every individual"
        descriptionClassName="text-[#605F63]"
      />

      <ol className="mt-10 grid gap-8 lg:mt-[59px] lg:grid-cols-3">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="relative h-[512px] overflow-hidden rounded-3xl bg-grey-50 max-lg:mx-auto max-lg:w-full max-lg:max-w-[480px]"
          >
            <div aria-hidden="true" className="absolute inset-x-6 top-[83px] h-[328px] rounded-3xl bg-white">
              <SkeletonRow tone={step.tone} className="top-[35px]" />
              <SkeletonRow tone={step.tone} className="top-[118px]" />
              <SkeletonRow tone="grey" className="top-[201px]" />
            </div>

            <div className="absolute inset-x-0 bottom-0 flex h-[180px] flex-col items-center gap-3 bg-grey-50 px-[25px] pt-[38px] text-center shadow-[0_-24px_30px_0_#F9FAFB]">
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
        ))}
      </ol>
    </section>
  );
}
