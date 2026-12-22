// Which greeting the landing page shows, and when. Each occasion has its own short window around
// its date, so Christmas is greeted at Christmas and the New Year at the New Year. The windows
// repeat every year. To add an occasion, add a window here and its cards in season-greeting.tsx.

export type GreetingId = "christmas" | "new-year" | "valentine" | "world-health-day";

type MonthDay = readonly [month: number, day: number]; // month 1–12

type GreetingWindow = {
  id: GreetingId;
  /** First day shown. */
  from: MonthDay;
  /** Last day shown, inclusive. May be in the next year (the New Year window crosses 31 December). */
  to: MonthDay;
};

export const GREETING_WINDOWS: readonly GreetingWindow[] = [
  { id: "christmas", from: [12, 1], to: [12, 26] },
  { id: "new-year", from: [12, 27], to: [1, 7] },
  { id: "valentine", from: [2, 7], to: [2, 14] },
  { id: "world-health-day", from: [4, 5], to: [4, 7] },
];

export const GREETING_IDS = GREETING_WINDOWS.map((window) => window.id);

export type Greeting = {
  id: GreetingId;
  /** The occasion's year; for the New Year it is the year being welcomed. */
  year: number;
  /** Remembers per occasion and year that this visitor has already seen it. */
  seenKey: string;
};

const asNumber = ([month, day]: MonthDay) => month * 100 + day;

export function greetingFor(id: GreetingId, now = new Date()): Greeting {
  // The New Year greeting that starts in late December welcomes the following year.
  const year = id === "new-year" && now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
  return { id, year, seenKey: `caretekk:greeting:${id}-${year}` };
}

/** The greeting for today, or null when no occasion is near. */
export function currentGreeting(now = new Date()): Greeting | null {
  const today = (now.getMonth() + 1) * 100 + now.getDate();
  const match = GREETING_WINDOWS.find(({ from, to }) => {
    const start = asNumber(from);
    const end = asNumber(to);
    return start <= end ? today >= start && today <= end : today >= start || today <= end;
  });
  return match ? greetingFor(match.id, now) : null;
}
