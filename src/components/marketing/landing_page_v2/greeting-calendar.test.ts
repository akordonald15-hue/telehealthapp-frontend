import { describe, expect, it } from "vitest";

import { currentGreeting } from "./greeting-calendar";

const on = (year: number, month: number, day: number) => currentGreeting(new Date(year, month - 1, day, 10));

describe("currentGreeting", () => {
  it("greets Christmas only in December up to Boxing Day", () => {
    expect(on(2026, 11, 30)).toBeNull();
    expect(on(2026, 12, 1)?.id).toBe("christmas");
    expect(on(2026, 12, 25)?.id).toBe("christmas");
    expect(on(2026, 12, 26)?.id).toBe("christmas");
  });

  it("greets the New Year from 27 December to 7 January, naming the coming year", () => {
    expect(on(2026, 12, 27)).toMatchObject({ id: "new-year", year: 2027 });
    expect(on(2026, 12, 31)).toMatchObject({ id: "new-year", year: 2027 });
    expect(on(2027, 1, 1)).toMatchObject({ id: "new-year", year: 2027 });
    expect(on(2027, 1, 7)).toMatchObject({ id: "new-year", year: 2027 });
    expect(on(2027, 1, 8)).toBeNull();
  });

  it("keeps the same seen key across the New Year window", () => {
    expect(on(2026, 12, 30)?.seenKey).toBe(on(2027, 1, 2)?.seenKey);
  });

  it("greets Valentine's Day and World Health Day around their dates", () => {
    expect(on(2027, 2, 6)).toBeNull();
    expect(on(2027, 2, 14)?.id).toBe("valentine");
    expect(on(2027, 2, 15)).toBeNull();
    expect(on(2027, 4, 7)?.id).toBe("world-health-day");
    expect(on(2027, 4, 8)).toBeNull();
  });

  it("repeats every year with a fresh seen key", () => {
    expect(on(2027, 12, 20)?.seenKey).not.toBe(on(2026, 12, 20)?.seenKey);
  });
});
