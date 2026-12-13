import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ChatDetailContent } from "@/components/chat/chat-detail-content";
import { setPendingMessage, consumePendingMessage } from "@/lib/pending-message";

const mockSendMessage = vi.fn();
const mockStop = vi.fn();
const mockSetMessages = vi.fn();
const mockClearError = vi.fn();
const mockRegenerate = vi.fn();
const mockGetConversationHistory = vi.fn();
const mockUploadDocument = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

let mockChatState: {
  messages: Array<{ id: string; role: string; parts: Array<{ type: string; text?: string }> }>;
  status: "ready" | "submitted" | "streaming" | "error";
  error: Error | undefined;
} = {
  messages: [],
  status: "ready",
  error: undefined,
};

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "conv-123" }),
}));

vi.mock("@ai-sdk/react", () => ({
  useChat: () => ({
    messages: mockChatState.messages,
    sendMessage: mockSendMessage,
    status: mockChatState.status,
    stop: mockStop,
    setMessages: mockSetMessages,
    error: mockChatState.error,
    clearError: mockClearError,
    regenerate: mockRegenerate,
  }),
}));

vi.mock("ai", () => ({
  DefaultChatTransport: vi.fn(),
}));

vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return {
    getConversationHistory: (...args: unknown[]) => mockGetConversationHistory(...args),
    getChatStreamUrl: () => "/api/chat/message",
    authorizedFetch: vi.fn(),
    getCategories: vi.fn().mockResolvedValue([]),
    getDocuments: vi.fn().mockResolvedValue([]),
    uploadDocument: (...args: unknown[]) => mockUploadDocument(...args),
    MAX_FILE_SIZE: actual.MAX_FILE_SIZE,
    ALLOWED_EXTENSIONS: actual.ALLOWED_EXTENSIONS,
    validateUploadFile: actual.validateUploadFile,
    ApiError: actual.ApiError,
  };
});

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    success: mockToastSuccess,
    error: mockToastError,
    warning: vi.fn(),
    info: vi.fn(),
  }),
}));

function renderDetail() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ChatDetailContent />
    </QueryClientProvider>
  );
}

describe("ChatDetailContent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    consumePendingMessage();
    mockChatState = {
      messages: [],
      status: "ready",
      error: undefined,
    };
    mockGetConversationHistory.mockResolvedValue({
      conversation: { id: "conv-123", title: "Test chat" },
      messages: [],
    });
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("sends pending message once history resolves", async () => {
    setPendingMessage("What is AWS billing?", "Cloud");
    renderDetail();

    await waitFor(() => {
      expect(mockSendMessage).toHaveBeenCalledWith({
        text: "What is AWS billing?",
      });
    });
  });

  it("shows a thinking status while waiting for the first streamed token", async () => {
    mockChatState = {
      messages: [
        {
          id: "u1",
          role: "user",
          parts: [{ type: "text", text: "Describe billing services." }],
        },
      ],
      status: "submitted",
      error: undefined,
    };

    renderDetail();

    expect(
      await screen.findByText(/searching your documents and generating an answer/i)
    ).toBeInTheDocument();
  });

  it("renders chat errors with a working Retry button", async () => {
    mockChatState = {
      messages: [
        {
          id: "u1",
          role: "user",
          parts: [{ type: "text", text: "Describe billing services." }],
        },
      ],
      status: "error",
      error: new Error("Proxy request timed out"),
    };

    renderDetail();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Proxy request timed out");

    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    expect(mockClearError).toHaveBeenCalled();
    expect(mockRegenerate).toHaveBeenCalled();
  });

  it("submits user input via ChatComposer and clears error state", async () => {
    renderDetail();

    const input = await screen.findByRole("textbox", { name: /chat message/i });
    expect(input).toHaveFocus();
    fireEvent.change(input, { target: { value: "Summarize pricing" } });
    fireEvent.click(screen.getByRole("button", { name: /send message/i }));

    expect(mockClearError).toHaveBeenCalled();
    expect(mockSendMessage).toHaveBeenCalledWith({ text: "Summarize pricing" });
  });

  it("retries an assistant error message response via regenerate", async () => {
    mockChatState = {
      messages: [
        {
          id: "u1",
          role: "user",
          parts: [{ type: "text", text: "Describe billing services." }],
        },
        {
          id: "a1",
          role: "assistant",
          parts: [
            {
              type: "text",
              text: "I encountered an error while generating a response. Please try again.",
            },
          ],
        },
      ],
      status: "ready",
      error: undefined,
    };

    renderDetail();

    const retryBtn = await screen.findByRole("button", { name: /retry/i });
    fireEvent.click(retryBtn);

    expect(mockClearError).toHaveBeenCalled();
    expect(mockRegenerate).toHaveBeenCalledWith({ messageId: "a1" });
  });

  it("uploads a valid document from the chat composer and rejects files over 10MB", async () => {
    mockUploadDocument.mockResolvedValue({ documentId: "doc-1", title: "guide" });
    renderDetail();

    const fileInput = await screen.findByLabelText("Upload files");
    const validFile = new File(["hello"], "guide.pdf", { type: "application/pdf" });
    fireEvent.change(fileInput, { target: { files: [validFile] } });

    await waitFor(() => {
      expect(mockUploadDocument).toHaveBeenCalledWith(
        validFile,
        expect.any(Function),
        undefined
      );
      expect(mockToastSuccess).toHaveBeenCalledWith('Uploaded "guide.pdf"');
    });

    const oversizedFile = new File(["big"], "big.pdf", { type: "application/pdf" });
    Object.defineProperty(oversizedFile, "size", { value: 10 * 1024 * 1024 + 1 });
    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });

    expect(mockToastError).toHaveBeenCalledWith(
      expect.stringContaining("10 MB")
    );
    expect(
      screen.getByText(/papertalk can make mistakes, so double-check important info\./i)
    ).toBeInTheDocument();
  });
});
