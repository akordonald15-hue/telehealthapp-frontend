import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { images } from "./content";
import { BODY, CONTAINER, H3, ImageSlot, PillLink, SECTION_GAP } from "./ui";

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

        <div className="relative flex max-w-[809px] flex-col items-center gap-6 text-center sm:gap-8">
          <h2 id="lp2-cta-title" className={cn(H3, "text-white")}>
            Healthcare that <span className="text-primary-300">feels modern, trusted</span>, and close to home.
          </h2>
          <p className={cn(BODY, "max-w-[707px] text-grey-200")}>
            Book trusted care, keep records close, and move from symptoms to follow-up without confusion.
          </p>
          <PillLink href="/register" className="gap-2 border border-white">
            Get Started
            <ArrowRight aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
          </PillLink>
        </div>
      </div>
    </section>
  );
}
