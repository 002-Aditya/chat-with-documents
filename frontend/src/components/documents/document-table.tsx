"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Dropdown, Modal, Skeleton } from "@heroui/react";
import {
  MoreVertical,
  Eye,
  Trash2,
  FileText,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import type { Document, ProcessingStatus } from "@/types";
import { deleteDocument } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const statusStyleMap: Record<
  ProcessingStatus,
  { className: string; label: string; Icon: typeof CheckCircle }
> = {
  ready: {
    className:
      "bg-[var(--app-success-container)] text-[var(--app-on-success-container)]",
    label: "Ready",
    Icon: CheckCircle,
  },
  processing: {
    className:
      "bg-[var(--app-warning-container)] text-[var(--app-on-warning-container)]",
    label: "Processing",
    Icon: RefreshCw,
  },
  pending: {
    className:
      "bg-[var(--app-warning-container)] text-[var(--app-on-warning-container)]",
    label: "Pending",
    Icon: RefreshCw,
  },
  failed: {
    className:
      "bg-[var(--app-danger-container)] text-[var(--app-on-danger-container)]",
    label: "Failed",
    Icon: AlertCircle,
  },
};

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
}

export function DocumentTable({ documents, isLoading, onRefresh }: Props) {
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const { success, error } = useToast();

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
      {/* Desktop table */}
      <div className="hidden w-full overflow-x-auto rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] md:block">
        <table className="w-full border-collapse text-left" aria-label="Documents">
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
                Category
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-xs font-medium text-[var(--app-secondary)] dark:text-[var(--app-foreground)]"
              >
                Status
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
              const v = doc.activeVersion;
              const status = v?.processingStatus ?? "pending";
              const statusMeta = statusStyleMap[status];
              const StatusIcon = statusMeta.Icon;

              return (
                <tr
                  key={doc.id}
                  className="transition-colors duration-120 hover:bg-[var(--app-surface-container)]/40"
                >
                  <td className="px-6 py-3.5">
                    <Link
                      href={`/documents/${doc.id}`}
                      className="flex items-center gap-2.5 text-sm font-normal text-[var(--app-foreground)] hover:underline"
                    >
                      <FileText
                        size={17}
                        className={`shrink-0 ${
                          status === "failed"
                            ? "text-[var(--app-danger)]"
                            : "text-[var(--app-primary)] dark:text-[var(--app-secondary)]"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{doc.title}</span>
                    </Link>
                  </td>
                  <td className="px-4 py-3.5">
                    {doc.category ? (
                      <span className="inline-flex items-center rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--app-secondary)] dark:text-[var(--app-foreground)]">
                        {doc.category}
                      </span>
                    ) : (
                      <span className="text-xs text-[var(--app-secondary)]">
                        —
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      role="status"
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusMeta.className}`}
                    >
                      <StatusIcon
                        size={13}
                        className={status === "processing" ? "animate-spin" : ""}
                        aria-hidden="true"
                      />
                      {statusMeta.label}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-[var(--app-secondary)] tabular-nums">
                    {formatDate(doc.createdAt)}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <Dropdown>
                      <Dropdown.Trigger aria-label="Document actions">
                        <span className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[var(--app-secondary)] transition-colors hover:bg-[var(--app-surface-container)] hover:text-[var(--app-foreground)]">
                          <MoreVertical size={17} />
                        </span>
                      </Dropdown.Trigger>
                      <Dropdown.Popover>
                        <Dropdown.Menu
                          aria-label="Actions"
                          onAction={(key) => {
                            if (key === "delete") {
                              setDeleteId(doc.id);
                              setModalOpen(true);
                            }
                          }}
                        >
                          <Dropdown.Item
                            id="open"
                            textValue="Open"
                            href={`/documents/${doc.id}`}
                          >
                            <div className="flex items-center gap-2">
                              <Eye size={16} />
                              Open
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="flex flex-col gap-2.5 md:hidden">
        {documents.map((doc) => {
          const v = doc.activeVersion;
          const status = v?.processingStatus ?? "pending";
          const statusMeta = statusStyleMap[status];

          return (
            <article
              key={doc.id}
              className="flex flex-col gap-2.5 rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={`/documents/${doc.id}`}
                  className="flex min-w-0 flex-1 items-center gap-2"
                >
                  <FileText
                    size={18}
                    className={`shrink-0 ${
                      status === "failed"
                        ? "text-[var(--app-danger)]"
                        : "text-[var(--app-primary)] dark:text-[var(--app-secondary)]"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate text-sm font-medium text-[var(--app-foreground)]">
                    {doc.title}
                  </span>
                </Link>

                <div className="flex shrink-0 items-center gap-1">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusMeta.className}`}
                  >
                    {statusMeta.label}
                  </span>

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
                          if (key === "open") {
                            window.location.href = `/documents/${doc.id}`;
                          }
                          if (key === "delete") {
                            setDeleteId(doc.id);
                            setModalOpen(true);
                          }
                        }}
                      >
                        <Dropdown.Item id="open" textValue="Open">
                          <div className="flex items-center gap-2">
                            <Eye size={16} />
                            Open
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
                  <span className="rounded-full border border-[var(--app-outline-variant)] px-2 py-0.5 text-xs font-medium">
                    {doc.category}
                  </span>
                ) : (
                  <span className="truncate">{v?.fileName ?? "—"}</span>
                )}
                <span className="tabular-nums">{formatDate(doc.createdAt)}</span>
              </div>
            </article>
          );
        })}
      </div>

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
