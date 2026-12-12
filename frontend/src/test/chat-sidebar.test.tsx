import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ChatSidebar } from "@/components/chat/chat-sidebar";

const mockGetConversations = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/chat/conv-1",
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    onClick,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
    onClick?: () => void;
  }) => (
    <a href={href} onClick={onClick} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/api", () => ({
  getConversations: () => mockGetConversations(),
}));

function renderMobileSidebar() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ChatSidebar isMobile />
    </QueryClientProvider>
  );
}

describe("ChatSidebar mobile drawer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetConversations.mockResolvedValue([
      {
        id: "conv-1",
        title: "Give me summary of my resume",
        createdAt: "",
        updatedAt: "",
      },
      {
        id: "conv-2",
        title: "AWS billing overview",
        createdAt: "",
        updatedAt: "",
      },
    ]);
  });

  it("opens the mobile drawer with aligned header, New chat CTA, and search filtering", async () => {
    renderMobileSidebar();

    await waitFor(() => {
      expect(
        screen.getByText("Give me summary of my resume")
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /open chat history/i }));

    expect(
      await screen.findByRole("heading", { name: "Chats" })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(screen.getByText("Recent")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();

    const searchInput = screen.getByLabelText("Search chats");
    fireEvent.change(searchInput, { target: { value: "billing" } });

    expect(screen.getByText("AWS billing overview")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Give me summary of my resume" })
    ).not.toBeInTheDocument();
  });
});
