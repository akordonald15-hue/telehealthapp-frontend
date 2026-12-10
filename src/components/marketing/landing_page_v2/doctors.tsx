import { doctors, technologySteps } from "@/features/marketing/data";
import { BRAND_SUPPORT_EMAIL } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { Accent, BODY, CONTAINER, H3, ImageSlot, PillLink, SECTION_GAP, SectionHeader, SectionPill } from "./ui";

// Doctors, the two care options and the technology section, with the same copy as the live (v1) landing page.

const SMALL_PILL = "h-12! px-6! text-base!";

export function Doctors() {
  return (
    <section id="doctors" aria-labelledby="lp2-doctors-title" className={cn(CONTAINER, SECTION_GAP, "scroll-mt-6")}>
      <SectionHeader
        pill="Doctors"
        title={
          <span id="lp2-doctors-title">
            Meet the doctors <Accent>behind Caretekk.</Accent>
          </span>
        }
      />
      <ul className="mt-10 grid grid-cols-2 gap-4 lg:mt-14 lg:grid-cols-4 lg:gap-6">
        {doctors.map((doctor) => (
          <li key={doctor.name} className="overflow-hidden rounded-3xl border border-grey-200 bg-white">
            <ImageSlot src={encodeURI(doctor.image)} alt={doctor.name} sizes="(min-width: 1024px) 25vw, 50vw" className="aspect-[4/5] w-full" />
            <div className="flex flex-col gap-1 p-4 lg:p-5">
              <p className="text-sm leading-5 text-primary-500">Caretekk specialist</p>
              <h3 className="font-manrope text-base leading-6 font-bold text-black-500 sm:text-lg">{doctor.name}</h3>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col items-start gap-4 rounded-3xl bg-primary-500 p-6 text-white sm:p-10">
          <p className="text-base leading-6 text-[#BFDBFE]">Doctor consultations</p>
          <h3 className="font-manrope text-[28px] leading-[1.25] font-bold sm:text-[32px]">Doctor consultations from ₦2,000.</h3>
          <p className={cn(BODY, "text-[#EFF6FF]")}>Book a session with a trusted doctor from the comfort of your home.</p>
          <div className="mt-2 flex flex-wrap gap-3">
            <PillLink href="/register" className={cn(SMALL_PILL, "bg-white! text-primary-500! hover:bg-primary-50!")}>
              Book consultation
            </PillLink>
            <PillLink
              href={`mailto:${BRAND_SUPPORT_EMAIL}?subject=Caretekk%20Demo%20Request`}
              variant="clear"
              className={cn(SMALL_PILL, "border-[1.5px] border-white text-white! hover:bg-white/10!")}
            >
              Book a demo
            </PillLink>
          </div>
        </div>

        <div className="flex flex-col items-start gap-4 rounded-3xl border border-grey-200 bg-info-50 p-6 sm:p-10">
          <p className="text-base leading-6 text-primary-500">Homecare support</p>
          <h3 className="font-manrope text-[28px] leading-[1.25] font-bold text-black-500 sm:text-[32px]">
            Care at home for recovery, routine support, and family needs.
          </h3>
          <p className={cn(BODY, "text-grey-500 contrast-more:text-grey-700")}>
            Caretekk connects you with trusted home-care nurses for mother and baby care, elderly care, postnatal support, and
            general homecare follow-up. Home visits are currently available in Akwa Ibom State, Nigeria.
          </p>
          <ul className="flex flex-wrap gap-2">
            {["Mother & baby care", "Elderly care", "Postnatal care", "General homecare"].map((label) => (
              <li key={label} className="rounded-full bg-white px-4 py-2 text-sm leading-5 text-primary-500">
                {label}
              </li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap gap-3">
            <PillLink href="/register" className={SMALL_PILL}>
              Book a nurse
            </PillLink>
            <PillLink href="/login" variant="clear" className={cn(SMALL_PILL, "border-[1.5px] border-primary-500")}>
              Request home care
            </PillLink>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Technology() {
  return (
    <section aria-labelledby="lp2-technology-title" className={cn(CONTAINER, SECTION_GAP)}>
      <div className="grid items-center gap-10 rounded-3xl bg-black-500 p-6 text-white sm:p-10 lg:grid-cols-2 lg:gap-16 lg:p-16">
        <div className="flex flex-col items-start gap-6">
          <SectionPill tone="onTint">Technology</SectionPill>
          <h2 id="lp2-technology-title" className={H3}>
            Technology-enabled care, <span className="text-[#93C5FD]">not a phone book of contacts.</span>
          </h2>
          <p className={cn(BODY, "text-grey-300")}>
            Caretekk isn&apos;t a list of names and numbers, it&apos;s a platform built to get you care quickly and safely. Book in a
            few taps, track your provider in real time, message your care team, and keep every visit on record.
          </p>
        </div>
        <ol className="grid gap-3">
          {technologySteps.map((step) => (
            <li key={step.num} className="flex items-center gap-4 rounded-2xl bg-white/5 p-4 sm:p-5">
              <span className="font-manrope text-2xl leading-8 font-bold text-[#93C5FD]">{step.num}</span>
              <span className="text-base leading-6 sm:text-lg">{step.title}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
