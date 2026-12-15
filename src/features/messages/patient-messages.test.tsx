import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/messages",
  useSearchParams: () => new URLSearchParams(),
}));

const user = vi.hoisted(() => ({ value: { id: 7, role: "patient" } as { id: number; role: string } }));
vi.mock("@/lib/auth/use-auth", () => ({
  useCurrentUser: () => ({ data: user.value, isLoading: false }),
}));

const mocks = vi.hoisted(() => ({ threads: vi.fn(), messages: vi.fn(), realtimeTicket: vi.fn() }));
vi.mock("@/lib/api/endpoints", () => ({
  messagingApi: {
    threads: mocks.threads,
    messages: mocks.messages,
    realtimeTicket: mocks.realtimeTicket,
    sessionAction: vi.fn(),
    createMessage: vi.fn(),
    endConsultation: vi.fn(),
    createDispute: vi.fn(),
    initAttachmentUpload: vi.fn(),
    uploadAttachmentFile: vi.fn(),
  },
}));

import type { Message, Thread } from "@/lib/types/backend";

import { MessagesClient } from "./messages-client";

const page = <T,>(results: T[]) => ({ count: results.length, next: null, previous: null, results });

function thread(overrides: Partial<Thread>): Thread {
  return {
    id: 1,
    patient: 7,
    doctor: 3,
    doctor_profile: { id: 3, display_name: "Amina Bello", specialty: "General practice" },
    last_message: {
      id: 10,
      body: "Please send me the readings before our review tomorrow.",
      sender: 3,
      sender_role: "doctor",
      sender_name: "Amina Bello",
      created_at: new Date().toISOString(),
    },
    unread_count: 0,
    consultation_lifecycle_status: "open",
    can_send_messages: true,
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

const threads = [
  thread({ id: 1, unread_count: 2 }),
  thread({
    id: 2,
    doctor: 4,
    doctor_profile: { id: 4, display_name: "Dr. Chidi Okafor" },
    last_message: { id: 11, body: "Hope the cough is easing.", sender: 4, sender_role: "doctor", sender_name: "Chidi Okafor", created_at: new Date().toISOString() },
  }),
];

function message(overrides: Partial<Message>): Message {
  return {
    id: 100,
    thread: 1,
    sender: 3,
    body: "How are you feeling today?",
    attachment_url: "",
    created_at: new Date().toISOString(),
    read_at: null,
    ...overrides,
  };
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return render(<MessagesClient />, { wrapper });
}

beforeEach(() => {
  user.value = { id: 7, role: "patient" };
  mocks.threads.mockReset().mockResolvedValue(page(threads));
  mocks.messages.mockReset().mockResolvedValue(page([message({})]));
  // The live socket is not under test: keep the ticket request pending.
  mocks.realtimeTicket.mockReset().mockReturnValue(new Promise(() => {}));
  Element.prototype.scrollTo = vi.fn();
});

describe("patient messages", () => {
  it("lists conversations with unread info from the API and no mark-all-read action", async () => {
    renderPage();
    const list = await screen.findByRole("list", { name: "Conversations" });
    const rows = within(list).getAllByRole("button");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("Dr. Amina Bello");
    expect(rows[0]).toHaveTextContent("Please send me the readings");
    expect(within(rows[0]).getByText("2 unread messages")).toBeInTheDocument();
    expect(rows[1]).not.toHaveTextContent(/unread/);
    expect(screen.getByRole("button", { name: "Unread (1)" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /mark all read/i })).not.toBeInTheDocument();
    expect(screen.getByText("No conversation open")).toBeInTheDocument();
  });

  it("filters by search text and by unread", async () => {
    renderPage();
    const list = await screen.findByRole("list", { name: "Conversations" });
    const search = screen.getByRole("searchbox", { name: "Search conversations" });

    fireEvent.change(search, { target: { value: "cough" } });
    expect(within(list).getAllByRole("button")).toHaveLength(1);
    expect(within(list).getByRole("button")).toHaveTextContent("Dr. Chidi Okafor");

    fireEvent.change(search, { target: { value: "nobody" } });
    expect(screen.getByText("No matching conversations")).toBeInTheDocument();

    fireEvent.change(search, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Unread (1)" }));
    expect(screen.getByRole("button", { name: "Unread (1)" })).toHaveAttribute("aria-pressed", "true");
    const unreadRows = within(screen.getByRole("list", { name: "Conversations" })).getAllByRole("button");
    expect(unreadRows).toHaveLength(1);
    expect(unreadRows[0]).toHaveTextContent("Dr. Amina Bello");
  });

  it("shows an empty state when there are no conversations", async () => {
    mocks.threads.mockResolvedValue(page([]));
    renderPage();
    expect(await screen.findByText("No conversations yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /book appointment/i })).toHaveAttribute("href", "/appointments/book");
  });

  it("offers a retry when conversations fail to load", async () => {
    mocks.threads.mockRejectedValueOnce(new Error("Network down"));
    renderPage();
    expect(await screen.findByText("Conversations could not load")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("list", { name: "Conversations" })).toBeInTheDocument();
  });

  it("opens the selected conversation with its messages and a back control", async () => {
    renderPage();
    const list = await screen.findByRole("list", { name: "Conversations" });
    const first = within(list).getAllByRole("button")[0];
    fireEvent.click(first);

    await waitFor(() => expect(mocks.messages).toHaveBeenCalledWith(1));
    expect(first).toHaveAttribute("aria-current", "true");
    const pane = screen.getByRole("region", { name: "Conversation with Amina Bello" });
    expect(await within(pane).findByText("How are you feeling today?")).toBeInTheDocument();
    expect(within(pane).getByRole("textbox")).toBeEnabled();
    expect(within(pane).getByRole("button", { name: "Back to consultations" })).toBeInTheDocument();
    expect(screen.queryByText("No conversation open")).not.toBeInTheDocument();
  });

  it("keeps the existing layout for doctors", async () => {
    user.value = { id: 3, role: "doctor" };
    renderPage();
    expect(await screen.findAllByText("Patient #7")).not.toHaveLength(0);
    expect(screen.queryByRole("group", { name: "Filter conversations" })).not.toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Conversations" })).not.toBeInTheDocument();
  });
});
