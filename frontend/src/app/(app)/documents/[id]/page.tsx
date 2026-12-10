"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Button, Card, Chip, Skeleton } from "@heroui/react";
import {
  ArrowLeft,
  MessageSquare,
  FileText,
  CheckCircle,
  Clock,
} from "lucide-react";
import { getDocument } from "@/lib/api/documents";
import type { Document } from "@/types";
import { ErrorState } from "@/components/states/error-state";

const categoryLabels: Record<string, string> = {
  policy: "Policy",
  employee: "Employee",
  inventory: "Inventory",
  finance: "Finance",
  legal: "Legal",
  technical: "Technical",
  other: "Other",
};

export default function DocumentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const mockParam = searchParams.get("mock") ?? undefined;
  const [doc, setDoc] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetch() {
      setLoading(true);
      setError("");
      try {
        const result = await getDocument(params.id as string, mockParam);
        setDoc(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load document");
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, [params.id, mockParam]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6">
        <Skeleton className="mb-4 h-8 w-48 rounded-lg" />
        <Skeleton className="mb-6 h-40 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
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
            {doc.name}
          </h1>
          <div className="mt-2 flex items-center gap-2">
            <Chip size="sm" variant="soft">
              {categoryLabels[doc.category] || doc.category}
            </Chip>
            <Chip
              size="sm"
              color={
                doc.status === "ready"
                  ? "success"
                  : doc.status === "processing"
                  ? "warning"
                  : "danger"
              }
              variant="soft"
            >
              {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
            </Chip>
            <span className="text-sm text-[var(--app-secondary)]">
              v{doc.version} &middot; {doc.pages} pages
            </span>
          </div>
        </div>
        <Button
          variant="primary"
          onPress={() => router.push(`/chat?doc=${doc.id}`)}
          className="font-[family-name:var(--font-heading)] font-semibold"
          isDisabled={doc.status !== "ready"}
        >
          <MessageSquare size={16} />
          Chat with this document
        </Button>
      </div>

      {doc.summary && (
        <Card className="mb-6">
          <Card.Header>
            <Card.Title className="font-[family-name:var(--font-heading)] font-semibold">
              Summary
            </Card.Title>
          </Card.Header>
          <Card.Content>
            <p className="text-[var(--app-secondary)]">{doc.summary}</p>
          </Card.Content>
        </Card>
      )}

      {doc.suggestedQuestions && doc.suggestedQuestions.length > 0 && (
        <Card className="mb-6">
          <Card.Header>
            <Card.Title className="font-[family-name:var(--font-heading)] font-semibold">
              Suggested Questions
            </Card.Title>
          </Card.Header>
          <Card.Content>
            <div className="flex flex-col gap-2">
              {doc.suggestedQuestions.map((q, i) => (
                <Button
                  key={i}
                  variant="secondary"
                  className="justify-start text-left"
                  onPress={() =>
                    router.push(
                      `/chat?doc=${doc.id}&q=${encodeURIComponent(q)}`
                    )
                  }
                >
                  <MessageSquare size={14} />
                  {q}
                </Button>
              ))}
            </div>
          </Card.Content>
        </Card>
      )}

      <Card>
        <Card.Header>
          <Card.Title className="font-[family-name:var(--font-heading)] font-semibold">
            Version History
          </Card.Title>
        </Card.Header>
        <Card.Content>
          <div className="flex flex-col gap-3">
            {doc.versions
              .slice()
              .sort((a, b) => b.version - a.version)
              .map((ver) => (
                <div
                  key={ver.id}
                  className={`flex items-center gap-3 rounded-lg border p-3 ${
                    ver.isActive
                      ? "border-[var(--app-primary)] bg-[var(--app-primary)]/5"
                      : "border-[var(--app-border)]"
                  }`}
                >
                  <FileText size={18} className="shrink-0 text-[var(--app-secondary)]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">v{ver.version}</span>
                      {ver.isActive && (
                        <Chip size="sm" color="success" variant="soft">
                          <CheckCircle size={12} className="mr-1" />
                          Active
                        </Chip>
                      )}
                    </div>
                    <p className="truncate text-sm text-[var(--app-secondary)]">
                      {ver.fileName}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-[var(--app-secondary)]">
                    <Clock size={12} />
                    {new Date(ver.uploadedAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
          </div>
        </Card.Content>
      </Card>
    </div>
  );
}
