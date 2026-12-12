import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { DocumentTable } from "@/components/documents/document-table";
import type { Document } from "@/types";

const mockDeleteDocument = vi.fn();
const mockDownloadDocument = vi.fn();
const mockUpdateDocumentCategory = vi.fn();
const mockSuccess = vi.fn();
const mockError = vi.fn();

vi.mock("@/lib/api", () => ({
  deleteDocument: (...args: unknown[]) => mockDeleteDocument(...args),
  downloadDocument: (...args: unknown[]) => mockDownloadDocument(...args),
  updateDocumentCategory: (...args: unknown[]) =>
    mockUpdateDocumentCategory(...args),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    success: mockSuccess,
    error: mockError,
  }),
}));

const sampleDocs: Document[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    title: "Quarterly Report",
    category: null,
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

describe("DocumentTable actions and modals", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDeleteDocument.mockResolvedValue(undefined);
    mockDownloadDocument.mockResolvedValue(undefined);
    mockUpdateDocumentCategory.mockResolvedValue({
      documentId: sampleDocs[0].id,
      category: "Finance",
    });
  });

  it("opens the delete modal from the direct desktop icon and deletes the document", async () => {
    const onRefresh = vi.fn();
    render(
      <DocumentTable
        documents={sampleDocs}
        isLoading={false}
        onRefresh={onRefresh}
      />
    );

    fireEvent.click(screen.getByLabelText("Delete Quarterly Report"));

    const heading = await screen.findByRole("heading", {
      name: "Delete document",
    });
    expect(heading).toBeVisible();

    const backdrop = document.querySelector('[data-slot="modal-backdrop"]');
    const container = document.querySelector('[data-slot="modal-container"]');
    expect(backdrop).not.toBeNull();
    expect(container).not.toBeNull();
    expect(backdrop).toContainElement(container as HTMLElement);
    expect(backdrop).not.toHaveAttribute("inert");

    const confirmBtn = screen.getByRole("button", {
      name: "Delete permanently",
    });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(mockDeleteDocument).toHaveBeenCalledWith(sampleDocs[0].id);
    });
    expect(mockSuccess).toHaveBeenCalledWith("Document deleted");
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("closes the modal on cancel without deleting", async () => {
    const onRefresh = vi.fn();
    render(
      <DocumentTable
        documents={sampleDocs}
        isLoading={false}
        onRefresh={onRefresh}
      />
    );

    fireEvent.click(screen.getByLabelText("Delete Quarterly Report"));

    await screen.findByRole("heading", { name: "Delete document" });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() => {
      expect(
        screen.queryByRole("heading", { name: "Delete document" })
      ).not.toBeInTheDocument();
    });
    expect(mockDeleteDocument).not.toHaveBeenCalled();
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("shows an error toast when deletion fails", async () => {
    mockDeleteDocument.mockRejectedValueOnce(new Error("Server error"));
    const onRefresh = vi.fn();
    render(
      <DocumentTable
        documents={sampleDocs}
        isLoading={false}
        onRefresh={onRefresh}
      />
    );

    fireEvent.click(screen.getByLabelText("Delete Quarterly Report"));

    const confirmBtn = await screen.findByRole("button", {
      name: "Delete permanently",
    });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(mockError).toHaveBeenCalledWith("Failed to delete document");
    });
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it("opens the category modal from the direct desktop icon and saves a new category", async () => {
    const onRefresh = vi.fn();
    render(
      <DocumentTable
        documents={sampleDocs}
        isLoading={false}
        onRefresh={onRefresh}
        availableCategories={["Engineering"]}
      />
    );

    fireEvent.click(screen.getByLabelText("Set category for Quarterly Report"));

    const input = await screen.findByLabelText("Document category");
    fireEvent.change(input, { target: { value: "Finance" } });
    fireEvent.click(screen.getByRole("button", { name: "Save category" }));

    await waitFor(() => {
      expect(mockUpdateDocumentCategory).toHaveBeenCalledWith(
        sampleDocs[0].id,
        "Finance"
      );
    });
    expect(mockSuccess).toHaveBeenCalledWith("Category updated");
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("keeps the mobile 3-dot menu without an Open option", async () => {
    const onRefresh = vi.fn();
    render(
      <DocumentTable
        documents={sampleDocs}
        isLoading={false}
        onRefresh={onRefresh}
      />
    );

    expect(
      screen.queryByRole("columnheader", { name: "Status" })
    ).not.toBeInTheDocument();

    const mobileMenuTrigger = screen.getByLabelText("Document actions");
    fireEvent.click(mobileMenuTrigger);

    expect(await screen.findByText("Delete")).toBeInTheDocument();
    expect(screen.queryByText("Open")).not.toBeInTheDocument();
  });

  it("renders separate file icons for .pdf, .docx, and .md documents", () => {
    const multiTypeDocs: Document[] = [
      sampleDocs[0],
      {
        ...sampleDocs[0],
        id: "33333333-3333-4333-8333-333333333333",
        title: "Architecture Spec",
        activeVersion: {
          ...sampleDocs[0].activeVersion!,
          id: "44444444-4444-4444-8444-444444444444",
          fileName: "spec.docx",
          mimeType:
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        },
      },
      {
        ...sampleDocs[0],
        id: "55555555-5555-4555-8555-555555555555",
        title: "README Notes",
        activeVersion: {
          ...sampleDocs[0].activeVersion!,
          id: "66666666-6666-4666-8666-666666666666",
          fileName: "README.md",
          mimeType: "text/markdown",
        },
      },
    ];

    const { container } = render(
      <DocumentTable
        documents={multiTypeDocs}
        isLoading={false}
        onRefresh={vi.fn()}
      />
    );

    expect(container.querySelector('[data-file-type="pdf"]')).toHaveTextContent("PDF");
    expect(container.querySelector('[data-file-type="docx"]')).toHaveTextContent("DOC");
    expect(container.querySelector('[data-file-type="md"]')).toHaveTextContent("MD");
  });

  it("downloads a document from the Action column and renders instant tooltips", async () => {
    render(
      <DocumentTable
        documents={sampleDocs}
        isLoading={false}
        onRefresh={vi.fn()}
      />
    );

    const tooltips = screen.getAllByRole("tooltip", { hidden: true });
    expect(tooltips.some((t) => t.textContent === "Download document")).toBe(true);
    expect(tooltips.some((t) => t.textContent === "Add category")).toBe(true);
    expect(tooltips.some((t) => t.textContent === "Delete document")).toBe(true);

    fireEvent.click(screen.getByLabelText("Download Quarterly Report"));

    await waitFor(() => {
      expect(mockDownloadDocument).toHaveBeenCalledWith(
        sampleDocs[0].id,
        "report.pdf"
      );
    });
  });

  it("shows an error toast when downloading fails", async () => {
    mockDownloadDocument.mockRejectedValueOnce(new Error("Download error"));

    render(
      <DocumentTable
        documents={sampleDocs}
        isLoading={false}
        onRefresh={vi.fn()}
      />
    );

    fireEvent.click(screen.getByLabelText("Download Quarterly Report"));

    await waitFor(() => {
      expect(mockError).toHaveBeenCalledWith("Failed to download document");
    });
  });
});
