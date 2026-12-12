"use client";

import { AlertCircle } from "lucide-react";
import type { ChatMessage } from "@/types";
import { useAuth } from "@/hooks/use-auth";

interface Props {
  message: ChatMessage;
}

function getInitials(name?: string): string {
  if (!name) return "Y";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Y";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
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

export function MessageItem({ message }: Props) {
  const { user } = useAuth();
  const isUser = message.role === "user";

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

  return (
    <div className="flex items-start gap-2">
      <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] text-xs font-medium text-[var(--app-primary)] dark:text-[var(--app-foreground)] sm:flex">
        AI
      </div>

      <article
        className={`flex-1 rounded-2xl border p-4 sm:p-6 ${
          message.isRefusal
            ? "border-[var(--app-warning)]/40 bg-[var(--app-warning-container)] text-[var(--app-on-warning-container)]"
            : "border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] text-[var(--app-foreground)]"
        }`}
      >
        {message.isRefusal && (
          <div className="mb-2 flex items-center gap-2 font-medium">
            <AlertCircle size={16} aria-hidden="true" />
            <span className="text-sm">Not found in your documents</span>
          </div>
        )}

        {renderContent(message.content, false)}
      </article>
    </div>
  );
}
