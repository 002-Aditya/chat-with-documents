"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Info } from "lucide-react";

const CATEGORY_INFO_MESSAGE = "If provided, faster responses will be there.";

export function CategoryInfoTooltip() {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  return (
    <span ref={containerRef} className="group/info relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
        aria-label="Category info"
        aria-expanded={open}
        aria-describedby={tooltipId}
        title={CATEGORY_INFO_MESSAGE}
        className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-[var(--app-secondary)] transition-colors hover:bg-[var(--app-surface-container)] hover:text-[var(--app-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-primary)]"
      >
        <Info size={14} aria-hidden="true" />
      </button>

      <span
        id={tooltipId}
        role="tooltip"
        className={`pointer-events-none absolute left-0 top-full z-30 mt-1.5 w-max max-w-[220px] rounded-lg border border-[var(--app-outline-variant)] bg-[var(--app-surface-high)] px-2.5 py-1.5 text-left text-xs font-normal text-[var(--app-foreground)] shadow-md sm:left-1/2 sm:-translate-x-1/2 sm:text-center ${
          open
            ? "block"
            : "hidden group-hover/info:block group-focus-within/info:block"
        }`}
      >
        {CATEGORY_INFO_MESSAGE}
      </span>
    </span>
  );
}
