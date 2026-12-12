"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Copy, RotateCcw } from "lucide-react";
import type { ChatMessage } from "@/types";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { InstantTooltip } from "@/components/ui/instant-tooltip";

interface Props {
  message: ChatMessage;
  onRetry?: () => void;
  retryDisabled?: boolean;
}

const ERROR_MESSAGE_SNIPPETS = [
  "i encountered an error while generating a response",
  "i couldn't generate a response",
];

const REFUSAL_MESSAGE_SNIPPETS = [
  "i don't have enough information",
  "i cannot find",
  "not enough context",
  "no relevant information",
  "no relevant document content found",
  "i couldn't find",
  "the provided documents don't contain",
  "the documents don't mention",
];

function isErrorResponse(content: string): boolean {
  const lower = content.toLowerCase();
  return ERROR_MESSAGE_SNIPPETS.some((snippet) => lower.includes(snippet));
}

export function isRefusalResponse(content: string): boolean {
  const lower = content.toLowerCase();
  return REFUSAL_MESSAGE_SNIPPETS.some((snippet) => lower.includes(snippet));
}

function getInitials(name?: string): string {
  if (!name) return "Y";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Y";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

function formatCopyText(content: string): string {
  return content.replace(/ ?\[\d+\]/g, "").trim();
}

async function writeToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  // Fallback for non-HTTPS or legacy browser contexts without navigator.clipboard
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(textarea);
  if (!ok) {
    throw new Error("Copy command failed");
  }
}

function CopyButton({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const { success: toastSuccess, error: toastError } = useToast();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    if (!text) return;
    try {
      await writeToClipboard(text);
      setCopied(true);
      toastSuccess("Successfully copied to clipboard");
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      toastError("Failed to copy message");
    }
  }

  return (
    <InstantTooltip
      content={copied ? "Copied!" : "Copy answer"}
      align="end"
      wrapperClassName={className}
    >
      <button
        type="button"
        onClick={() => void handleCopy()}
        aria-label={copied ? "Copied" : "Copy answer"}
        className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors duration-120 ${
          copied
            ? "text-[var(--app-primary)]"
            : "text-[var(--app-secondary)] hover:bg-[var(--app-surface-container)] hover:text-[var(--app-foreground)]"
        }`}
      >
        {copied ? (
          <Check size={14} aria-hidden="true" />
        ) : (
          <Copy size={14} aria-hidden="true" />
        )}
      </button>
    </InstantTooltip>
  );
}

function renderContent(content: string, isUser: boolean) {
  return (
    <div
      className={
        isUser
          ? "text-sm leading-[22px] text-pretty"
          : "text-[15px] leading-[24px] text-pretty"
      }
    >
      {content.split(/(\[\d+\])/g).map((part, i) => {
        // Strip citation markers like [1], [2] from the text
        if (/^\[\d+\]$/.test(part)) return null;
        return (
          <span
            key={i}
            dangerouslySetInnerHTML={{
              __html: part
                .replace(/\*\*(.*?)\*\*/g, '<strong class="font-medium">$1</strong>')
                .replace(/\n/g, "<br />"),
            }}
          />
        );
      })}
    </div>
  );
}

export function MessageItem({ message, onRetry, retryDisabled = false }: Props) {
  const { user } = useAuth();
  const isUser = message.role === "user";
  const copyText = formatCopyText(message.content);
  const isError = !isUser && isErrorResponse(message.content);
  const isRefusal = !isUser && !isError && message.isRefusal;

  if (isUser) {
    return (
      <div className="flex items-start justify-end gap-2">
        <div className="max-w-[85%] rounded-2xl bg-[var(--app-primary)] px-4 py-3 text-[var(--app-primary-foreground)] sm:max-w-md">
          {renderContent(message.content, true)}
        </div>
        <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--app-surface-container)] text-xs font-medium text-[var(--app-on-primary-container)] dark:text-[var(--app-foreground)] sm:flex">
          {getInitials(user?.name)}
        </div>
      </div>
    );
  }

  const articleStyle = isError
    ? "border-[var(--app-danger)]/40 bg-[var(--app-danger)]/10 text-[var(--app-danger)]"
    : isRefusal
      ? "border-[var(--app-warning)]/40 bg-[var(--app-warning-container)] text-[var(--app-on-warning-container)]"
      : "border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] text-[var(--app-foreground)]";

  return (
    <div className="flex items-start gap-2">
      <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] text-xs font-medium text-[var(--app-primary)] dark:text-[var(--app-foreground)] sm:flex">
        AI
      </div>

      <article className={`relative flex-1 rounded-2xl border p-4 sm:p-6 ${articleStyle}`}>
        {copyText && !isError && (
          <CopyButton
            text={copyText}
            className="absolute right-3 top-3 sm:right-4 sm:top-4"
          />
        )}

        <div className={copyText && !isError ? "pr-8" : ""}>
          {isError && (
            <div className="mb-2 flex items-center gap-2 font-medium">
              <AlertCircle size={16} aria-hidden="true" />
              <span className="text-sm">Error generating response</span>
            </div>
          )}

          {isRefusal && (
            <div className="mb-2 flex items-center gap-2 font-medium">
              <AlertCircle size={16} aria-hidden="true" />
              <span className="text-sm">Not found in your documents</span>
            </div>
          )}

          {renderContent(message.content, false)}

          {(isError || isRefusal) && onRetry && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                disabled={retryDisabled}
                onClick={onRetry}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  isError
                    ? "border-[var(--app-danger)]/40 text-[var(--app-danger)] hover:bg-[var(--app-danger)]/10"
                    : "border-[var(--app-warning)]/50 text-[var(--app-on-warning-container)] hover:bg-[var(--app-warning)]/15"
                }`}
              >
                <RotateCcw size={12} aria-hidden="true" />
                Retry
              </button>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
