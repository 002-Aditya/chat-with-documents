import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { DocumentTable } from "@/components/documents/document-table";
import type { Document } from "@/types";

const mockDeleteDocument = vi.fn();
const mockSuccess = vi.fn();
const mockError = vi.fn();

vi.mock("@/lib/api", () => ({
  deleteDocument: (...args: unknown[]) => mockDeleteDocument(...args),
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

describe("DocumentTable delete flow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDeleteDocument.mockResolvedValue(undefined);
  });

  it("opens the delete modal inside the backdrop and deletes the document", async () => {
    const onRefresh = vi.fn();
    render(
      <DocumentTable
        documents={sampleDocs}
        isLoading={false}
        onRefresh={onRefresh}
      />
    );

    const triggers = screen.getAllByLabelText("Document actions");
    fireEvent.click(triggers[0]);

    const deleteItem = await screen.findByText("Delete");
    fireEvent.click(deleteItem);

    const heading = await screen.findByText("Delete document");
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

    const triggers = screen.getAllByLabelText("Document actions");
    fireEvent.click(triggers[0]);
    fireEvent.click(await screen.findByText("Delete"));

    await screen.findByText("Delete document");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() => {
      expect(screen.queryByText("Delete document")).not.toBeInTheDocument();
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

    const triggers = screen.getAllByLabelText("Document actions");
    fireEvent.click(triggers[0]);
    fireEvent.click(await screen.findByText("Delete"));

    const confirmBtn = await screen.findByRole("button", {
      name: "Delete permanently",
    });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(mockError).toHaveBeenCalledWith("Failed to delete document");
    });
    expect(onRefresh).not.toHaveBeenCalled();
  });
});
