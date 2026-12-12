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
  }
> = {
  pdf: {
    badge: "PDF",
    label: "PDF document",
    containerClass:
      "border-[var(--app-file-pdf-border)] bg-[var(--app-file-pdf-bg)] text-[var(--app-file-pdf-fg)]",
  },
  docx: {
    badge: "DOC",
    label: "Word document",
    containerClass:
      "border-[var(--app-file-docx-border)] bg-[var(--app-file-docx-bg)] text-[var(--app-file-docx-fg)]",
  },
  md: {
    badge: "MD",
    label: "Markdown document",
    containerClass:
      "border-[var(--app-file-md-border)] bg-[var(--app-file-md-bg)] text-[var(--app-file-md-fg)]",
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
            : "text-[var(--app-primary)]"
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
      {meta.badge}
    </span>
  );
}
