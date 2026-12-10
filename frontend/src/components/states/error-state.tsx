"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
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
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <AlertCircle size={40} className="text-[var(--app-danger)]" />
      <div>
        <h3 className="font-[family-name:var(--font-heading)] text-lg font-semibold">
          {message}
        </h3>
        <p className="mt-1 text-sm text-[var(--app-secondary)]">
          Please try again or contact support if the problem persists.
        </p>
      </div>
      <div className="flex gap-2">
        {onRetry && (
          <Button variant="primary" onPress={onRetry}>
            Try again
          </Button>
        )}
        {details && (
          <Button
            variant="ghost"
            size="sm"
            onPress={() => setShowDetails(!showDetails)}
          >
            {showDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {showDetails ? "Hide" : "Show"} details
          </Button>
        )}
      </div>
      {showDetails && details && (
        <pre className="max-w-md overflow-auto rounded-lg bg-[var(--app-surface)] p-3 text-left text-xs text-[var(--app-secondary)]">
          {details}
        </pre>
      )}
    </div>
  );
}
