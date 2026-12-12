import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DocumentsPageContent } from "@/components/documents/documents-page-content";

const mockGetDocuments = vi.fn();

vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return {
    getDocuments: () => mockGetDocuments(),
    uploadDocument: vi.fn(),
    deleteDocument: vi.fn(),
    downloadDocument: vi.fn(),
    updateDocumentCategory: vi.fn(),
    MAX_FILE_SIZE: actual.MAX_FILE_SIZE,
    ALLOWED_EXTENSIONS: actual.ALLOWED_EXTENSIONS,
  };
});

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  }),
}));

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <DocumentsPageContent />
    </QueryClientProvider>
  );
}

describe("DocumentsPageContent empty state", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders a single unified empty upload hero without duplicate dropzone or search bar", async () => {
    mockGetDocuments.mockResolvedValue([]);
    renderPage();

    expect(
      await screen.findByText("Your document library is empty")
    ).toBeInTheDocument();
    expect(screen.getByText("Browse files")).toBeInTheDocument();
    expect(screen.getByText("1. Upload files")).toBeInTheDocument();
    expect(screen.getByText("2. Group by category")).toBeInTheDocument();
    expect(screen.getByText("3. Chat with sources")).toBeInTheDocument();

    expect(
      screen.getAllByRole("button", {
        name: /drop files here or click to upload/i,
      })
    ).toHaveLength(1);
    expect(
      screen.queryByPlaceholderText("Search documents...")
    ).not.toBeInTheDocument();
  });

  it("renders search bar and document table when documents exist", async () => {
    mockGetDocuments.mockResolvedValue([
      {
        id: "doc-1",
        title: "Cloud Guide",
        category: "AWS",
        createdAt: "2026-01-15T00:00:00.000Z",
        updatedAt: "2026-01-15T00:00:00.000Z",
        activeVersion: {
          id: "ver-1",
          versionNumber: 1,
          fileName: "cloud.pdf",
          mimeType: "application/pdf",
          fileSizeBytes: 1024,
          processingStatus: "ready",
          pageCount: 3,
          isActive: true,
          createdAt: "2026-01-15T00:00:00.000Z",
        },
      },
    ]);

    renderPage();

    await waitFor(() => {
      expect(
        screen.getByPlaceholderText("Search documents...")
      ).toBeInTheDocument();
    });
    expect(screen.getAllByText("Cloud Guide").length).toBeGreaterThan(0);
  });
});
