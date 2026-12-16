import { Star } from "lucide-react";

import { cn } from "@/lib/utils";
import { markRepeats, testimonialRows, type Testimonial } from "./content";
import { CardSlider } from "./card-slider";
import { Marquee } from "./marquee";
import { CONTAINER, H3, SECTION_GAP, SectionPill } from "./ui";

const rowSettings = [
  { durationSeconds: 50, offset: 234, reverse: false },
  { durationSeconds: 66, offset: 556, reverse: true },
  { durationSeconds: 50, offset: 234, reverse: false },
];

const rows = markRepeats(testimonialRows);
const stories = rows.flat().filter((card) => !card.repeat).map((card) => card.item);

function TestimonialCard({ testimonial, repeat, className }: { testimonial: Testimonial; repeat: boolean; className?: string }) {
  return (
    <li
      aria-hidden={repeat ? true : undefined}
      className={cn(
        "flex w-[min(620px,100vw_-_2.5rem)] max-w-full shrink-0 flex-col gap-6 rounded-3xl bg-white p-6 shadow-[0_10px_100px_0_rgb(0_0_0/0.05)]",
        className,
      )}
    >
      <div className="flex items-center gap-4">
        {/* Patients are shown by initials, not stock photos of strangers. */}
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary-400 to-primary-700 font-manrope text-base font-bold text-white ring-4 ring-primary-50 sm:size-14 sm:text-lg"
        >
          {testimonial.name
            .split(/\s+/)
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()}
        </span>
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
          Real stories from our patients
        </h2>
      </div>

      {/* Phones and tablets get a slider that plays by itself; desktop keeps the moving rows from the design. */}
      <CardSlider label="Testimonials" autoplayMs={4000} className={cn(CONTAINER, "mt-10 lg:hidden")} trackClassName="gap-6">
        {stories.map((story, storyIndex) => (
          // The slider clips its edges, which would cut the wide soft shadow into a grey box.
          <TestimonialCard key={storyIndex} testimonial={story} repeat={false} className="border border-grey-200 shadow-none!" />
        ))}
      </CardSlider>

      {/* Kept inside the page width, with the cards fading in and out at the edges. */}
      <div className={cn(CONTAINER, "mt-[60px] hidden flex-col gap-6 pb-[60px] lg:flex", "[mask-image:linear-gradient(to_right,transparent,#000_48px,#000_calc(100%_-_48px),transparent)]")}>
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
