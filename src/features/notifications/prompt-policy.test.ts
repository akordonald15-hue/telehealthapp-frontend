import { afterEach, expect, it, vi } from "vitest";
import { clearNotificationPromptSnooze, dismissNotificationPrompt, notificationPromptSnoozed, NOTIFICATION_PROMPT_SNOOZE_MS } from "./prompt-policy";

afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });
it("snoozes for seven days per account and permits an explicit enable to clear it", () => {
  const start = Date.now(); const clock = vi.spyOn(Date, "now").mockReturnValue(start);
  expect(dismissNotificationPrompt(9)).toBe(true);
  expect(notificationPromptSnoozed(9)).toBe(true); expect(notificationPromptSnoozed(10)).toBe(false);
  clock.mockReturnValue(start + NOTIFICATION_PROMPT_SNOOZE_MS + 1);
  expect(notificationPromptSnoozed(9)).toBe(false);
  dismissNotificationPrompt(9); expect(notificationPromptSnoozed(9)).toBe(true);
  clearNotificationPromptSnooze(9); expect(notificationPromptSnoozed(9)).toBe(false);
});
