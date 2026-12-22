import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { MessageSquareMore } from "lucide-react";

import { cn } from "@/lib/utils";
import styles from "./chat-animations.module.css";

// Every size is a multiple of --c, so the caller sets the chip's scale with one variable.
const c = (n: number) => `calc(var(--c) * ${n})`;

const typingDots = ["#A0B8D5", "#AEC8E8", "#B9D3F4", "#BFDBFE", "#BFDBFE"];

type NotificationChipProps = Omit<ComponentProps<"div">, "title"> & {
  title: string;
  body?: ReactNode;
  time: string;
  footnote?: string;
  typing?: boolean;
  bordered?: boolean;
};

export function NotificationChip({ title, body, time, footnote, typing, bordered, className, style, ...rest }: NotificationChipProps) {
  const text: CSSProperties = { fontSize: c(8), lineHeight: 1.5 };

  return (
    <div
      {...rest}
      className={cn("bg-white font-sans shadow-100", bordered && "border-primary-200", className)}
      style={{ width: c(264), padding: c(10), borderRadius: c(12), borderWidth: bordered ? c(1) : undefined, ...style }}
    >
      <div className="flex" style={{ gap: c(4) }}>
        <div className="flex min-w-0 flex-1" style={{ gap: c(8) }}>
          <div
            className="flex shrink-0 items-center justify-center bg-info-100 text-primary-500"
            style={{ width: c(44), height: c(41), borderRadius: c(4) }}
          >
            <MessageSquareMore strokeWidth={1.5} style={{ width: c(24), height: c(24) }} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium text-black" style={text}>
              {title}
            </p>
            {body ? (
              <p className="font-normal text-[#605F63]" style={text}>
                {body}
              </p>
            ) : null}
            {typing ? (
              <div className="flex" style={{ gap: c(3), marginTop: c(9) }}>
                {typingDots.map((color, index) => (
                  <span
                    key={index}
                    className={cn(styles.dot, "rounded-full")}
                    style={{ width: c(6), height: c(6), backgroundColor: color, animationDelay: `${index * 120}ms` }}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end justify-between font-normal">
          <span className="text-black" style={text}>
            {time}
          </span>
          {footnote ? (
            <span className="text-[#605F63]" style={text}>
              {footnote}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
