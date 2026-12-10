import { cn } from "@/lib/utils";
import { images } from "./content";
import { BODY, CONTAINER, H3, ImageSlot, PillLink, SECTION_GAP, SectionPill } from "./ui";

const RING = "absolute rounded-[50%] border-[#DBEAFE]";

export function HowWeCanHelp() {
  return (
    <section id="get-started" aria-labelledby="lp2-help-title" className={cn(SECTION_GAP, "relative scroll-mt-6 overflow-hidden bg-info-50")}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-[1512px] -translate-x-1/2 lg:block">
        <span className={cn(RING, "-left-[120px] -top-[281px] h-[450px] w-[659px] border-[40px]")} />
        <span className={cn(RING, "left-[784px] top-[479px] h-[676px] w-[990px] -rotate-[47.97deg] border-[86px]")} />
      </div>

      <div
        className={cn(
          CONTAINER,
          "relative grid items-center gap-12 py-16 lg:grid-cols-[minmax(0,584px)_minmax(0,619px)] lg:justify-between lg:py-[85px]",
        )}
      >
        <div className="flex flex-col items-start gap-10">
          <div className="flex flex-col items-start gap-6">
            <SectionPill tone="onTint">How we can help</SectionPill>
            <div className="flex max-w-[578px] flex-col gap-4">
              <h2 id="lp2-help-title" className={cn(H3, "text-black-500")}>
                Your family deserves care <span className="text-[#1E40AF]">that doesn’t make them wait.</span>
              </h2>
              <p className={cn(BODY, "text-grey-500 contrast-more:text-grey-700")}>
                Whether you need a doctor’s opinion right now or hands-on care at home, help is closer than you think. Get started
                today.
              </p>
            </div>
          </div>
          <PillLink href="/register">Get Started</PillLink>
        </div>

        <div className="relative aspect-[619/636] w-full overflow-hidden rounded-3xl bg-black-500 max-lg:mx-auto max-lg:max-w-[619px]">
          <ImageSlot
            src={images.howWeCanHelp.pattern}
            tone="none"
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="absolute inset-0 opacity-[0.06]"
          />
          <ImageSlot
            src={images.howWeCanHelp.photo}
            alt="Dr. Effiong Okon smiling in a white coat with a stethoscope"
            tone="dark"
            sizes="(min-width: 1024px) 515px, 83vw"
            className="absolute left-[8.4%] top-[9.9%] h-[96.07%] w-[83.2%] rounded-3xl"
          />
        </div>
      </div>
    </section>
  );
}
