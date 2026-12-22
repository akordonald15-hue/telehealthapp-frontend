"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { ArrowRightIcon, Button, buttonClassName, Input, MessageTextIcon, SearchIcon } from "@/components/ds";
import { Chip, doctorTitle, IconTile, initials, Skeleton } from "@/features/patient/blocks";
import type { Message, Thread } from "@/lib/types/backend";
import { getFriendlyErrorMessage } from "@/lib/ui/error-copy";
import { cn } from "@/lib/utils";

import { participantRole, relativeThreadTime, threadPreview } from "./thread-format";

// The patient's conversation list, built to the Figma "Messages" screen (FINAL DESIGN page).
// Adapted to what the API offers:
// - Unread chip and count badges come from each thread's `unread_count`.
// - "Mark all read" is left out: the API has no endpoint to mark threads read.
// - Threads carry no practitioner photo, so rows show initials.

type Filter = "all" | "unread";

function unreadOf(thread: Thread) {
  return Math.max(0, thread.unread_count ?? 0);
}

function ConversationRow({
  thread,
  isActive,
  latestMessage,
  onSelect,
}: {
  thread: Thread;
  isActive: boolean;
  latestMessage?: Message;
  onSelect: () => void;
}) {
  const name = doctorTitle(thread.doctor_profile?.display_name);
  const unread = unreadOf(thread);
  const time = relativeThreadTime(latestMessage?.created_at || thread.last_message?.created_at || thread.updated_at || thread.created_at);

  return (
    <li className="border-b border-grey-200 last:border-b-0">
      <button
        type="button"
        onClick={onSelect}
        aria-current={isActive ? "true" : undefined}
        className={cn(
          "flex w-full items-center gap-3 rounded-[12px] px-2 py-3.5 text-left sm:items-start sm:py-5 transition hover:bg-grey-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus sm:gap-4",
          isActive && "bg-primary-50 hover:bg-primary-50",
        )}
      >
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-100 font-manrope text-base font-bold text-primary-500 sm:size-[50px]"
        >
          {initials(name)}
        </span>
        <span className="grid min-w-0 flex-1 gap-1">
          <span className="flex items-start justify-between gap-3">
            <span className="type-section-heading truncate text-black-500 max-sm:text-base! max-sm:leading-6!">{name}</span>
            {time ? <span className="type-body-sm shrink-0 pt-0.5 text-grey-400">{time}</span> : null}
          </span>
          <span className="flex items-center justify-between gap-3">
            <span className="type-helper-text line-clamp-1 text-grey-500">{threadPreview(thread, "patient", latestMessage)}</span>
            {unread > 0 ? (
              <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-success-500 px-1.5 font-manrope text-[11px] font-bold leading-none text-white">
                <span aria-hidden="true">{unread > 99 ? "99+" : unread}</span>
                <span className="sr-only">{unread === 1 ? "1 unread message" : `${unread} unread messages`}</span>
              </span>
            ) : null}
          </span>
        </span>
      </button>
    </li>
  );
}

function ListNotice({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="grid justify-items-center gap-3 px-4 py-12 text-center">
      <p className="type-section-heading text-black-500">{title}</p>
      {children}
    </div>
  );
}

export function PatientConversationList({
  threads,
  isLoading,
  error,
  onRetry,
  activeThreadId,
  activeLatestMessage,
  onSelect,
  className,
}: {
  threads: Thread[];
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  activeThreadId: number | null;
  /** The newest loaded message of the open thread, so its preview is current before the list refetches. */
  activeLatestMessage?: Message;
  onSelect: (threadId: number) => void;
  className?: string;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const unreadThreads = threads.filter((thread) => unreadOf(thread) > 0).length;
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return threads.filter((thread) => {
      if (filter === "unread" && unreadOf(thread) === 0) return false;
      if (!term) return true;
      const latest = thread.id === activeThreadId ? activeLatestMessage : undefined;
      return [doctorTitle(thread.doctor_profile?.display_name), participantRole(thread, "patient"), threadPreview(thread, "patient", latest)]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [activeLatestMessage, activeThreadId, filter, search, threads]);

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <div className="grid gap-4 py-5" aria-busy="true" aria-label="Loading conversations">
        {[0, 1, 2].map((item) => (
          <div key={item} className="flex items-center gap-4">
            <Skeleton className="size-[50px] rounded-full" />
            <div className="grid flex-1 gap-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  } else if (error) {
    body = (
      <ListNotice title="Conversations could not load">
        <p className="type-helper-text max-w-sm text-grey-500">{getFriendlyErrorMessage(error, "messages")}</p>
        <Button type="button" variant="secondary" size="compact" onClick={onRetry}>
          Try again
        </Button>
      </ListNotice>
    );
  } else if (!threads.length) {
    body = (
      <ListNotice title="No conversations yet">
        <p className="type-helper-text max-w-sm text-grey-500">
          When you book a consultation, your conversation with the doctor appears here.
        </p>
        <Link href="/appointments/book" className={buttonClassName({ size: "compact" })}>
          Book Appointment
          <ArrowRightIcon className="size-6!" />
        </Link>
      </ListNotice>
    );
  } else if (!visible.length) {
    body = (
      <ListNotice title={search.trim() ? "No matching conversations" : "You’re all caught up"}>
        <p className="type-helper-text max-w-sm text-grey-500">
          {search.trim() ? "Try another name or word from the message." : "You have no unread messages."}
        </p>
      </ListNotice>
    );
  } else {
    body = (
      <ul aria-label="Conversations" className="grid">
        {visible.map((thread) => (
          <ConversationRow
            key={thread.id}
            thread={thread}
            isActive={thread.id === activeThreadId}
            latestMessage={thread.id === activeThreadId ? activeLatestMessage : undefined}
            onSelect={() => onSelect(thread.id)}
          />
        ))}
      </ul>
    );
  }

  return (
    <div className={cn("min-w-0 flex-col gap-4 bg-white [--row-bleed:1rem] sm:gap-6 lg:h-[760px] lg:rounded-[20px] lg:border lg:border-grey-200 lg:p-[25px]", className)}>
      <div className="grid gap-3 sm:gap-5">
        <label className="relative block">
          <span className="sr-only">Search conversations</span>
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-grey-400" />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search conversations"
            className="rounded-[8px]! pl-12!"
          />
        </label>
        <div role="group" aria-label="Filter conversations" className="scroll-row flex sm:flex-wrap gap-2 sm:gap-3">
          <Chip selected={filter === "all"} onClick={() => setFilter("all")}>
            All
          </Chip>
          <Chip selected={filter === "unread"} onClick={() => setFilter("unread")}>
            Unread ({unreadThreads})
          </Chip>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{body}</div>
    </div>
  );
}

/** The right-hand placeholder before a conversation is chosen (wide screens only). */
export function PatientNoConversationOpen({ className }: { className?: string }) {
  return (
    <div className={cn("items-center justify-center lg:h-[760px]", className)}>
      <div className="grid max-w-[382px] justify-items-center gap-4 rounded-[20px] border border-grey-200 bg-white px-8 py-10 text-center">
        <IconTile icon={MessageTextIcon} tone="info" />
        <p className="type-section-heading text-black-500">No conversation open</p>
        <p className="type-input-text text-grey-500">Choose a conversation on the left to read and reply.</p>
      </div>
    </div>
  );
}
