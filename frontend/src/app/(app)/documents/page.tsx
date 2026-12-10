"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { InputGroup, Select, Label, ListBox, ListBoxItem } from "@heroui/react";
import { Search, FileText } from "lucide-react";
import { getDocuments } from "@/lib/api/documents";
import type { Document, DocumentCategory } from "@/types";
import { DocumentTable } from "@/components/documents/document-table";
import { UploadDropzone } from "@/components/documents/upload-dropzone";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";

const categories: { key: DocumentCategory | "all"; label: string }[] = [
  { key: "all", label: "All categories" },
  { key: "policy", label: "Policy" },
  { key: "employee", label: "Employee" },
  { key: "inventory", label: "Inventory" },
  { key: "finance", label: "Finance" },
  { key: "legal", label: "Legal" },
  { key: "technical", label: "Technical" },
  { key: "other", label: "Other" },
];

export default function DocumentsPage() {
  const searchParams = useSearchParams();
  const mockParam = searchParams.get("mock") ?? undefined;
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<DocumentCategory | "all">("all");

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getDocuments({
        search: search || undefined,
        category: category === "all" ? undefined : category,
        mock: mockParam,
      });
      setDocs(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load documents");
    } finally {
      setLoading(false);
    }
  }, [search, category, mockParam]);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-[family-name:var(--font-heading)] text-2xl font-bold">
          Documents
        </h1>
      </div>

      <UploadDropzone onUploadComplete={fetchDocs} />

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <InputGroup className="sm:max-w-xs">
          <InputGroup.Prefix>
            <Search size={16} className="text-[var(--app-secondary)]" />
          </InputGroup.Prefix>
          <InputGroup.Input
            value={search}
            onChange={(e) => setSearch((e.target as HTMLInputElement).value)}
            placeholder="Search documents..."
            aria-label="Search documents"
          />
        </InputGroup>

        <Select
          selectedKey={category}
          onSelectionChange={(key) =>
            setCategory(key as DocumentCategory | "all")
          }
          className="sm:max-w-[200px]"
          aria-label="Filter by category"
        >
          <Label className="sr-only">Category</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {categories.map((cat) => (
                <ListBoxItem key={cat.key} id={cat.key}>
                  {cat.label}
                </ListBoxItem>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>
      </div>

      <div className="mt-6">
        {error ? (
          <ErrorState message={error} onRetry={fetchDocs} />
        ) : !loading && docs.length === 0 ? (
          <EmptyState
            icon={<FileText size={48} />}
            title="No documents yet"
            description="Upload your first document to start chatting with it."
          />
        ) : (
          <DocumentTable
            documents={docs}
            isLoading={loading}
            onRefresh={fetchDocs}
          />
        )}
      </div>
    </div>
  );
}
