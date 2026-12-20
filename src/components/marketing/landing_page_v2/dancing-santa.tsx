import { cn } from "@/lib/utils";
import styles from "./season-greeting.module.css";

// A cartoon Father Christmas, drawn for Caretekk: he bounces and sways, waves one arm, swings the
// other, blinks, and his hat's pom-pom bobs. Little stars twinkle around him. Decorative only.
export function DancingSanta({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 230" aria-hidden="true" className={cn("overflow-visible", className)}>
      {/* Twinkling stars around him */}
      {[
        [22, 40, 9, "0s"],
        [196, 58, 7, "0.5s"],
        [30, 150, 6, "0.9s"],
        [190, 160, 8, "0.3s"],
        [110, 8, 6, "1.2s"],
        [172, 14, 5, "0.7s"],
      ].map(([x, y, r, delay]) => (
        <path
          key={`${x}-${y}`}
          className={styles.twinkle}
          style={{ animationDelay: delay as string }}
          d={`M${x} ${Number(y) - Number(r)}Q${x} ${y} ${Number(x) + Number(r)} ${y}Q${x} ${y} ${x} ${Number(y) + Number(r)}Q${x} ${y} ${Number(x) - Number(r)} ${y}Q${x} ${y} ${x} ${Number(y) - Number(r)}Z`}
          fill="#FFE08A"
        />
      ))}

      {/* Shadow on the ground stays put while he dances */}
      <ellipse className={styles.shadow} cx="110" cy="221" rx="46" ry="6" fill="#000" opacity="0.18" />

      <g className={styles.santa}>
        {/* Boots */}
        <rect x="78" y="196" width="24" height="20" rx="7" fill="#1F1B24" />
        <rect x="118" y="196" width="24" height="20" rx="7" fill="#1F1B24" />

        {/* Arm swinging at his side (behind the body) */}
        <g className={styles.armSwing}>
          <rect x="52" y="122" width="20" height="46" rx="10" fill="#C8102E" />
          <rect x="50" y="158" width="24" height="9" rx="4.5" fill="#FFFFFF" />
          <circle cx="62" cy="172" r="9" fill="#14532D" />
        </g>

        {/* Body: coat, white trim, belt and gold buckle */}
        <path d="M60 150c0-32 22-48 50-48s50 16 50 48v34c0 10-8 16-18 16H78c-10 0-18-6-18-16z" fill="#E11D2E" />
        <path d="M104 104h12v96h-12z" fill="#FFFFFF" opacity="0.95" />
        <rect x="60" y="186" width="100" height="14" rx="7" fill="#FFFFFF" />
        <rect x="60" y="156" width="100" height="13" fill="#1F1B24" />
        <rect x="100" y="153" width="20" height="19" rx="3" fill="none" stroke="#F5C04E" strokeWidth="4" />
        <circle cx="110" cy="124" r="3" fill="#1F1B24" />
        <circle cx="110" cy="140" r="3" fill="#1F1B24" />

        {/* Waving arm, raised */}
        <g className={styles.armWave}>
          <rect x="148" y="86" width="20" height="46" rx="10" fill="#C8102E" transform="rotate(-38 158 128)" />
          <rect x="168" y="84" width="24" height="9" rx="4.5" fill="#FFFFFF" transform="rotate(-38 180 88)" />
          <circle cx="186" cy="78" r="10" fill="#14532D" />
        </g>

        {/* Head */}
        <circle cx="110" cy="78" r="31" fill="#F8C9A0" />
        <circle cx="92" cy="86" r="7" fill="#F49A9A" opacity="0.75" />
        <circle cx="128" cy="86" r="7" fill="#F49A9A" opacity="0.75" />
        <g className={styles.blink}>
          <ellipse cx="99" cy="76" rx="3.6" ry="4.6" fill="#1F1B24" />
          <ellipse cx="121" cy="76" rx="3.6" ry="4.6" fill="#1F1B24" />
          <circle cx="100.2" cy="74.4" r="1.2" fill="#FFFFFF" />
          <circle cx="122.2" cy="74.4" r="1.2" fill="#FFFFFF" />
        </g>
        {/* Beard, moustache, smile and nose */}
        <path
          d="M76 86c2 26 16 42 34 42s32-16 34-42c-6 6-12 8-18 6-4 6-10 8-16 8s-12-2-16-8c-6 2-12 0-18-6z"
          fill="#FFFFFF"
        />
        <path d="M110 94c-4-6-14-8-20-2 6 4 14 5 20 2zm0 0c4-6 14-8 20-2-6 4-14 5-20 2z" fill="#F3F4F6" />
        <path d="M103 102q7 6 14 0" stroke="#C8102E" strokeWidth="3" strokeLinecap="round" fill="none" />
        <circle cx="110" cy="88" r="5.5" fill="#EE8F7E" />

        {/* Hat, with a drooping tip and a bobbing pom-pom */}
        <path d="M78 58c4-26 22-40 44-38 18 2 30 12 36 30l-10 6c-6-12-14-18-26-18-14 0-26 8-30 22z" fill="#E11D2E" />
        <rect x="74" y="52" width="72" height="16" rx="8" fill="#FFFFFF" />
        <circle className={styles.pom} cx="158" cy="54" r="10" fill="#FFFFFF" />
      </g>
    </svg>
  );
}
