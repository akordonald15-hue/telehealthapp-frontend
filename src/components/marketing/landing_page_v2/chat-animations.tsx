"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { cn } from "@/lib/utils";
import styles from "./chat-animations.module.css";
import { NotificationChip } from "./notification-chip";

const TYPE_MS = 28;

// Runs only while on screen, and never for people who ask for reduced motion.
function useAnimateInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, active] as const;
}

function Typed({ text, chars }: { text: string; chars: number }) {
  return (
    <>
      {text.slice(0, chars)}
      <span className="invisible">{text.slice(chars)}</span>
    </>
  );
}

type SwapState = { front: number; index: number; phase: "idle" | "landing" | "typing"; chars: number };

type SwapChipsProps = {
  title: string;
  time: string;
  messages: string[];
  className?: string;
  style?: CSSProperties;
};

// Two cards share the slot: the one waiting behind rises to the front and types while the front one drops away.
export function SwapChips({ title, time, messages, className, style }: SwapChipsProps) {
  const [ref, active] = useAnimateInView<HTMLDivElement>();
  const [state, setState] = useState<SwapState>({ front: 0, index: 0, phase: "idle", chars: messages[0].length });
  const message = messages[state.index];
  const previousMessage = messages[(state.index + messages.length - 1) % messages.length];

  useEffect(() => {
    if (!active) return;

    const swap: SwapState = { front: 1 - state.front, index: (state.index + 1) % messages.length, phase: "landing", chars: 0 };
    let delay: number;
    let next: SwapState;
    if (state.phase === "idle") {
      delay = 1200;
      next = swap;
    } else if (state.phase === "landing") {
      delay = 700;
      next = { ...state, phase: "typing" };
    } else if (state.chars < message.length) {
      delay = TYPE_MS;
      next = { ...state, chars: state.chars + 1 };
    } else {
      delay = 2400;
      next = swap;
    }

    const timer = window.setTimeout(() => setState(next), delay);
    return () => window.clearTimeout(timer);
  }, [active, state, message, messages.length]);

  return (
    <div ref={ref} className="absolute inset-0">
      {[0, 1].map((chip) => {
        const isFront = chip === state.front;
        const stage = isFront ? "front" : state.phase === "landing" ? "leaving" : "back";

        return (
          <NotificationChip
            key={chip}
            title={title}
            time={time}
            bordered
            body={isFront ? <Typed text={message} chars={state.chars} /> : previousMessage}
            data-stage={stage}
            className={cn(styles.swap, className)}
            style={style}
          />
        );
      })}
    </div>
  );
}

export type ChatItem = { author: string; text: string; sentAt: string };

type ThreadState = { top: number; phase: "rise" | "typing"; chars: number };

type ChatThreadProps = {
  items: ChatItem[];
  className?: string;
  style?: CSSProperties;
};

// One message sits in the upper slot while the next waits below with typing dots. On each turn they move together:
// the upper one leaves, the waiting one rises and types, and a new one slides in below.
export function ChatThread({ items, className, style }: ChatThreadProps) {
  const [ref, active] = useAnimateInView<HTMLDivElement>();
  const [state, setState] = useState<ThreadState>({ top: 0, phase: "typing", chars: items[0].text.length });
  const topText = items[state.top].text;

  useEffect(() => {
    if (!active) return;

    let delay: number;
    let next: ThreadState;
    if (state.phase === "rise") {
      delay = 650;
      next = { ...state, phase: "typing" };
    } else if (state.chars < topText.length) {
      delay = TYPE_MS;
      next = { ...state, chars: state.chars + 1 };
    } else {
      delay = 2200;
      next = { top: (state.top + 1) % items.length, phase: "rise", chars: 0 };
    }

    const timer = window.setTimeout(() => setState(next), delay);
    return () => window.clearTimeout(timer);
  }, [active, state, topText, items.length]);

  return (
    <div ref={ref} data-loop className="absolute inset-0">
      {items.map((item, index) => {
        const isTop = index === state.top;
        const isNext = index === (state.top + 1) % items.length;
        const stage = isTop ? "top" : isNext ? "loading" : state.phase === "rise" ? "gone" : "queued";

        const showDots = stage === "loading" || stage === "queued" || (isTop && state.phase === "rise");
        const chars = isTop ? state.chars : item.text.length;

        return (
          <NotificationChip
            key={index}
            title={item.author}
            time="now"
            typing={showDots}
            body={showDots ? undefined : <Typed text={item.text} chars={chars} />}
            footnote={showDots ? undefined : item.sentAt}
            data-stage={stage}
            className={cn(styles.message, className)}
            style={style}
          />
        );
      })}
    </div>
  );
}
