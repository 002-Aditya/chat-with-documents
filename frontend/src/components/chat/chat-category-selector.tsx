"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Tag } from "lucide-react";
import { getCategories, getDocuments } from "@/lib/api";

interface Props {
  value: string;
  onChange: (category: string) => void;
  disabled?: boolean;
}

export function ChatCategorySelector({ value, onChange, disabled }: Props) {
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });

  const { data: docs = [] } = useQuery({
    queryKey: ["documents"],
    queryFn: getDocuments,
  });

  const readyCount = useMemo(() => {
    return docs.filter((d) => {
      if (d.activeVersion?.processingStatus !== "ready") return false;
      if (value && d.category !== value) return false;
      return true;
    }).length;
  }, [docs, value]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--app-outline-variant)]/60 bg-[var(--app-background)] px-4 py-2.5 sm:px-8">
      <div className="flex w-full items-center gap-2 sm:w-auto">
        <label
          htmlFor="chat-category-select"
          className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[var(--app-secondary)]"
        >
          <Tag size={14} aria-hidden="true" />
          <span className="hidden sm:inline">Category</span>
        </label>

        <select
          id="chat-category-select"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          aria-label="Select document category"
          className="w-full rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-3 py-1.5 text-sm text-[var(--app-foreground)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)] disabled:opacity-60 sm:min-w-[220px] sm:w-auto"
        >
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        {value && !disabled && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="shrink-0 cursor-pointer rounded-full border border-[var(--app-outline-variant)] px-2.5 py-1 text-xs font-medium text-[var(--app-secondary)] transition-colors hover:bg-[var(--app-surface-container)] hover:text-[var(--app-foreground)]"
          >
            Reset
          </button>
        )}
      </div>

      {docs.length > 0 && (
        <span className="text-xs text-[var(--app-secondary)] tabular-nums">
          {readyCount} ready document{readyCount === 1 ? "" : "s"} in scope
        </span>
      )}
    </div>
  );
}
