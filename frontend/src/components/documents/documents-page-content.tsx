"use client";

import { useState, useEffect, useCallback } from "react";
import { InputGroup } from "@heroui/react";
import { Search, FileText } from "lucide-react";
import { getDocuments } from "@/lib/api";
import type { Document } from "@/types";
import { DocumentTable } from "@/components/documents/document-table";
import { UploadDropzone } from "@/components/documents/upload-dropzone";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";

export function DocumentsPageContent() {
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getDocuments();
      setDocs(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load documents");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  const filteredDocs = search
    ? docs.filter((d) =>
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
      </div>

      <div className="mt-6">
        {error ? (
          <ErrorState message={error} onRetry={fetchDocs} />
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
            onRefresh={fetchDocs}
          />
        )}
      </div>
    </div>
  );
}
