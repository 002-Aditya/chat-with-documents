"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, Card, Chip, Skeleton } from "@heroui/react";
import {
  ArrowLeft,
  MessageSquare,
  FileText,
} from "lucide-react";
import { getDocuments } from "@/lib/api";
import type { Document } from "@/types";
import { ErrorState } from "@/components/states/error-state";

export default function DocumentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [doc, setDoc] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchDoc() {
      setLoading(true);
      setError("");
      try {
        // Backend doesn't have a single-document endpoint,
        // so we fetch all and filter
        const docs = await getDocuments();
        const found = docs.find((d) => d.id === params.id);
        if (!found) throw new Error("Document not found");
        setDoc(found);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load document");
      } finally {
        setLoading(false);
      }
    }
    fetchDoc();
  }, [params.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6">
        <Skeleton className="mb-4 h-8 w-48 rounded-lg" />
        <Skeleton className="mb-6 h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6">
        <ErrorState message={error || "Document not found"} onRetry={() => router.refresh()} />
      </div>
    );
  }

  const v = doc.activeVersion;
  const status = v?.processingStatus ?? "pending";

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <Button
        variant="ghost"
        size="sm"
        onPress={() => router.push("/documents")}
        className="mb-4"
      >
        <ArrowLeft size={16} />
        Back to documents
      </Button>

      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-[family-name:var(--font-heading)] text-2xl font-bold">
            {doc.title}
          </h1>
          <div className="mt-2 flex items-center gap-2">
            <Chip
              size="sm"
              color={
                status === "ready"
                  ? "success"
                  : status === "failed"
                  ? "danger"
                  : "warning"
              }
              variant="soft"
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </Chip>
            {v && (
              <span className="text-sm text-[var(--app-secondary)]">
                {v.pageCount ? `${v.pageCount} pages` : ""} &middot; {v.fileName}
              </span>
            )}
          </div>
        </div>
        <Button
          variant="primary"
          onPress={() => router.push("/chat")}
          className="font-[family-name:var(--font-heading)] font-semibold"
          isDisabled={status !== "ready"}
        >
          <MessageSquare size={16} />
          Chat with documents
        </Button>
      </div>

      {v && (
        <Card>
          <Card.Header>
            <Card.Title className="font-[family-name:var(--font-heading)] font-semibold">
              Document Info
            </Card.Title>
          </Card.Header>
          <Card.Content>
            <div className="flex items-center gap-3 rounded-lg border border-[var(--app-border)] p-3">
              <FileText size={18} className="shrink-0 text-[var(--app-secondary)]" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{v.fileName}</p>
                <p className="text-xs text-[var(--app-secondary)]">
                  v{v.versionNumber} &middot; {v.mimeType} &middot;{" "}
                  {(v.fileSizeBytes / 1024).toFixed(0)} KB
                </p>
              </div>
              <span className="text-xs text-[var(--app-secondary)]">
                {new Date(v.createdAt).toLocaleDateString()}
              </span>
            </div>
          </Card.Content>
        </Card>
      )}
    </div>
  );
}
