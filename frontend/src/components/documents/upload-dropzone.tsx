"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { ProgressBar, Chip, InputGroup } from "@heroui/react";
import { Upload, FileText, AlertCircle, CheckCircle, Tag } from "lucide-react";
import { uploadDocument, getCategories, MAX_FILE_SIZE, ALLOWED_EXTENSIONS } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import type { UploadProgress } from "@/types";
import { useToast } from "@/hooks/use-toast";

interface Props {
  onUploadComplete: () => void;
}

export function UploadDropzone({ onUploadComplete }: Props) {
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [category, setCategory] = useState("");
  const { success, error } = useToast();

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });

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
      }
      if (failed > 0) {
        error(`${failed} file${failed > 1 ? "s" : ""} failed`);
      }

      onUploadComplete();
      setIsUploading(false);
      setCategory("");
      setTimeout(() => setUploads([]), 3000);
    },
    [onUploadComplete, success, error, category]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "text/markdown": [".md"],
    },
    maxSize: MAX_FILE_SIZE,
    disabled: isUploading,
  });

  return (
    <div className="flex flex-col gap-3">
      <div
        {...getRootProps()}
        className={`flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed p-8 transition-colors ${
          isDragActive
            ? "border-[var(--app-primary)] bg-[var(--app-primary)]/5"
            : "border-[var(--app-border)] hover:border-[var(--app-muted)]"
        } ${isUploading ? "pointer-events-none opacity-60" : ""}`}
        role="button"
        aria-label="Drop files here or click to upload"
      >
        <input {...getInputProps()} />
        <Upload
          size={32}
          className={
            isDragActive
              ? "text-[var(--app-primary)]"
              : "text-[var(--app-secondary)]"
          }
        />
        <div className="text-center">
          <p className="font-[family-name:var(--font-heading)] font-medium">
            {isDragActive
              ? "Drop files here"
              : "Drag & drop files, or click to browse"}
          </p>
          <p className="mt-1 text-sm text-[var(--app-secondary)]">
            {ALLOWED_EXTENSIONS.join(", ")} up to 50MB each
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Tag size={16} className="shrink-0 text-[var(--app-secondary)]" />
        <InputGroup className="max-w-xs">
          <InputGroup.Prefix>
            <span className="text-xs text-[var(--app-secondary)]">Category</span>
          </InputGroup.Prefix>
          <InputGroup.Input
            value={category}
            onChange={(e) => setCategory((e.target as HTMLInputElement).value)}
            placeholder="e.g. Finance, Legal..."
            aria-label="Category"
            disabled={isUploading}
            list="category-suggestions"
          />
        </InputGroup>
        {categories.length > 0 && (
          <datalist id="category-suggestions">
            {categories.map((cat) => (
              <option key={cat} value={cat} />
            ))}
          </datalist>
        )}
      </div>

      {uploads.length > 0 && (
        <div className="flex flex-col gap-2">
          {uploads.map((u) => (
            <div
              key={u.fileName}
              className="flex items-center gap-3 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] p-3"
            >
              <FileText size={18} className="shrink-0 text-[var(--app-secondary)]" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{u.fileName}</p>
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
                  <CheckCircle size={18} className="text-[var(--app-success)]" />
                )}
                {u.status === "error" && (
                  <AlertCircle size={18} className="text-[var(--app-danger)]" />
                )}
                {(u.status === "uploading" || u.status === "processing") && (
                  <Chip size="sm" variant="soft">
                    {u.progress}%
                  </Chip>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
