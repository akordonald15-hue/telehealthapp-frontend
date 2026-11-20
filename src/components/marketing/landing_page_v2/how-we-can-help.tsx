import { BRAND_SUPPORT_EMAIL } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { images } from "./content";
import { BODY, CONTAINER, H3, ImageSlot, PillLink, SECTION_GAP, SectionPill } from "./ui";

const RING = "absolute rounded-[50%] border-[#DBEAFE]";

export function HowWeCanHelp() {
  return (
    <section id="services" aria-labelledby="lp2-help-title" className={cn(SECTION_GAP, "relative scroll-mt-6 overflow-hidden bg-info-50")}>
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
              <h2 id="lp2-help-title" className={cn(H3, "text-[#0B1C30]")}>
                Care That Meets Your <span className="text-[#1E40AF]">Family’s Needs</span>
              </h2>
              <p className={cn(BODY, "text-[#605F63]")}>
                Every family has different needs, in Caretekk we offer different services which include home health care, elderly
                care, maternal support and profession caregiver. Explore the support that may be right for yours.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PillLink href="/register">Get Started</PillLink>
            <PillLink id="demo" href={`mailto:${BRAND_SUPPORT_EMAIL}?subject=Caretekk%20Demo%20Request`} variant="clear">
              Book a demo
            </PillLink>
          </div>
        </div>

        <div className="relative aspect-[619/636] w-full overflow-hidden rounded-3xl bg-black-500 max-lg:mx-auto max-lg:max-w-[619px]">
          <ImageSlot src={images.howWeCanHelp.pattern} tone="none" className="absolute inset-0 opacity-[0.06]" />
          <ImageSlot
            src={images.howWeCanHelp.photo}
            alt="A surgeon in a mask and cap during a procedure"
            tone="dark"
            sizes="(min-width: 1024px) 515px, 83vw"
            className="absolute left-[8.4%] top-[9.9%] h-[96.07%] w-[83.2%] rounded-3xl"
          />
        </div>
      </div>
    </section>
  );
}
