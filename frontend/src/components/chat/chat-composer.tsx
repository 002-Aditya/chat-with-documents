"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Paperclip, Send, Square } from "lucide-react";
import {
  ALLOWED_EXTENSIONS,
  uploadDocument,
  validateUploadFile,
} from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { InstantTooltip } from "@/components/ui/instant-tooltip";
import type { UploadProgress } from "@/types";

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
  onStop?: () => void;
  isLoading: boolean;
  disabled?: boolean;
  selectedCategory?: string;
  focusKey?: string;
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  onStop,
  isLoading,
  disabled,
  selectedCategory,
  focusKey,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();
  const [uploadStatus, setUploadStatus] = useState<UploadProgress | null>(null);
  const isUploading = uploadStatus !== null;

  useEffect(() => {
    if (!disabled) {
      inputRef.current?.focus();
    }
  }, [focusKey, disabled]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!value.trim() || disabled) return;
    onSubmit(e);
    inputRef.current?.focus();
  }

  async function handleFilesSelected(e: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (picked.length === 0 || isUploading) return;

    const validFiles: File[] = [];
    for (const file of picked) {
      const validationError = validateUploadFile(file);
      if (validationError) {
        toastError(validationError);
      } else {
        validFiles.push(file);
      }
    }

    if (validFiles.length === 0) return;

    let succeeded = 0;
    let failed = 0;

    for (const file of validFiles) {
      setUploadStatus({ fileName: file.name, progress: 0, status: "uploading" });
      try {
        await uploadDocument(
          file,
          (update) => setUploadStatus(update),
          selectedCategory?.trim() || undefined
        );
        succeeded++;
      } catch {
        failed++;
      }
    }

    setUploadStatus(null);

    if (succeeded > 0) {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["documents"] }),
        queryClient.invalidateQueries({ queryKey: ["categories"] }),
      ]);
      success(
        succeeded === 1
          ? `Uploaded "${validFiles[0].name}"`
          : `${succeeded} files uploaded`
      );
    }
    if (failed > 0) {
      toastError(`${failed} file${failed > 1 ? "s" : ""} failed to upload`);
    }
  }

  return (
    <div className="w-full px-4 pb-3 pt-2 sm:px-8 sm:pb-4">
      {uploadStatus && (
        <div
          role="status"
          aria-live="polite"
          className="mx-auto mb-2 flex w-full max-w-2xl items-center gap-2 rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-3.5 py-2 text-xs text-[var(--app-secondary)]"
        >
          <Loader2 size={14} className="shrink-0 animate-spin text-[var(--app-primary)]" aria-hidden="true" />
          <span className="truncate font-medium text-[var(--app-foreground)]">
            {uploadStatus.fileName}
          </span>
          <span className="ml-auto shrink-0 tabular-nums">
            {uploadStatus.status === "processing"
              ? "Processing…"
              : `${uploadStatus.progress}%`}
          </span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-2xl items-center gap-2"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ALLOWED_EXTENSIONS.join(",")}
          multiple
          onChange={(e) => void handleFilesSelected(e)}
          aria-label="Upload files"
          className="hidden"
        />

        <InstantTooltip
          content="Upload document (.pdf, .docx, .md · max 10 MB)"
          align="start"
        >
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || isUploading}
            aria-label="Upload document"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] text-[var(--app-secondary)] transition-colors duration-120 hover:border-[var(--app-primary)] hover:text-[var(--app-foreground)] disabled:cursor-not-allowed disabled:opacity-45 sm:h-11 sm:w-11"
          >
            <Paperclip size={18} aria-hidden="true" />
          </button>
        </InstantTooltip>

        <input
          ref={inputRef}
          type="text"
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ask a question about your documents..."
          disabled={disabled}
          aria-label="Chat message"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              handleSubmit(e);
            }
          }}
          className="flex-1 rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-4 py-2.5 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)] disabled:opacity-60 sm:py-3"
        />

        {isLoading ? (
          <InstantTooltip content="Stop generating" align="end">
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--app-danger)] text-[var(--app-danger-foreground)] transition-opacity duration-120 hover:opacity-90 sm:h-11 sm:w-11"
            >
              <Square size={16} aria-hidden="true" />
            </button>
          </InstantTooltip>
        ) : (
          <InstantTooltip content="Send message" align="end">
            <button
              type="submit"
              disabled={!value.trim() || disabled}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--app-primary)] text-[var(--app-primary-foreground)] transition-opacity duration-120 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 sm:h-11 sm:w-11"
            >
              <Send size={18} aria-hidden="true" />
            </button>
          </InstantTooltip>
        )}
      </form>
      <p className="mx-auto mt-2 max-w-2xl text-center text-[11px] leading-4 text-[var(--app-secondary)]">
        PaperTalk can make mistakes, so double-check important info.
      </p>
    </div>
  );
}
