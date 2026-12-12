"use client";

import { useState } from "react";
import { AlertCircle, ChevronDown, ChevronUp } from "lucide-react";

interface Props {
  message?: string;
  details?: string;
  onRetry?: () => void;
}

export function ErrorState({
  message = "Something went wrong",
  details,
  onRetry,
}: Props) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <section className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-[var(--app-danger)]/30 bg-[var(--app-surface-low)] px-6 py-12 text-center">
      <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--app-danger-container)] text-[var(--app-on-danger-container)]">
        <AlertCircle size={24} aria-hidden="true" />
      </div>

      <div className="max-w-md">
        <h3 className="font-[family-name:var(--font-heading)] text-[18px] font-semibold text-[var(--app-foreground)]">
          {message}
        </h3>
        <p className="mt-1 text-sm text-[var(--app-secondary)]">
          Please try again or contact support if the problem persists.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex cursor-pointer items-center justify-center rounded-full bg-[var(--app-primary)] px-5 py-2 text-sm font-medium text-[var(--app-primary-foreground)] transition-opacity duration-120 hover:opacity-90"
          >
            Try again
          </button>
        )}
        {details && (
          <button
            type="button"
            onClick={() => setShowDetails(!showDetails)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--app-outline-variant)] px-4 py-2 text-xs font-medium text-[var(--app-foreground)] transition-colors hover:bg-[var(--app-surface-container)]"
          >
            {showDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {showDetails ? "Hide" : "Show"} details
          </button>
        )}
      </div>

      {showDetails && details && (
        <pre className="max-w-md overflow-auto rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-background)] p-3 text-left text-xs text-[var(--app-secondary)]">
          {details}
        </pre>
      )}
    </section>
  );
}
