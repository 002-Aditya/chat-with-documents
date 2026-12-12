"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { Skeleton } from "@heroui/react";
import {
  ArrowLeft,
  MessageSquare,
  FileText,
  CheckCircle,
  RefreshCw,
  AlertCircle,
  Tag,
  Plus,
} from "lucide-react";
import { getDocuments, updateDocumentCategory } from "@/lib/api";
import type { Document } from "@/types";
import { ErrorState } from "@/components/states/error-state";
import { useToast } from "@/hooks/use-toast";

export default function DocumentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { success, error: showError } = useToast();
  const [doc, setDoc] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingCategory, setEditingCategory] = useState(false);
  const [categoryInput, setCategoryInput] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);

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
        setCategoryInput(found.category ?? "");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load document"
        );
      } finally {
        setLoading(false);
      }
    }
    fetchDoc();
  }, [params.id]);

  async function handleSaveCategory(e: FormEvent) {
    e.preventDefault();
    if (!doc || savingCategory) return;
    setSavingCategory(true);
    const trimmed = categoryInput.trim();
    try {
      const updated = await updateDocumentCategory(doc.id, trimmed || null);
      setDoc({ ...doc, category: updated.category });
      setEditingCategory(false);
      success(updated.category ? "Category updated" : "Category removed");
    } catch {
      showError("Failed to update category");
    } finally {
      setSavingCategory(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-8">
        <Skeleton className="mb-4 h-8 w-40 rounded-full" />
        <Skeleton className="h-44 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-8">
        <ErrorState
          message={error || "Document not found"}
          onRetry={() => router.refresh()}
        />
      </div>
    );
  }

  const v = doc.activeVersion;
  const status = v?.processingStatus ?? "pending";

  const statusBadge =
    status === "ready"
      ? {
          cls: "bg-[var(--app-success-container)] text-[var(--app-on-success-container)]",
          Icon: CheckCircle,
        }
      : status === "failed"
      ? {
          cls: "bg-[var(--app-danger-container)] text-[var(--app-on-danger-container)]",
          Icon: AlertCircle,
        }
      : {
          cls: "bg-[var(--app-warning-container)] text-[var(--app-on-warning-container)]",
          Icon: RefreshCw,
        };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
      <button
        type="button"
        onClick={() => router.push("/documents")}
        className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-3.5 py-1.5 text-xs font-medium text-[var(--app-foreground)] transition-colors hover:bg-[var(--app-surface-container)]"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        Back to documents
      </button>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="font-[family-name:var(--font-heading)] text-[24px] font-semibold leading-[32px] tracking-[-0.25px] text-[var(--app-foreground)]">
            {doc.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadge.cls}`}
            >
              <statusBadge.Icon size={13} aria-hidden="true" />
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </span>

            {!editingCategory ? (
              <button
                type="button"
                onClick={() => {
                  setCategoryInput(doc.category ?? "");
                  setEditingCategory(true);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--app-secondary)] transition-colors hover:border-[var(--app-primary)] hover:text-[var(--app-foreground)] dark:text-[var(--app-foreground)]"
              >
                {doc.category ? (
                  <>
                    <Tag size={12} aria-hidden="true" />
                    {doc.category}
                  </>
                ) : (
                  <>
                    <Plus size={12} aria-hidden="true" />
                    Add category
                  </>
                )}
              </button>
            ) : (
              <form
                onSubmit={handleSaveCategory}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={categoryInput}
                  onChange={(e) => setCategoryInput(e.target.value)}
                  placeholder="Category name"
                  aria-label="Document category"
                  maxLength={100}
                  autoFocus
                  className="w-40 rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-3 py-0.5 text-xs text-[var(--app-foreground)] focus:border-[var(--app-primary)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={savingCategory}
                  className="cursor-pointer rounded-full bg-[var(--app-primary)] px-2.5 py-0.5 text-xs font-medium text-[var(--app-primary-foreground)] disabled:opacity-60"
                >
                  {savingCategory ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  disabled={savingCategory}
                  onClick={() => setEditingCategory(false)}
                  className="cursor-pointer rounded-full border border-[var(--app-outline-variant)] px-2.5 py-0.5 text-xs text-[var(--app-secondary)]"
                >
                  Cancel
                </button>
              </form>
            )}

            {v && (
              <span className="text-[13px] text-[var(--app-secondary)]">
                {v.pageCount ? `${v.pageCount} pages · ` : ""}
                {v.fileName}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => router.push("/chat")}
          disabled={status !== "ready"}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--app-primary)] px-5 py-2.5 text-sm font-medium text-[var(--app-primary-foreground)] transition-opacity duration-120 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <MessageSquare size={16} aria-hidden="true" />
          Chat with documents
        </button>
      </div>

      {v && (
        <section className="rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-6">
          <h2 className="mb-4 font-[family-name:var(--font-heading)] text-[15px] font-medium text-[var(--app-foreground)]">
            Document Info
          </h2>
          <div className="flex items-center gap-3 rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-background)] p-4">
            <FileText
              size={18}
              className="shrink-0 text-[var(--app-primary)] dark:text-[var(--app-secondary)]"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[var(--app-foreground)]">
                {v.fileName}
              </p>
              <p className="text-xs text-[var(--app-secondary)]">
                v{v.versionNumber} &middot; {v.mimeType} &middot;{" "}
                {(v.fileSizeBytes / 1024).toFixed(0)} KB
              </p>
            </div>
            <span className="text-xs text-[var(--app-secondary)] tabular-nums">
              {new Date(v.createdAt).toLocaleDateString()}
            </span>
          </div>
        </section>
      )}
    </div>
  );
}
