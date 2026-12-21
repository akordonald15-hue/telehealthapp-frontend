const CHANGE_EVENT = "caretekk:notification-prompt-change";
export const NOTIFICATION_PROMPT_SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
export const notificationPromptKey = (userId: number) => `caretekk:notification-prompt:${userId}`;

export function notificationPromptSnoozed(userId: number) {
  try {
    const until = Number(localStorage.getItem(notificationPromptKey(userId)));
    return Number.isFinite(until) && until > Date.now();
  } catch { return false; }
}
export function dismissNotificationPrompt(userId: number) {
  try {
    localStorage.setItem(notificationPromptKey(userId), String(Date.now() + NOTIFICATION_PROMPT_SNOOZE_MS));
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return true;
  } catch { return false; }
}
export function clearNotificationPromptSnooze(userId: number) {
  try {
    localStorage.removeItem(notificationPromptKey(userId));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch { /* Storage restrictions never change server consent. */ }
}
export function subscribeNotificationPrompt(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}
