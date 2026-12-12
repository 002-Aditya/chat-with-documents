"use client";

import { useState } from "react";
import { InputGroup } from "@heroui/react";
import { Search, FileText } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getDocuments } from "@/lib/api";
import { DocumentTable } from "@/components/documents/document-table";
import { UploadDropzone } from "@/components/documents/upload-dropzone";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";

export function DocumentsPageContent() {
  const [search, setSearch] = useState("");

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

  const filteredDocs = search
    ? docs.filter(
        (d) =>
          d.title.toLowerCase().includes(search.toLowerCase()) ||
          d.activeVersion?.fileName.toLowerCase().includes(search.toLowerCase())
      )
    : docs;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-[family-name:var(--font-heading)] text-2xl font-bold">
          Documents
        </h1>
      </div>

      <UploadDropzone onUploadComplete={() => refetch()} />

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
