"use client";

import { FileText } from "lucide-react";

export type DocumentFileType = "pdf" | "docx" | "md" | "other";

export function resolveDocumentFileType(
  fileName?: string,
  mimeType?: string,
  title?: string
): DocumentFileType {
  const mime = (mimeType ?? "").toLowerCase();
  const name = (fileName || title || "").toLowerCase();

  if (mime === "application/pdf" || name.endsWith(".pdf")) {
    return "pdf";
  }
  if (
    mime ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mime === "application/msword" ||
    name.endsWith(".docx") ||
    name.endsWith(".doc")
  ) {
    return "docx";
  }
  if (
    mime === "text/markdown" ||
    mime === "text/x-markdown" ||
    name.endsWith(".md") ||
    name.endsWith(".markdown")
  ) {
    return "md";
  }
  return "other";
}

const FILE_TYPE_META: Record<
  Exclude<DocumentFileType, "other">,
  {
    badge: string;
    label: string;
    containerClass: string;
    badgeClass: string;
  }
> = {
  pdf: {
    badge: "PDF",
    label: "PDF document",
    containerClass:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
    badgeClass: "text-red-700 dark:text-red-300",
  },
  docx: {
    badge: "DOC",
    label: "Word document",
    containerClass:
      "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300",
    badgeClass: "text-blue-700 dark:text-blue-300",
  },
  md: {
    badge: "MD",
    label: "Markdown document",
    containerClass:
      "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/50 dark:text-violet-300",
    badgeClass: "text-violet-700 dark:text-violet-300",
  },
};

interface Props {
  fileName?: string;
  mimeType?: string;
  title?: string;
  isFailed?: boolean;
}

export function DocumentFileIcon({
  fileName,
  mimeType,
  title,
  isFailed = false,
}: Props) {
  const fileType = resolveDocumentFileType(fileName, mimeType, title);

  if (fileType === "other") {
    return (
      <span
        data-file-type="other"
        title="Document"
        aria-hidden="true"
        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--app-outline-variant)] bg-[var(--app-surface-container)] ${
          isFailed
            ? "text-[var(--app-danger)]"
            : "text-[var(--app-primary)] dark:text-[var(--app-secondary)]"
        }`}
      >
        <FileText size={14} />
      </span>
    );
  }

  const meta = FILE_TYPE_META[fileType];

  return (
    <span
      data-file-type={fileType}
      title={meta.label}
      aria-hidden="true"
      className={`inline-flex h-6 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-[9px] font-bold tracking-tight ${
        isFailed
          ? "border-[var(--app-danger)]/50 bg-[var(--app-danger-container)] text-[var(--app-danger)]"
          : meta.containerClass
      }`}
    >
      <span className={isFailed ? "" : meta.badgeClass}>{meta.badge}</span>
    </span>
  );
}
