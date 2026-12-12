"use client";

import type { ReactNode } from "react";

interface Props {
  icon: ReactNode;
  title: string;
  description: string;
  badges?: string[];
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  badges,
  actionLabel,
  onAction,
}: Props) {
  return (
    <section className="flex flex-col items-center justify-center gap-5 rounded-2xl border border-dashed border-[var(--app-outline)] bg-[var(--app-surface-low)] px-6 py-12 text-center dark:border-[var(--app-outline-variant)]">
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--app-surface-container)] text-[var(--app-primary)] dark:text-[var(--app-foreground)] sm:h-16 sm:w-16">
        {icon}
      </div>

      <div className="flex max-w-md flex-col gap-1.5">
        <h3 className="font-[family-name:var(--font-heading)] text-[18px] font-semibold leading-[26px] text-[var(--app-foreground)] text-balance">
          {title}
        </h3>
        <p className="text-sm leading-[22px] text-[var(--app-secondary)] text-pretty">
          {description}
        </p>
      </div>

      {badges && badges.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {badges.map((badge) => (
            <span
              key={badge}
              className="inline-flex items-center rounded-full bg-[var(--app-surface-container)] px-3 py-1 text-xs font-medium text-[var(--app-on-primary-container)] dark:text-[var(--app-foreground)]"
            >
              {badge}
            </span>
          ))}
        </div>
      )}

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--app-primary)] px-6 py-2.5 text-sm font-medium text-[var(--app-primary-foreground)] transition-opacity duration-120 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-outline)]"
        >
          {actionLabel}
        </button>
      )}
    </section>
  );
}
