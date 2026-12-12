import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ChatCategorySelector } from "@/components/chat/chat-category-selector";

const mockGetCategories = vi.fn();
const mockGetDocuments = vi.fn();

vi.mock("@/lib/api", () => ({
  getCategories: () => mockGetCategories(),
  getDocuments: () => mockGetDocuments(),
}));

function renderWithQuery(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>
  );
}

describe("ChatCategorySelector", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCategories.mockResolvedValue(["Engineering", "Finance"]);
    mockGetDocuments.mockResolvedValue([
      {
        id: "1",
        title: "Spec",
        category: "Engineering",
        createdAt: "",
        updatedAt: "",
        activeVersion: { processingStatus: "ready" },
      },
      {
        id: "2",
        title: "Budget",
        category: "Finance",
        createdAt: "",
        updatedAt: "",
        activeVersion: { processingStatus: "ready" },
      },
      {
        id: "3",
        title: "Draft",
        category: "Finance",
        createdAt: "",
        updatedAt: "",
        activeVersion: { processingStatus: "processing" },
      },
    ]);
  });

  it("renders HeroUI Select with categories and updates selection", async () => {
    const onChange = vi.fn();
    renderWithQuery(<ChatCategorySelector value="" onChange={onChange} />);

    await waitFor(() => {
      expect(screen.getByText("2 ready documents in scope")).toBeInTheDocument();
    });

    const trigger = screen.getByRole("button", {
      name: /select document category/i,
    });
    expect(trigger).toHaveTextContent("All categories");

    fireEvent.click(trigger);

    const financeOption = await screen.findByRole("option", {
      name: "Finance",
    });
    fireEvent.click(financeOption);

    expect(onChange).toHaveBeenCalledWith("Finance");
  });

  it("shows filtered ready count and resets when Reset is clicked", async () => {
    const onChange = vi.fn();
    renderWithQuery(
      <ChatCategorySelector value="Finance" onChange={onChange} />
    );

    await waitFor(() => {
      expect(screen.getByText("1 ready document in scope")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(onChange).toHaveBeenCalledWith("");
  });
});
