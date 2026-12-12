"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Tag } from "lucide-react";
import { getCategories, getDocuments } from "@/lib/api";
import { CategorySelect } from "@/components/documents/category-select";
import { CategoryInfoTooltip } from "@/components/documents/category-info-tooltip";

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
        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-[var(--app-secondary)]">
          <Tag size={14} aria-hidden="true" />
          <span className="hidden sm:inline">Category</span>
          <CategoryInfoTooltip />
        </span>

        <CategorySelect
          value={value}
          onChange={onChange}
          categories={categories}
          ariaLabel="Select document category"
          isDisabled={disabled}
          className="w-full sm:w-56"
        />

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
