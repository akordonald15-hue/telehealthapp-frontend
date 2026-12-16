import { cn } from "@/lib/utils";
import { NotificationChip } from "./notification-chip";
import styles from "./intro-banner.module.css";
import { CONTAINER, H3 } from "./ui";

// Each corner shows a different request, so the banner reads as many people asking for care.
// Each card and its avatar share a delay so they float together, out of step with the other corners.
// Below xl only the two `compact` pairs show, scaled down by --c and tucked into the top-left and bottom-right corners.
const chips = [
  {
    card: "left-[calc(12px+var(--c)*39)] top-3 xl:left-[75px] xl:top-[34px]",
    avatar: "left-3 top-[calc(12px+var(--c)*34)] xl:left-[36px] xl:top-[68px]",
    delay: "0s",
    body: "Can a doctor see my son today? He has a fever", initials: "NE",
    compact: true,
  },
  { card: "left-[103px] top-[262px]", avatar: "left-[348px] top-[229px]", delay: "-2s", body: "Postnatal check-up at home for me this week", initials: "IU" },
  { card: "right-[28px] top-[36px]", avatar: "right-[267px] top-[70px]", delay: "-1s", body: "I need a caregiver to take care of my sick mom", initials: "BO" },
  {
    card: "right-3 bottom-[calc(12px+var(--c)*37)] xl:right-[58px] xl:bottom-auto xl:top-[235px]",
    avatar: "right-[calc(12px+var(--c)*239)] bottom-3 xl:right-[297px] xl:bottom-auto xl:top-[269px]",
    delay: "-3s",
    body: "Nurse visit for my dad’s wound dressing, please", initials: "EA",
    compact: true,
  },
];

const RING = "absolute size-[512px] rounded-full border-[40px] border-[#DBEAFE]";

export function IntroBanner() {
  return (
    <section aria-labelledby="lp2-intro-title" className={cn(CONTAINER, "mt-12")}>
      <div
        data-loop
        className="relative flex min-h-[260px] items-center justify-center overflow-hidden rounded-2xl bg-[#3B82F6] px-6 py-[88px] sm:py-[104px] xl:min-h-[366px] xl:py-14"
      >
        <div aria-hidden="true" className="hidden xl:block">
          <span className={cn(RING, "-left-[173px] -top-[349px]")} />
          <span className={cn(RING, "-right-[201px] top-[197px]")} />
        </div>

        <div aria-hidden="true" className="[--c:0.62px] [--float:-8px] sm:[--c:0.8px] xl:[--c:1px] xl:[--float:-12px]">
          {chips.map((chip) => (
            <div key={chip.card} className={chip.compact ? undefined : "hidden xl:block"}>
              {/* The people asking are shown by initials, not stock photos of strangers. */}
              <span
                className={cn(
                  styles.float,
                  "absolute flex size-[calc(var(--c)*64)] items-center justify-center rounded-full border-[calc(var(--c)*3)] border-[#BFDBFE] bg-white font-manrope text-[length:calc(var(--c)*20)] font-bold text-primary-500",
                  chip.avatar,
                )}
                style={{ animationDelay: chip.delay }}
              >
                {chip.initials}
              </span>
              <NotificationChip
                title="New message"
                body={chip.body}
                time="3hs"
                className={cn(styles.float, "absolute", chip.card)}
                style={{ animationDelay: chip.delay }}
              />
            </div>
          ))}
        </div>

        <h2 id="lp2-intro-title" className={cn(H3, "relative max-w-[839px] text-center text-black-500")}>
          <span className="text-white">Get trusted</span> healthcare services, maternity support all in Caretekk
        </h2>
      </div>
    </section>
  );
}
