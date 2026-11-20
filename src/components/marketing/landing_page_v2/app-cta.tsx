import { cn } from "@/lib/utils";
import { images } from "./content";
import { StoreBadges } from "./store-badges";
import { Accent, BODY, CONTAINER, H3, ImageSlot, SECTION_GAP } from "./ui";

export function AppCta() {
  return (
    <section aria-labelledby="lp2-cta-title" className={cn(CONTAINER, SECTION_GAP)}>
      <div className="relative flex min-h-[413px] items-center justify-center overflow-hidden rounded-[32px] px-6 py-16 sm:rounded-[50px]">
        <ImageSlot
          src={images.appCta.photo}
          alt=""
          tone="dark"
          sizes="(min-width: 1392px) 1312px, 100vw"
          className="absolute inset-0"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,rgb(0_0_0/0.85)_0%,rgb(0_0_0/0.35)_100%)]" />

        <div className="relative flex max-w-[809px] flex-col items-center gap-6 text-center">
          <div className="flex flex-col items-center gap-4">
            <h2 id="lp2-cta-title" className={cn(H3, "text-white")}>
              Get healthcare services, maternity support on <Accent>Caretekk</Accent>
            </h2>
            <p className={cn(BODY, "max-w-[707px] text-grey-200")}>
              With caretekk you can find care solutions with a personal approach, clear communication, and a commitment to treating
              every individual
            </p>
          </div>
          <StoreBadges />
        </div>
      </div>
    </section>
  );
}
