"use client";

import { useEffect, useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type ReadMoreProps = {
  text: string;
  className?: string;
  buttonClassName?: string;
};

// Shows the first three lines, with a "Read more" button only when the text is actually longer than that.
export function ReadMore({ text, className, buttonClassName }: ReadMoreProps) {
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);
  const id = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const measure = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [open, text]);

  return (
    <div className="flex flex-1 flex-col items-start gap-2">
      <p id={id} ref={ref} className={cn(className, !open && "line-clamp-3")}>
        {text}
      </p>
      {(overflows || open) && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          // mt-auto keeps the button on the same line at the bottom of every card.
          className={cn("mt-auto pt-1 text-sm font-semibold transition-opacity hover:opacity-80", buttonClassName)}
        >
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
