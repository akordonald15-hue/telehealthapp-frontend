"use client";

import { useEffect, useId, useRef } from "react";

import { cn } from "@/lib/utils";

// Confirmation dialog as drawn on the Figma "Appointment / Details · Reschedule · Cancel" screens:
// 30% black-500 overlay, 647px white card with a 16px radius and a 10px translucent frame,
// 28px round close button, optional 94px status circle, centred 24/28 title and 15/18 grey description.

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "textarea:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

const iconTones = {
  success: "bg-success-50 text-success-500",
  danger: "bg-danger-500/20 text-danger-500",
};

export function Dialog({
  open,
  onClose,
  title,
  description,
  icon,
  iconTone = "success",
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: React.ReactNode;
  /** 40px icon shown in the 94px status circle above the title. */
  icon?: React.ComponentType<{ className?: string }>;
  iconTone?: keyof typeof iconTones;
  children?: React.ReactNode;
  className?: string;
}) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  // Kept in a ref so a new onClose each render doesn't re-run the open effect (and steal focus).
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusable = () =>
      Array.from(panelRef.current?.querySelectorAll<HTMLElement>(focusableSelector) ?? []).filter((element) => element.tabIndex !== -1);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (!items.length) {
        event.preventDefault();
        panelRef.current?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const timer = window.setTimeout(() => (focusable()[0] ?? panelRef.current)?.focus(), 0);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [open]);

  if (!open) return null;
  const Icon = icon;

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-black-500/30 p-4 max-sm:items-end max-sm:overflow-hidden max-sm:p-0"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          "relative my-auto w-full max-w-[647px] rounded-[16px] border-[10px] border-black-500/14 bg-white bg-clip-padding px-5 pb-8 pt-12 outline-none sm:px-[43px] sm:pb-[43px] sm:pt-[55px]",
          "max-sm:my-0 max-sm:max-h-[92dvh] max-sm:overflow-y-auto max-sm:overscroll-contain max-sm:rounded-b-none max-sm:rounded-t-[28px] max-sm:border-0 max-sm:pb-[calc(1.5rem+env(safe-area-inset-bottom))] max-sm:pt-9 max-sm:shadow-800 max-sm:animate-[sheet-up_280ms_cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:animate-none",
          className,
        )}
      >
        <span aria-hidden="true" className="absolute left-1/2 top-2.5 h-1 w-10 -translate-x-1/2 rounded-full bg-grey-200 sm:hidden" />
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute right-4 top-4 flex size-7 items-center justify-center rounded-full border border-grey-400 text-grey-700 transition hover:bg-grey-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus sm:right-[49px] sm:top-8"
        >
          <svg width="16" height="16" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <path d="M7.885 20.116L14 14M14 14l6.118-6.116M14 14L7.885 7.884M14 14l6.118 6.116" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
          </svg>
        </button>
        <div className="mx-auto grid max-w-[394px] justify-items-center gap-2.5 text-center">
          {Icon ? (
            <span className={cn("mb-1 flex size-16 items-center justify-center rounded-full sm:size-[94px]", iconTones[iconTone])}>
              <Icon className="size-8 sm:size-10" />
            </span>
          ) : null}
          <h2 id={titleId} className="type-page-title text-black-500 max-sm:text-[22px]! max-sm:leading-7!">
            {title}
          </h2>
          {description ? (
            <p id={descriptionId} className="type-card-title text-grey-500 max-sm:text-sm!">
              {description}
            </p>
          ) : null}
        </div>
        {children}
      </div>
    </div>
  );
}
