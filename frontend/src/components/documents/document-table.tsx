"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Table,
  Chip,
  Button,
  Dropdown,
  Modal,
  Skeleton,
} from "@heroui/react";
import {
  MoreVertical,
  Eye,
  Trash2,
  FileText,
  AlertTriangle,
} from "lucide-react";
import type { Document, ProcessingStatus } from "@/types";
import { deleteDocument } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

const statusColorMap: Record<
  ProcessingStatus,
  "success" | "warning" | "danger"
> = {
  ready: "success",
  processing: "warning",
  pending: "warning",
  failed: "danger",
};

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
          <Skeleton key={i} className="h-16 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <>
      {/* Desktop table */}
      <div className="hidden md:block">
        <Table aria-label="Documents">
          <Table.Content>
            <Table.Header>
              <Table.Column isRowHeader>Name</Table.Column>
              <Table.Column>Category</Table.Column>
              <Table.Column>File</Table.Column>
              <Table.Column>Pages</Table.Column>
              <Table.Column>Status</Table.Column>
              <Table.Column>Uploaded</Table.Column>
              <Table.Column>Actions</Table.Column>
            </Table.Header>
            <Table.Body>
              {documents.map((doc) => {
                const v = doc.activeVersion;
                const status = v?.processingStatus ?? "pending";
                return (
                  <Table.Row key={doc.id}>
                    <Table.Cell>
                      <div className="flex items-center gap-2">
                        <FileText size={16} className="shrink-0 text-[var(--app-secondary)]" />
                        <span className="font-medium">{doc.title}</span>
                      </div>
                    </Table.Cell>
                    <Table.Cell>
                      {doc.category ? (
                        <Chip size="sm" variant="soft">{doc.category}</Chip>
                      ) : (
                        <span className="text-sm text-[var(--app-secondary)]">—</span>
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      <span className="text-sm text-[var(--app-secondary)]">
                        {v?.fileName ?? "—"}
                      </span>
                    </Table.Cell>
                    <Table.Cell>{v?.pageCount ?? "—"}</Table.Cell>
                    <Table.Cell>
                      <Chip
                        size="sm"
                        color={statusColorMap[status]}
                        variant="soft"
                      >
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </Chip>
                    </Table.Cell>
                    <Table.Cell>
                      {new Date(doc.createdAt).toLocaleDateString()}
                    </Table.Cell>
                    <Table.Cell>
                      <Dropdown>
                        <Dropdown.Trigger aria-label="Document actions">
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-[var(--app-surface)]">
                            <MoreVertical size={16} />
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
                            <Dropdown.Item id="open" textValue="Open" href={`/documents/${doc.id}`}>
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
                    </Table.Cell>
                  </Table.Row>
                );
              })}
            </Table.Body>
          </Table.Content>
        </Table>
      </div>

      {/* Mobile cards */}
      <div className="flex flex-col gap-3 md:hidden">
        {documents.map((doc) => {
          const v = doc.activeVersion;
          const status = v?.processingStatus ?? "pending";
          return (
            <div
              key={doc.id}
              className="flex items-center gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4"
            >
              <Link
                href={`/documents/${doc.id}`}
                className="flex min-w-0 flex-1 items-center gap-3"
              >
                <FileText size={20} className="shrink-0 text-[var(--app-secondary)]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{doc.title}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <Chip
                      size="sm"
                      color={statusColorMap[status]}
                      variant="soft"
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </Chip>
                    {doc.category && (
                      <Chip size="sm" variant="soft">{doc.category}</Chip>
                    )}
                    {v?.fileName && (
                      <span className="truncate text-xs text-[var(--app-secondary)]">
                        {v.fileName}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
              <Dropdown>
                <Dropdown.Trigger aria-label="Document actions">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md hover:bg-[var(--app-border)]">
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
                  <AlertTriangle size={20} className="text-[var(--app-danger)]" />
                  <Modal.Heading>Delete document</Modal.Heading>
                </div>
              </Modal.Header>
              <Modal.Body>
                <p>
                  This action is <strong>permanent</strong> and cannot be undone. All
                  versions of this document and its chat citations will be lost.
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
