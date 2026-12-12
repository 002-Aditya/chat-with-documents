"use client";

import { useState, useMemo } from "react";
import { InputGroup, Chip } from "@heroui/react";
import { Search, FileText } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getDocuments } from "@/lib/api";
import { DocumentTable } from "@/components/documents/document-table";
import { UploadDropzone } from "@/components/documents/upload-dropzone";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";

export function DocumentsPageContent() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const {
    data: docs = [],
    isLoading: loading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["documents"],
    queryFn: getDocuments,
    // Poll every 3 seconds while any document is still processing
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return false;
      const hasProcessing = data.some(
        (d) =>
          d.activeVersion?.processingStatus === "pending" ||
          d.activeVersion?.processingStatus === "processing"
      );
      return hasProcessing ? 3000 : false;
    },
  });

  const categories = useMemo(() => {
    const cats = new Set<string>();
    for (const d of docs) {
      if (d.category) cats.add(d.category);
    }
    return Array.from(cats).sort();
  }, [docs]);

  const filteredDocs = docs.filter((d) => {
    if (selectedCategory && d.category !== selectedCategory) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        d.title.toLowerCase().includes(q) ||
        d.activeVersion?.fileName.toLowerCase().includes(q) ||
        d.category?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-[family-name:var(--font-heading)] text-2xl font-bold">
          Documents
        </h1>
      </div>

      <UploadDropzone onUploadComplete={() => refetch()} />

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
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

        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <Chip
              size="sm"
              variant={selectedCategory === null ? "primary" : "soft"}
              className="cursor-pointer"
              onClick={() => setSelectedCategory(null)}
            >
              All
            </Chip>
            {categories.map((cat) => (
              <Chip
                key={cat}
                size="sm"
                variant={selectedCategory === cat ? "primary" : "soft"}
                className="cursor-pointer"
                onClick={() =>
                  setSelectedCategory(selectedCategory === cat ? null : cat)
                }
              >
                {cat}
              </Chip>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6">
        {error ? (
          <ErrorState
            message={error instanceof Error ? error.message : "Failed to load documents"}
            onRetry={() => refetch()}
          />
        ) : !loading && filteredDocs.length === 0 ? (
          <EmptyState
            icon={<FileText size={48} />}
            title="No documents yet"
            description="Upload your first document to start chatting with it."
          />
        ) : (
          <DocumentTable
            documents={filteredDocs}
            isLoading={loading}
            onRefresh={() => refetch()}
          />
        )}
      </div>
    </div>
  );
}
