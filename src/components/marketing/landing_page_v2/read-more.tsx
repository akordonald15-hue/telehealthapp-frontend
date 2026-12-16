"use client";

import { useEffect, useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type ReadMoreProps = {
  text: string;
  className?: string;
  buttonClassName?: string;
};

// Shows the first four lines, with a "Read more" button only when the text is actually longer than that.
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
    <div className="flex flex-col items-start gap-2">
      <p id={id} ref={ref} className={cn(className, !open && "line-clamp-4")}>
        {text}
      </p>
      {(overflows || open) && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className={cn("text-sm font-semibold underline underline-offset-4", buttonClassName)}
        >
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
