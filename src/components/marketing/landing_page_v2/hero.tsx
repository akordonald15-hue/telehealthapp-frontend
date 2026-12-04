import { cn } from "@/lib/utils";
import { images } from "./content";
import { HeroCarousel } from "./hero-carousel";
import { BODY, CONTAINER, H1, ImageSlot, PillLink } from "./ui";

export function Hero() {
  return (
    <section aria-labelledby="lp2-hero-title" className="bg-info-100 pb-[62px] pt-14 lg:pt-[100px]">
      <div className={cn(CONTAINER, "flex flex-col items-center gap-6 text-center")}>
        <div className="flex items-center gap-2 rounded-full border border-[#FFFCF4]/15 bg-[#60A5FA] px-4 py-1.5 contrast-more:bg-[#1E40AF]">
          <div aria-hidden="true" className="flex">
            {images.hero.avatars.map((src, index) => (
              <ImageSlot
                key={index}
                src={src}
                sizes="40px"
                className={cn("size-10 rounded-full border-[1.5px] border-white", index > 0 && "-ml-[15px]")}
              />
            ))}
          </div>
          <p className="font-manrope text-xs leading-5 font-medium text-white">Trusted by thousands of Doctors</p>
        </div>

        <div className="flex flex-col items-center gap-4 lg:gap-[34px]">
          <h1 id="lp2-hero-title" className={cn(H1, "max-w-[796px] text-black")}>
            Get the Doctor’s opinion without the waiting room
          </h1>
          <p className={cn(BODY, "max-w-[685px] text-grey-500 contrast-more:text-grey-700")}>
            Online doctor consultations from ₦2,000 where applicable. Book immediately, subject to available appointment
            slots.
          </p>
        </div>

        <PillLink href="/register" className="lg:mt-[10px]">
          Book a Doctor
        </PillLink>
      </div>

      <HeroCarousel />
    </section>
  );
}
