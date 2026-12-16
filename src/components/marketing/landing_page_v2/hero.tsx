import { cn } from "@/lib/utils";
import { images } from "./content";
import { HeroCarousel } from "./hero-carousel";
import { BODY, CONTAINER, H1, ImageSlot, PillLink } from "./ui";

export function Hero() {
  return (
    <section aria-labelledby="lp2-hero-title" className="bg-info-100 pb-[62px] pt-14 lg:pt-[100px]">
      <div className={cn(CONTAINER, "flex flex-col items-center gap-6 text-center")}>
        {/* Every size is a multiple of --k. It is 1px until the screen is narrower than about 380px, then shrinks so the text stays on one line. */}
        <div className="flex items-center gap-[calc(var(--k)*8)] rounded-full border border-[#FFFCF4]/15 bg-[#60A5FA] px-[calc(var(--k)*16)] py-1.5 [--k:clamp(0.75px,calc((100vw_-_2.5rem_-_2px)_/_339.6),1px)] contrast-more:bg-[#1E40AF]">
          <div aria-hidden="true" className="flex">
            {images.hero.avatars.map((src, index) => (
              <ImageSlot
                key={index}
                src={src}
                sizes="40px"
                className={cn("size-[calc(var(--k)*40)] rounded-full border-[1.5px] border-white", index > 0 && "-ml-[calc(var(--k)*15)]")}
              />
            ))}
          </div>
          <p className="font-manrope text-[length:calc(var(--k)*12)] leading-5 font-medium whitespace-nowrap text-white">
            Trusted Digital Healthcare
          </p>
        </div>

        <div className="flex flex-col items-center gap-4 lg:gap-[34px]">
          <h1 id="lp2-hero-title" className={cn(H1, "max-w-[796px] text-black")}>
            Get a Doctor’s opinion, without the waiting room
          </h1>
          <p className={cn(BODY, "max-w-[685px] text-grey-500 contrast-more:text-grey-700")}>
            Online doctor consultations from ₦2,000 where applicable. Book immediately, subject to available appointment
            slots. Book in-home care from ₦5,000, currently available in Akwa Ibom State, Nigeria.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3 lg:mt-[10px]">
          <PillLink href="/register">Talk to a Doctor</PillLink>
          <PillLink href="/register" variant="clear" className="border-[1.5px] border-primary-500">
            Book Homecare
          </PillLink>
        </div>
      </div>

      <HeroCarousel />
    </section>
  );
}
