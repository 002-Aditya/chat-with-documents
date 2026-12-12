import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { UploadDropzone } from "@/components/documents/upload-dropzone";

vi.mock("@/lib/api", () => ({
  uploadDocument: vi.fn(),
  getCategories: vi.fn().mockResolvedValue([]),
  MAX_FILE_SIZE: 10 * 1024 * 1024,
  ALLOWED_EXTENSIONS: [".pdf", ".txt", ".md"],
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  }),
}));

describe("Category info tooltip", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders an info icon on Category (optional) and toggles the message on click", () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={client}>
        <UploadDropzone onUploadComplete={vi.fn()} />
      </QueryClientProvider>
    );

    const infoButton = screen.getByRole("button", { name: /category info/i });
    expect(infoButton).toHaveAttribute(
      "title",
      "If provided, faster responses will be there."
    );
    expect(infoButton).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(infoButton);
    expect(infoButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("tooltip")).toHaveTextContent(
      "If provided, faster responses will be there."
    );
  });
});
