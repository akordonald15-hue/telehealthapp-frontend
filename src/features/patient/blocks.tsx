import { CheckIcon } from "@/components/ds";
import { cn } from "@/lib/utils";

// Building blocks shared by the redesigned patient screens (Appointments, Care plan), drawn to the
// Figma "FINAL DESIGN" page.

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-[12px] bg-grey-100", className)} />;
}

const tileTones = {
  primary: "bg-primary-50 text-primary-500",
  warning: "bg-warning-50 text-warning-500",
  danger: "bg-danger-500/30 text-danger-500",
  info: "bg-info-100 text-primary-500",
};

export type TileTone = keyof typeof tileTones;

export function IconTile({ icon: Icon, tone }: { icon: React.ComponentType<{ className?: string }>; tone: TileTone }) {
  return (
    <span className={cn("flex size-[52px] shrink-0 items-center justify-center rounded-[8px]", tileTones[tone])}>
      <Icon className="size-6" />
    </span>
  );
}

export function StatCard({
  icon,
  tone,
  label,
  value,
  loading,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone: TileTone;
  label: string;
  value: number;
  loading: boolean;
}) {
  return (
    <div className="flex items-center gap-4 rounded-[20px] border border-grey-200 bg-white px-[29px] py-[33px]">
      <IconTile icon={icon} tone={tone} />
      <div className="grid gap-2">
        <p className="type-input-text text-grey-500">{label}</p>
        {loading ? <Skeleton className="h-7 w-10" /> : <p className="type-page-title text-black-500">{value}</p>}
      </div>
    </div>
  );
}

/** "Dr. Amina Bello" → "AB" */
export function initials(name: string) {
  return name
    .replace(/^dr\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

/** Adds "Dr." unless the name already has it; falls back when the API sends no name. */
export function doctorTitle(name: string | null | undefined) {
  const trimmed = name?.trim();
  if (!trimmed) return "Caretekk doctor";
  return /^dr\.?\s/i.test(trimmed) ? trimmed : `Dr. ${trimmed}`;
}

/** A practitioner's photo (or initials) with the green verified tick, as on the Figma cards. */
export function DoctorAvatar({ name, imageUrl }: { name: string; imageUrl?: string | null }) {
  return (
    <span className="relative size-[66px] shrink-0">
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- provider images come from the API's own storage
        <img src={imageUrl} alt="" className="size-[65px] rounded-full object-cover" />
      ) : (
        <span className="flex size-[65px] items-center justify-center rounded-full bg-primary-100 font-manrope text-lg font-bold text-primary-500" aria-hidden="true">
          {initials(name)}
        </span>
      )}
      <span className="absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-[8px] border-2 border-white bg-success-500 text-white">
        <CheckIcon className="size-4" />
      </span>
    </span>
  );
}
