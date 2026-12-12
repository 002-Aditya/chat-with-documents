"use client";

import { useState, useMemo } from "react";
import { Search, FileText } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getDocuments } from "@/lib/api";
import { DocumentTable } from "@/components/documents/document-table";
import { UploadDropzone } from "@/components/documents/upload-dropzone";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";

export function DocumentsPageContent() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const queryClient = useQueryClient();

  function refreshAll() {
    refetch();
    queryClient.invalidateQueries({ queryKey: ["categories"] });
  }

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

  const readyCount = useMemo(
    () =>
      docs.filter((d) => d.activeVersion?.processingStatus === "ready").length,
    [docs]
  );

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

  const hasFilters = Boolean(search || selectedCategory);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-[family-name:var(--font-heading)] text-[24px] font-semibold leading-[32px] tracking-[-0.25px] text-[var(--app-foreground)]">
            Documents
          </h1>
          <p className="text-sm text-[var(--app-secondary)]">
            Upload, index, and manage your workspace corpus for grounded
            retrieval.
          </p>
        </div>

        {!loading && docs.length > 0 && (
          <span className="text-xs font-medium text-[var(--app-secondary)] tabular-nums">
            <span className="sm:hidden">{docs.length} files</span>
            <span className="hidden sm:inline">
              {docs.length} document{docs.length === 1 ? "" : "s"} ·{" "}
              {readyCount} ready for chat
            </span>
          </span>
        )}
      </div>

      {/* Upload Dropzone */}
      <UploadDropzone onUploadComplete={() => refetch()} />

      {/* Search & Category Filter Toolbar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <div className="relative flex w-full items-center sm:w-72">
          <Search
            size={17}
            className="pointer-events-none absolute left-3 text-[var(--app-secondary)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents..."
            aria-label="Search documents"
            className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] py-2 pl-9 pr-3.5 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)]"
          />
        </div>

        {categories.length > 0 && (
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by category"
            className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-3.5 py-2 text-sm text-[var(--app-foreground)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)] sm:w-auto"
          >
            <option value="">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Corpus Table / Empty / Error */}
      <div>
        {error ? (
          <ErrorState
            message={
              error instanceof Error
                ? error.message
                : "Failed to load documents"
            }
            onRetry={() => refetch()}
          />
        ) : !loading && filteredDocs.length === 0 ? (
          <EmptyState
            icon={<FileText size={26} aria-hidden="true" />}
            title={
              hasFilters
                ? "No matching documents"
                : "Your document library is empty"
            }
            description={
              hasFilters
                ? "Try adjusting your search query or category filter."
                : "Drag and drop files above to build your searchable knowledge base."
            }
            badges={hasFilters ? undefined : [".pdf", ".docx", ".md"]}
            actionLabel={hasFilters ? "Clear filters" : undefined}
            onAction={
              hasFilters
                ? () => {
                    setSearch("");
                    setSelectedCategory("");
                  }
                : undefined
            }
          />
        ) : (
          <DocumentTable
            documents={filteredDocs}
            isLoading={loading}
            availableCategories={categories}
            onRefresh={refreshAll}
          />
        )}
      </div>
    </div>
  );
}
