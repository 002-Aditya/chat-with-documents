import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DocumentTable } from "@/components/documents/document-table";
import { UploadDropzone } from "@/components/documents/upload-dropzone";
import type { Document } from "@/types";

vi.mock("@/lib/api", () => ({
  deleteDocument: vi.fn(),
  updateDocumentCategory: vi.fn(),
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

const sampleDocs: Document[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    title: "Quarterly Report",
    category: "Finance",
    createdAt: "2026-01-15T00:00:00.000Z",
    updatedAt: "2026-01-15T00:00:00.000Z",
    activeVersion: {
      id: "22222222-2222-4222-8222-222222222222",
      versionNumber: 1,
      fileName: "report.pdf",
      mimeType: "application/pdf",
      fileSizeBytes: 1024,
      processingStatus: "ready",
      pageCount: 5,
      isActive: true,
      createdAt: "2026-01-15T00:00:00.000Z",
    },
  },
];

describe("Category info tooltip", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the info icon in the Category table header and toggles the tooltip", () => {
    render(
      <DocumentTable
        documents={sampleDocs}
        isLoading={false}
        onRefresh={vi.fn()}
      />
    );

    const categoryHeader = screen.getByRole("columnheader", {
      name: /category/i,
    });
    const infoButton = screen.getByRole("button", { name: /category info/i });
    expect(categoryHeader).toContainElement(infoButton);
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

  it("keeps the upload pre-category bar commented out", () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={client}>
        <UploadDropzone onUploadComplete={vi.fn()} />
      </QueryClientProvider>
    );

    expect(
      screen.queryByLabelText("Category")
    ).not.toBeInTheDocument();
  });
});
