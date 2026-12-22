import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { faqs, filterFaqs, HelpSupport } from "./help-support";

describe("filterFaqs", () => {
  it("filters by topic and by words in the question or answer", () => {
    expect(filterFaqs(faqs, "all", "")).toHaveLength(faqs.length);
    expect(filterFaqs(faqs, "payments", "").every((item) => item.topic === "payments")).toBe(true);
    expect(filterFaqs(faqs, "all", "PAYSTACK").map((item) => item.question)).toContain("Which payment method should I use?");
    expect(filterFaqs(faqs, "booking", "paystack")).toEqual([]);
  });

  it("only uses answers that exist", () => {
    for (const item of faqs) expect(item.answer.length, item.question).toBeGreaterThan(0);
  });
});

describe("HelpSupport", () => {
  it("opens an answer and narrows questions by topic and search", () => {
    render(<HelpSupport />);

    const question = screen.getByRole("button", { name: "Can I reschedule or cancel a booking?" });
    expect(question).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(question);
    expect(question).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/Open Appointments under My care/)).toBeVisible();

    fireEvent.click(within(screen.getByRole("group", { name: "Topics" })).getByRole("button", { name: "Account" }));
    expect(screen.queryByRole("button", { name: "Can I reschedule or cancel a booking?" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "How do I update my details?" })).toBeInTheDocument();

    fireEvent.change(screen.getByRole("searchbox", { name: "Search help" }), { target: { value: "zzz" } });
    expect(screen.getByText("No answers match")).toBeInTheDocument();
  });

  it("offers Messages and email, and no ticket or live chat that the backend can't support", () => {
    render(<HelpSupport />);
    expect(screen.getByRole("link", { name: /Message your care team/ })).toHaveAttribute("href", "/messages");
    expect(screen.getByRole("link", { name: /Email us/ })).toHaveAttribute("href", "mailto:support@caretekk.com");
    expect(screen.queryByText(/ticket/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/live chat/i)).not.toBeInTheDocument();
  });
});
