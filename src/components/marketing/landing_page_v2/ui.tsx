import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/utils";
import type { ImageSrc } from "./content";

export const CONTAINER =
  "mx-auto w-[min(1312px,100%_-_2.5rem)] sm:w-[min(1312px,100%_-_4rem)] lg:w-[min(1312px,100%_-_5rem)]";
export const SECTION_GAP = "mt-20 lg:mt-[120px]";

export const H1 = "font-manrope text-[clamp(36px,6.4vw,60px)] leading-[1.2] font-bold tracking-[-0.01em]";
export const H3 = "font-manrope text-[clamp(28px,4.2vw,40px)] leading-[1.2] font-bold tracking-[-0.01em]";
export const CARD_TITLE = "font-manrope text-2xl leading-[1.37] font-bold sm:text-[28px]";
export const BODY = "text-base leading-6 font-medium sm:text-[18px]";

const pillTones = {
  default: "bg-[#DBEAFE] text-primary-500",
  primary: "bg-[#DBEAFE] text-primary-500",
  onTint: "bg-[#BFDBFE] text-primary-600",
};

export function SectionPill({ children, tone = "default" }: { children: ReactNode; tone?: keyof typeof pillTones }) {
  return (
    <p className={cn("w-fit rounded-2xl px-5 py-2 font-manrope text-[20px] leading-[27px] font-medium", pillTones[tone])}>
      {children}
    </p>
  );
}

type SectionHeaderProps = {
  pill: string;
  pillTone?: keyof typeof pillTones;
  title: ReactNode;
  description?: string;
  descriptionClassName?: string;
  className?: string;
};

export function SectionHeader({ pill, pillTone, title, description, descriptionClassName, className }: SectionHeaderProps) {
  return (
    <div className={cn("mx-auto flex max-w-[758px] flex-col items-center gap-6 text-center", className)}>
      <SectionPill tone={pillTone}>{pill}</SectionPill>
      <div className="flex flex-col items-center gap-4">
        <h2 className={cn(H3, "text-black-500")}>{title}</h2>
        {description ? <p className={cn(BODY, "text-grey-500", descriptionClassName)}>{description}</p> : null}
      </div>
    </div>
  );
}

export function Accent({ children }: { children: ReactNode }) {
  return <span className="text-primary-500">{children}</span>;
}

const pillLinkVariants = {
  filled:
    "bg-primary-500 text-white hover:bg-primary-600 active:bg-primary-700 focus-visible:shadow-[0_0_0_3px_#D2D5DB]",
  clear:
    "text-primary-500 hover:bg-primary-50 active:bg-primary-200 focus-visible:bg-white focus-visible:shadow-[0_0_0_3px_#AEB6FB]",
};

type PillLinkProps = {
  href: string;
  id?: string;
  variant?: keyof typeof pillLinkVariants;
  className?: string;
  onClick?: () => void;
  children: ReactNode;
};

export function PillLink({ href, id, variant = "filled", className, onClick, children }: PillLinkProps) {
  const classes = cn(
    "inline-flex h-14 items-center justify-center rounded-[48px] px-8 text-[18px] leading-6 font-medium outline-none transition-colors",
    pillLinkVariants[variant],
    className,
  );

  if (!href.startsWith("/")) {
    return (
      <a id={id} href={href} onClick={onClick} className={classes}>
        {children}
      </a>
    );
  }

  return (
    <Link id={id} href={href} onClick={onClick} className={classes}>
      {children}
    </Link>
  );
}

const slotTones = {
  light: "bg-grey-200",
  dark: "bg-grey-500",
  none: "",
};

type ImageSlotProps = {
  src: ImageSrc;
  alt?: string;
  sizes?: string;
  tone?: keyof typeof slotTones;
  priority?: boolean;
  className?: string;
  imageClassName?: string;
  style?: CSSProperties;
};

export function ImageSlot({ src, alt = "", sizes, tone = "light", priority, className, imageClassName, style }: ImageSlotProps) {
  const positioned = /(^|\s)(absolute|fixed|sticky)(\s|$)/.test(className ?? "");

  return (
    <div
      aria-hidden={src ? undefined : true}
      className={cn("overflow-hidden", !positioned && "relative", slotTones[tone], className)}
      style={style}
    >
      {src ? <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={cn("object-cover", imageClassName)} /> : null}
    </div>
  );
}
