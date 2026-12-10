"use client";

import { Button } from "@heroui/react";
import type { ReactNode } from "react";

interface Props {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, description, actionLabel, onAction }: Props) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <div className="text-[var(--app-secondary)]">{icon}</div>
      <div>
        <h3 className="font-[family-name:var(--font-heading)] text-lg font-semibold">
          {title}
        </h3>
        <p className="mt-1 text-sm text-[var(--app-secondary)]">{description}</p>
      </div>
      {actionLabel && onAction && (
        <Button variant="primary" onPress={onAction} className="font-[family-name:var(--font-heading)] font-semibold">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
