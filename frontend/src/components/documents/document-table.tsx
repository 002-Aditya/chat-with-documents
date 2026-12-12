"use client";

import { useState, useMemo, type FormEvent } from "react";
import { Button, Dropdown, Modal, Skeleton } from "@heroui/react";
import {
  MoreVertical,
  Trash2,
  AlertTriangle,
  Tag,
  Plus,
  Download,
  Loader2,
} from "lucide-react";
import type { Document } from "@/types";
import {
  deleteDocument,
  downloadDocument,
  updateDocumentCategory,
} from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { CategoryInfoTooltip } from "@/components/documents/category-info-tooltip";
import { DocumentFileIcon } from "@/components/documents/document-file-icon";
import { InstantTooltip } from "@/components/ui/instant-tooltip";

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  });
}

interface Props {
  documents: Document[];
  isLoading: boolean;
  onRefresh: () => void;
  availableCategories?: string[];
}

export function DocumentTable({
  documents,
  isLoading,
  onRefresh,
  availableCategories,
}: Props) {
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [categoryDoc, setCategoryDoc] = useState<Document | null>(null);
  const [categoryInput, setCategoryInput] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const { success, error } = useToast();

  async function handleDownload(doc: Document) {
    if (downloadingId) return;
    setDownloadingId(doc.id);
    try {
      await downloadDocument(
        doc.id,
        doc.activeVersion?.fileName || doc.title
      );
    } catch {
      error("Failed to download document");
    } finally {
      setDownloadingId(null);
    }
  }

  const knownCategories = useMemo(() => {
    const set = new Set<string>(availableCategories ?? []);
    for (const d of documents) {
      if (d.category) set.add(d.category);
    }
    return Array.from(set).sort();
  }, [availableCategories, documents]);

  function openCategoryModal(doc: Document) {
    setCategoryDoc(doc);
    setCategoryInput(doc.category ?? "");
  }

  function openDeleteModal(docId: string) {
    setDeleteId(docId);
    setModalOpen(true);
  }

  async function handleSaveCategory(e: FormEvent) {
    e.preventDefault();
    if (!categoryDoc || savingCategory) return;
    setSavingCategory(true);
    const trimmed = categoryInput.trim();
    try {
      await updateDocumentCategory(categoryDoc.id, trimmed || null);
      success(trimmed ? "Category updated" : "Category removed");
      onRefresh();
      setCategoryDoc(null);
      setCategoryInput("");
    } catch {
      error("Failed to update category");
    } finally {
      setSavingCategory(false);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteDocument(deleteId);
      success("Document deleted");
      onRefresh();
    } catch {
      error("Failed to delete document");
    } finally {
      setDeleting(false);
      setDeleteId(null);
      setModalOpen(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <>
      {/* Desktop table with direct action icons */}
      <div className="hidden w-full overflow-x-auto rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] md:block md:overflow-visible">
        <table
          className="w-full border-collapse text-left"
          aria-label="Documents"
        >
          <thead>
            <tr className="border-b border-[var(--app-outline-variant)] bg-[var(--app-surface-container)]/50 dark:bg-[var(--app-background)]/60">
              <th
                scope="col"
                className="px-6 py-3 text-xs font-medium text-[var(--app-secondary)] dark:text-[var(--app-foreground)]"
              >
                Name
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-medium text-[var(--app-secondary)] dark:text-[var(--app-foreground)]"
              >
                <span className="inline-flex items-center gap-1">
                  Category
                  <CategoryInfoTooltip />
                </span>
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-medium text-[var(--app-secondary)] dark:text-[var(--app-foreground)]"
              >
                Uploaded
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-right text-xs font-medium text-[var(--app-secondary)] dark:text-[var(--app-foreground)]"
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--app-outline-variant)]">
            {documents.map((doc) => {
              const status = doc.activeVersion?.processingStatus ?? "pending";

              return (
                <tr
                  key={doc.id}
                  className="transition-colors duration-120 hover:bg-[var(--app-surface-container)]/40"
                >
                  <td className="max-w-[260px] px-6 py-3.5 lg:max-w-md">
                    <div className="flex items-center gap-2.5 text-sm font-normal text-[var(--app-foreground)]">
                      <DocumentFileIcon
                        fileName={doc.activeVersion?.fileName}
                        mimeType={doc.activeVersion?.mimeType}
                        title={doc.title}
                        isFailed={status === "failed"}
                      />
                      <span className="truncate">{doc.title}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    {doc.category ? (
                      <button
                        type="button"
                        onClick={() => openCategoryModal(doc)}
                        aria-label={`Edit category pill for ${doc.title}`}
                        className="inline-flex cursor-pointer items-center rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--app-secondary)] transition-colors hover:border-[var(--app-primary)] hover:text-[var(--app-foreground)] dark:text-[var(--app-foreground)]"
                      >
                        {doc.category}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openCategoryModal(doc)}
                        aria-label={`Add category for ${doc.title}`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-dashed border-[var(--app-outline-variant)] px-2.5 py-0.5 text-xs font-medium text-[var(--app-secondary)] transition-colors hover:border-[var(--app-primary)] hover:text-[var(--app-foreground)]"
                      >
                        <Plus size={12} aria-hidden="true" />
                        Add category
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-sm text-[var(--app-secondary)] tabular-nums">
                    {formatDate(doc.createdAt)}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <InstantTooltip content="Download document" align="end">
                        <button
                          type="button"
                          onClick={() => void handleDownload(doc)}
                          disabled={downloadingId === doc.id}
                          aria-label={`Download ${doc.title}`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--app-secondary)] transition-colors hover:bg-[var(--app-surface-container)] hover:text-[var(--app-foreground)] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {downloadingId === doc.id ? (
                            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                          ) : (
                            <Download size={16} aria-hidden="true" />
                          )}
                        </button>
                      </InstantTooltip>
                      <InstantTooltip
                        content={doc.category ? "Edit category" : "Add category"}
                        align="end"
                      >
                        <button
                          type="button"
                          onClick={() => openCategoryModal(doc)}
                          aria-label={
                            doc.category
                              ? `Edit category for ${doc.title}`
                              : `Set category for ${doc.title}`
                          }
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--app-secondary)] transition-colors hover:bg-[var(--app-surface-container)] hover:text-[var(--app-foreground)]"
                        >
                          <Tag size={16} aria-hidden="true" />
                        </button>
                      </InstantTooltip>
                      <InstantTooltip content="Delete document" align="end">
                        <button
                          type="button"
                          onClick={() => openDeleteModal(doc.id)}
                          aria-label={`Delete ${doc.title}`}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--app-secondary)] transition-colors hover:bg-[var(--app-danger-container)] hover:text-[var(--app-danger)]"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </InstantTooltip>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards with 3-dot actions menu */}
      <div className="flex flex-col gap-2.5 md:hidden">
        {documents.map((doc) => {
          const status = doc.activeVersion?.processingStatus ?? "pending";

          return (
            <article
              key={doc.id}
              className="flex flex-col gap-2.5 rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <DocumentFileIcon
                    fileName={doc.activeVersion?.fileName}
                    mimeType={doc.activeVersion?.mimeType}
                    title={doc.title}
                    isFailed={status === "failed"}
                  />
                  <span className="truncate text-sm font-medium text-[var(--app-foreground)]">
                    {doc.title}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Dropdown>
                    <Dropdown.Trigger aria-label="Document actions">
                      <span className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[var(--app-secondary)] hover:bg-[var(--app-surface-container)]">
                        <MoreVertical size={16} />
                      </span>
                    </Dropdown.Trigger>
                    <Dropdown.Popover>
                      <Dropdown.Menu
                        aria-label="Actions"
                        onAction={(key) => {
                          if (key === "download") {
                            void handleDownload(doc);
                          }
                          if (key === "category") {
                            openCategoryModal(doc);
                          }
                          if (key === "delete") {
                            openDeleteModal(doc.id);
                          }
                        }}
                      >
                        <Dropdown.Item id="download" textValue="Download">
                          <div className="flex items-center gap-2">
                            <Download size={16} />
                            Download
                          </div>
                        </Dropdown.Item>
                        <Dropdown.Item
                          id="category"
                          textValue={
                            doc.category ? "Edit category" : "Add category"
                          }
                        >
                          <div className="flex items-center gap-2">
                            <Tag size={16} />
                            {doc.category ? "Edit category" : "Add category"}
                          </div>
                        </Dropdown.Item>
                        <Dropdown.Item id="delete" textValue="Delete">
                          <div className="flex items-center gap-2 text-[var(--app-danger)]">
                            <Trash2 size={16} />
                            Delete
                          </div>
                        </Dropdown.Item>
                      </Dropdown.Menu>
                    </Dropdown.Popover>
                  </Dropdown>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[var(--app-secondary)]">
                {doc.category ? (
                  <button
                    type="button"
                    onClick={() => openCategoryModal(doc)}
                    className="rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--app-foreground)]"
                  >
                    {doc.category}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openCategoryModal(doc)}
                    className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--app-outline-variant)] px-2.5 py-0.5 text-xs font-medium text-[var(--app-secondary)]"
                  >
                    <Plus size={11} aria-hidden="true" />
                    Add category
                  </button>
                )}
                <span className="tabular-nums">{formatDate(doc.createdAt)}</span>
              </div>
            </article>
          );
        })}
      </div>

      {/* Category edit modal */}
      <Modal
        isOpen={!!categoryDoc}
        onOpenChange={(open) => {
          if (savingCategory) return;
          if (!open) {
            setCategoryDoc(null);
            setCategoryInput("");
          }
        }}
      >
        <Modal.Backdrop isDismissable={!savingCategory}>
          <Modal.Container>
            <Modal.Dialog>
              <form onSubmit={handleSaveCategory}>
                <Modal.Header>
                  <div className="flex items-center gap-2">
                    <Tag
                      size={18}
                      className="text-[var(--app-primary)] dark:text-[var(--app-foreground)]"
                    />
                    <Modal.Heading>
                      {categoryDoc?.category ? "Edit category" : "Add category"}
                    </Modal.Heading>
                  </div>
                </Modal.Header>
                <Modal.Body>
                  <div className="flex flex-col gap-3">
                    <p className="text-sm text-[var(--app-secondary)]">
                      Set a category for{" "}
                      <strong className="font-medium text-[var(--app-foreground)]">
                        {categoryDoc?.title}
                      </strong>
                      .
                    </p>
                    <input
                      type="text"
                      value={categoryInput}
                      onChange={(e) => setCategoryInput(e.target.value)}
                      placeholder="e.g. Finance, Engineering, Legal..."
                      aria-label="Document category"
                      maxLength={100}
                      autoFocus
                      className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-background)] px-3.5 py-2 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)]"
                    />
                    {knownCategories.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {knownCategories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setCategoryInput(cat)}
                            className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                              categoryInput.trim() === cat
                                ? "border-[var(--app-primary)] bg-[var(--app-primary)] text-[var(--app-primary-foreground)]"
                                : "border-[var(--app-outline-variant)] bg-[var(--app-surface-container)] text-[var(--app-foreground)]"
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </Modal.Body>
                <Modal.Footer>
                  {categoryDoc?.category && (
                    <Button
                      variant="ghost"
                      onPress={() => setCategoryInput("")}
                      isDisabled={savingCategory || !categoryInput}
                    >
                      Clear
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    onPress={() => {
                      setCategoryDoc(null);
                      setCategoryInput("");
                    }}
                    isDisabled={savingCategory}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    isDisabled={savingCategory}
                  >
                    {savingCategory ? "Saving..." : "Save category"}
                  </Button>
                </Modal.Footer>
              </form>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      {/* Delete confirmation modal */}
      <Modal
        isOpen={modalOpen}
        onOpenChange={(open) => {
          if (deleting) return;
          setModalOpen(open);
          if (!open) setDeleteId(null);
        }}
      >
        <Modal.Backdrop isDismissable={!deleting}>
          <Modal.Container>
            <Modal.Dialog>
              <Modal.Header>
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    size={20}
                    className="text-[var(--app-danger)]"
                  />
                  <Modal.Heading>Delete document</Modal.Heading>
                </div>
              </Modal.Header>
              <Modal.Body>
                <p>
                  This action is <strong>permanent</strong> and cannot be undone.
                  All versions of this document and its chat citations will be
                  lost.
                </p>
              </Modal.Body>
              <Modal.Footer>
                <Button
                  variant="ghost"
                  onPress={() => setModalOpen(false)}
                  isDisabled={deleting}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  onPress={handleDelete}
                  isDisabled={deleting}
                >
                  {deleting ? "Deleting..." : "Delete permanently"}
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </>
  );
}
