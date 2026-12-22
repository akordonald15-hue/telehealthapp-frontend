import { platformHighlights, serviceOffers, trustCards } from "@/features/marketing/data";
import { cn } from "@/lib/utils";
import { CardSlider } from "./card-slider";
import { ReadMore } from "./read-more";
import { Accent, BODY, CONTAINER, ImageSlot, PillLink, SECTION_GAP, SectionHeader } from "./ui";

// Copy is shared with the live (v1) landing page through features/marketing/data, so both say the same thing.

const accountability = trustCards.find((card) => card.title === "Real Accountability");
const highlights = [...platformHighlights.map(({ title, text }) => ({ title, text })), ...(accountability ? [accountability] : [])];

const CARD = "flex flex-col gap-3 rounded-3xl border p-6 lg:p-8";
const tone = (index: number) =>
  index === 0 ? "border-primary-500 bg-primary-500 text-white" : "border-grey-200 bg-info-50 text-black-500";
const textTone = (index: number) => (index === 0 ? "text-[#EFF6FF]" : "text-grey-500");

function HighlightCard({ item, index, className }: { item: (typeof highlights)[number]; index: number; className?: string }) {
  return (
    <li className={cn(CARD, tone(index), className)}>
      <h3 className="line-clamp-2 min-h-14 font-manrope xl:min-h-0 text-xl leading-7 font-bold">{item.title}</h3>
      <ReadMore
        text={item.text}
        className={cn("text-base leading-6", textTone(index))}
        buttonClassName={index === 0 ? "text-white" : "text-primary-500"}
      />
    </li>
  );
}

export function PlatformHighlights() {
  return (
    <section aria-labelledby="lp2-platform-title" className={cn(CONTAINER, SECTION_GAP)}>
      <SectionHeader
        pill="Solution"
        title={
          <span id="lp2-platform-title">
            One platform. <Accent>Two ways to get real care.</Accent>
          </span>
        }
      />
      {/* Every card is the same size: the title has room for two lines, the text shows three, and "Read more" opens the rest.
          Phones swipe through one card at a time; tablets and up show a grid whose rows all match the tallest. */}
      <CardSlider label="Ways Caretekk helps" className="mt-10 sm:hidden" trackClassName="gap-4">
        {highlights.map((item, index) => (
          <HighlightCard key={item.title} item={item} index={index} className="w-[85%] shrink-0" />
        ))}
      </CardSlider>

      <ul className="mt-10 hidden auto-rows-fr gap-4 sm:grid sm:grid-cols-2 lg:mt-14 lg:grid-cols-3 lg:gap-6">
        {highlights.map((item, index) => (
          <HighlightCard key={item.title} item={item} index={index} />
        ))}
      </ul>
    </section>
  );
}

export function Services() {
  return (
    <section id="services" aria-labelledby="lp2-services-title" className={cn(CONTAINER, SECTION_GAP, "scroll-mt-6")}>
      <SectionHeader
        pill="Our Services"
        title={
          <span id="lp2-services-title">
            What our <Accent>platform offers.</Accent>
          </span>
        }
      />
      <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:mt-14">
        {serviceOffers.map((service) => (
          <li key={service.title} className="flex flex-col overflow-hidden rounded-3xl border border-grey-200 bg-white">
            <ImageSlot
              src={service.image}
              alt={service.alt}
              sizes="(min-width: 768px) 50vw, 100vw"
              className="aspect-[16/9] w-full"
            />
            <div className="flex flex-1 flex-col items-start gap-4 p-6 lg:p-8">
              <h3 className="font-manrope text-2xl leading-8 font-bold text-black-500">{service.title}</h3>
              <p className={cn(BODY, "flex-1 text-grey-500 contrast-more:text-grey-700")}>{service.text}</p>
              <PillLink href={service.href} className="h-12! px-6! text-base!">
                {service.cta}
              </PillLink>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
