import type { Message, Thread, UserRole } from "@/lib/types/backend";

// Thread labels shared by the staff messages view and the patient conversation list.

export function participantName(thread: Thread | null, role?: UserRole) {
  if (!thread) {
    return "Consultation";
  }
  if (role === "patient") {
    return thread.doctor_profile?.display_name || `Doctor #${thread.doctor}`;
  }
  if (role === "doctor") {
    return thread.patient_profile?.display_name || `Patient #${thread.patient}`;
  }
  if (role === "admin") {
    return `${thread.patient_profile?.display_name || `Patient #${thread.patient}`} / ${
      thread.doctor_profile?.display_name || `Doctor #${thread.doctor}`
    }`;
  }
  return "Care conversation";
}

export function participantRole(thread: Thread | null, role?: UserRole) {
  if (!thread) {
    return "Secure consultation";
  }
  if (role === "patient") {
    return thread.doctor_profile?.specialty || "Doctor";
  }
  if (role === "doctor") {
    return "Patient";
  }
  return "Patient and doctor";
}

export function threadPreview(thread: Thread, role?: UserRole, latestMessage?: Message) {
  if (latestMessage?.body) {
    return latestMessage.body;
  }
  if (thread.last_message?.body) {
    return thread.last_message.body;
  }
  const symptoms = safeTextList(thread.triage_summary?.symptoms);
  if (symptoms.length) {
    return `Triage: ${symptoms.join(", ")}`;
  }
  return role === "patient" ? "Your consultation thread is ready." : "Consultation thread is ready.";
}

export function safeTextList(value: unknown) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean).slice(0, 8);
  }
  if (typeof value === "string" && value.trim()) {
    return value
      .split(/[,;\n]/)
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 8);
  }
  return [];
}

export function relativeThreadTime(value?: string | null) {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfValue = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const dayDiff = Math.round((startOfToday - startOfValue) / 86_400_000);
  if (dayDiff === 0) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
  if (dayDiff === 1) {
    return "Yesterday";
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}
