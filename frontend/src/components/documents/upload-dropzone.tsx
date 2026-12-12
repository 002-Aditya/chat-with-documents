"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { ProgressBar } from "@heroui/react";
import {
  CloudUpload,
  FileText,
  AlertCircle,
  CheckCircle,
  // Tag,
  // X,
} from "lucide-react";
import {
  uploadDocument,
  // getCategories,
  MAX_FILE_SIZE,
  ALLOWED_EXTENSIONS,
} from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import type { UploadProgress } from "@/types";
import { useToast } from "@/hooks/use-toast";
// import { CategoryInfoTooltip } from "@/components/documents/category-info-tooltip";

interface Props {
  onUploadComplete: () => void;
}

export function UploadDropzone({ onUploadComplete }: Props) {
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [category, setCategory] = useState("");
  const { success, error } = useToast();
  const queryClient = useQueryClient();

  // const { data: categories = [] } = useQuery({
  //   queryKey: ["categories"],
  //   queryFn: getCategories,
  // });

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;
      setIsUploading(true);

      const progresses: UploadProgress[] = acceptedFiles.map((f) => ({
        fileName: f.name,
        progress: 0,
        status: "uploading" as const,
      }));
      setUploads([...progresses]);

      let succeeded = 0;
      let failed = 0;

      // Upload files sequentially (backend accepts one at a time)
      for (let i = 0; i < acceptedFiles.length; i++) {
        try {
          await uploadDocument(
            acceptedFiles[i],
            (update) => {
              progresses[i] = update;
              setUploads([...progresses]);
            },
            category.trim() || undefined
          );
          succeeded++;
        } catch {
          failed++;
        }
      }

      if (succeeded > 0) {
        success(`${succeeded} file${succeeded > 1 ? "s" : ""} uploaded`);
        queryClient.invalidateQueries({ queryKey: ["categories"] });
      }
      if (failed > 0) {
        error(`${failed} file${failed > 1 ? "s" : ""} failed`);
      }

      onUploadComplete();
      setIsUploading(false);
      setCategory("");
      setTimeout(() => setUploads([]), 3000);
    },
    [onUploadComplete, queryClient, success, error, category]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected: (rejections) => {
      for (const rejection of rejections) {
        const tooLarge = rejection.errors.some(
          (e) => e.code === "file-too-large"
        );
        error(
          tooLarge
            ? `"${rejection.file.name}" exceeds the 10 MB limit`
            : `"${rejection.file.name}" is unsupported. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`
        );
      }
    },
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
        ".docx",
      ],
      "text/markdown": [".md"],
    },
    maxSize: MAX_FILE_SIZE,
    disabled: isUploading,
  });

  return (
    <div className="flex flex-col gap-3">
      {/* Category selection before upload
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-4 py-2.5">
        <div className="inline-flex items-center gap-1">
          <label
            htmlFor="upload-category"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--app-foreground)]"
          >
            <Tag
              size={14}
              className="text-[var(--app-primary)] dark:text-[var(--app-secondary)]"
              aria-hidden="true"
            />
            Category
            <span className="font-normal text-[var(--app-secondary)]">
              (optional)
            </span>
          </label>
          <CategoryInfoTooltip />
        </div>

        <div className="relative flex flex-1 items-center sm:max-w-xs">
          <input
            id="upload-category"
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Add category (e.g. Finance, Legal...)"
            aria-label="Category"
            disabled={isUploading}
            maxLength={100}
            list="category-suggestions"
            className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-background)] py-1.5 pl-3 pr-8 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)] disabled:opacity-60"
          />
          {category && !isUploading && (
            <button
              type="button"
              onClick={() => setCategory("")}
              aria-label="Clear category"
              className="absolute right-2 rounded-full p-0.5 text-[var(--app-secondary)] hover:text-[var(--app-foreground)]"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        {categories.length > 0 && (
          <>
            <datalist id="category-suggestions">
              {categories.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
            <div className="flex flex-wrap items-center gap-1.5">
              {categories.slice(0, 6).map((cat) => {
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    disabled={isUploading}
                    onClick={() => setCategory(isSelected ? "" : cat)}
                    className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors duration-120 ${
                      isSelected
                        ? "border-[var(--app-primary)] bg-[var(--app-primary)] text-[var(--app-primary-foreground)]"
                        : "border-[var(--app-outline-variant)] bg-[var(--app-surface-container)] text-[var(--app-secondary)] hover:text-[var(--app-foreground)] dark:text-[var(--app-foreground)]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
      */}

      <div
        {...getRootProps()}
        className={`flex w-full cursor-pointer flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed px-6 py-7 text-center transition-colors duration-120 sm:py-8 ${
          isDragActive
            ? "border-[var(--app-primary)] bg-[var(--app-surface-container)]/50"
            : "border-[var(--app-outline)] bg-[var(--app-surface-low)]/70 hover:border-[var(--app-primary)] dark:border-[var(--app-outline-variant)] dark:bg-[var(--app-surface-low)]"
        } ${isUploading ? "pointer-events-none opacity-60" : ""}`}
        role="button"
        aria-label="Drop files here or click to upload"
      >
        <input {...getInputProps()} />
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--app-surface-container)] text-[var(--app-primary)] dark:text-[var(--app-foreground)]">
          <CloudUpload size={22} aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="font-[family-name:var(--font-heading)] text-[15px] font-medium text-[var(--app-foreground)]">
            {isDragActive
              ? "Drop files here"
              : "Drag & drop files here, or click to browse"}
          </p>
          <p className="text-[13px] text-[var(--app-secondary)]">
            Accepted formats: {ALLOWED_EXTENSIONS.join(", ")} · Up to 10MB per
            file
          </p>
        </div>
      </div>

      {uploads.length > 0 && (
        <div className="flex flex-col gap-2">
          {uploads.map((u) => (
            <div
              key={u.fileName}
              className="flex items-center gap-3 rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-3"
            >
              <FileText
                size={18}
                className="shrink-0 text-[var(--app-primary)] dark:text-[var(--app-secondary)]"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[var(--app-foreground)]">
                  {u.fileName}
                </p>
                {u.status === "uploading" && (
                  <ProgressBar
                    value={u.progress}
                    size="sm"
                    color="accent"
                    className="mt-1"
                    aria-label={`Uploading ${u.fileName}`}
                  />
                )}
                {u.status === "processing" && (
                  <p className="mt-0.5 text-xs text-[var(--app-secondary)]">
                    Processing...
                  </p>
                )}
                {u.status === "error" && (
                  <p className="mt-0.5 text-xs text-[var(--app-danger)]">
                    {u.error}
                  </p>
                )}
              </div>
              <div className="shrink-0">
                {u.status === "done" && (
                  <CheckCircle
                    size={18}
                    className="text-[var(--app-success)]"
                  />
                )}
                {u.status === "error" && (
                  <AlertCircle size={18} className="text-[var(--app-danger)]" />
                )}
                {(u.status === "uploading" || u.status === "processing") && (
                  <span className="inline-flex items-center rounded-full bg-[var(--app-surface-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--app-foreground)] tabular-nums">
                    {u.progress}%
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
