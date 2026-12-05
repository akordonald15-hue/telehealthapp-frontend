import { Star } from "lucide-react";

import { cn } from "@/lib/utils";
import { markRepeats, testimonialRows, type Testimonial } from "./content";
import { Marquee } from "./marquee";
import { CONTAINER, H3, ImageSlot, SECTION_GAP, SectionPill } from "./ui";

const rowSettings = [
  { durationSeconds: 50, offset: 234, reverse: false },
  { durationSeconds: 66, offset: 556, reverse: true },
  { durationSeconds: 50, offset: 234, reverse: false },
];

const rows = markRepeats(testimonialRows);

function TestimonialCard({ testimonial, repeat }: { testimonial: Testimonial; repeat: boolean }) {
  return (
    <li
      aria-hidden={repeat ? true : undefined}
      className="flex w-[min(620px,100vw_-_2.5rem)] shrink-0 flex-col gap-6 rounded-3xl bg-white p-6 shadow-[0_10px_100px_0_rgb(0_0_0/0.05)]"
    >
      <div className="flex items-center gap-4">
        <ImageSlot src={testimonial.avatar} sizes="56px" className="size-12 shrink-0 rounded-full sm:size-14" />
        <div className="min-w-0 flex-1">
          <p className="text-[18px] leading-6 font-medium text-black">{testimonial.name}</p>
          <p className="mt-0.5 text-base leading-5 font-medium text-[#888888] contrast-more:text-grey-700">{testimonial.detail}</p>
        </div>
        <div role="img" aria-label="Rated 5 out of 5" className="flex shrink-0 gap-0.5 text-[#FF7F22]">
          {[0, 1, 2, 3, 4].map((star) => (
            <Star key={star} aria-hidden="true" className="size-4 fill-current sm:size-6" strokeWidth={0} />
          ))}
        </div>
      </div>
      <hr className="border-[#E9EFF5]" />
      <blockquote className="text-base leading-6 font-medium text-black-500 sm:text-[18px]">{testimonial.quote}</blockquote>
    </li>
  );
}

export function Testimonials() {
  return (
    <section id="testimonials" aria-labelledby="lp2-testimonials-title" className={cn(SECTION_GAP, "scroll-mt-6")}>
      <div className={cn(CONTAINER, "flex flex-col items-center gap-6 text-center")}>
        <SectionPill>Testimonials</SectionPill>
        <h2 id="lp2-testimonials-title" className={cn(H3, "text-black-500")}>
          Real stories from our patience
        </h2>
      </div>

      <div className="mt-10 flex flex-col gap-6 lg:mt-[60px] lg:pb-[60px]">
        {rows.map((row, index) => (
          <Marquee
            key={index}
            {...rowSettings[index]}
            label={`Testimonials, row ${index + 1}`}
            repeated={row.every((card) => card.repeat)}
            trackClassName="gap-6 pr-6"
          >
            {row.map((card, cardIndex) => (
              <TestimonialCard key={cardIndex} testimonial={card.item} repeat={card.repeat} />
            ))}
          </Marquee>
        ))}
      </div>
    </section>
  );
}
