import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MessageItem } from "@/components/chat/message-item";

const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: { id: "u1", name: "Prateek Kumar", email: "p@example.com", createdAt: "" } }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
    warning: vi.fn(),
    info: vi.fn(),
  }),
}));

describe("MessageItem copy button", () => {
  const writeText = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    writeText.mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
  });

  it("copies assistant response without citation markers from the icon button", async () => {
    render(
      <MessageItem
        message={{
          id: "m1",
          role: "assistant",
          content: "AWS Cost Explorer tracks usage [1].\nBudgets alert on thresholds [2].",
          isRefusal: false,
          citations: [],
          createdAt: "",
        }}
      />
    );

    const copyBtn = screen.getByRole("button", { name: /copy answer/i });
    expect(copyBtn.textContent).toBe("");
    const tooltipWrapper = copyBtn.closest(".group\\/tip");
    expect(tooltipWrapper).toHaveClass("absolute", "right-3", "top-3");
    expect(tooltipWrapper).not.toHaveClass("relative");
    fireEvent.click(copyBtn);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        "AWS Cost Explorer tracks usage.\nBudgets alert on thresholds."
      );
      expect(mockToastSuccess).toHaveBeenCalledWith(
        "Successfully copied to clipboard"
      );
      expect(screen.getByRole("button", { name: /copied/i })).toBeInTheDocument();
    });
  });

  it("does not render a copy button on user messages", () => {
    render(
      <MessageItem
        message={{
          id: "m2",
          role: "user",
          content: "Describe billing services.",
          isRefusal: false,
          citations: [],
          createdAt: "",
        }}
      />
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows an error toast when clipboard copy fails", async () => {
    writeText.mockRejectedValue(new Error("Clipboard denied"));

    render(
      <MessageItem
        message={{
          id: "m3",
          role: "assistant",
          content: "Answer text",
          isRefusal: false,
          citations: [],
          createdAt: "",
        }}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /copy answer/i }));

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("Failed to copy message");
    });
  });

  it("renders a Retry button on an error message response and invokes onRetry", () => {
    const onRetry = vi.fn();

    render(
      <MessageItem
        onRetry={onRetry}
        message={{
          id: "m4",
          role: "assistant",
          content:
            "I encountered an error while generating a response. Please try again.",
          isRefusal: true,
          citations: [],
          createdAt: "",
        }}
      />
    );

    expect(screen.getByText("Error generating response")).toBeInTheDocument();
    const retryBtn = screen.getByRole("button", { name: /retry/i });
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders a Retry button on 'Not found in your documents' refusal responses", () => {
    const onRetry = vi.fn();

    render(
      <MessageItem
        onRetry={onRetry}
        message={{
          id: "m5",
          role: "assistant",
          content:
            "Based on the provided context, there is no relevant information available.",
          isRefusal: true,
          citations: [],
          createdAt: "",
        }}
      />
    );

    expect(screen.getByText("Not found in your documents")).toBeInTheDocument();
    const retryBtn = screen.getByRole("button", { name: /retry/i });
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
