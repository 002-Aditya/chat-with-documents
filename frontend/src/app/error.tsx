"use client";

import { Button } from "@heroui/react";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <AlertCircle size={48} className="text-[var(--app-danger)]" />
      <h1 className="font-[family-name:var(--font-heading)] text-xl font-bold">
        Something went wrong
      </h1>
      <p className="max-w-md text-sm text-[var(--app-secondary)]">
        {error.message || "An unexpected error occurred. Please try again."}
      </p>
      <Button variant="primary" onPress={reset}>
        <RefreshCw size={16} />
        Try again
      </Button>
    </div>
  );
}
