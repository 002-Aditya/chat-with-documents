"use client";

import type { ReactNode } from "react";

interface Props {
  content: string;
  children: ReactNode;
  placement?: "top" | "bottom";
  align?: "center" | "start" | "end";
  wrapperClassName?: string;
}

const ALIGN_CLASS: Record<NonNullable<Props["align"]>, string> = {
  center: "left-1/2 -translate-x-1/2",
  start: "left-0",
  end: "right-0",
};

const PLACEMENT_CLASS: Record<NonNullable<Props["placement"]>, string> = {
  top: "bottom-full mb-1.5",
  bottom: "top-full mt-1.5",
};

/**
 * Zero-delay CSS tooltip triggered immediately on hover or keyboard focus-within.
 */
export function InstantTooltip({
  content,
  children,
  placement = "top",
  align = "center",
  wrapperClassName = "",
}: Props) {
  // Avoid adding `relative` when the caller positions the wrapper out-of-flow (e.g. `absolute`),
  // since Tailwind CSS v4 utility order can make `relative` override `absolute`.
  const hasExplicitPosition = /\b(absolute|fixed|sticky)\b/.test(
    wrapperClassName
  );

  return (
    <span
      className={`group/tip ${
        hasExplicitPosition ? "" : "relative"
      } inline-flex items-center ${wrapperClassName}`}
    >
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none invisible absolute z-50 w-max max-w-[240px] whitespace-nowrap rounded-lg bg-[var(--app-foreground)] px-2.5 py-1 text-[11px] font-medium leading-4 text-[var(--app-background)] opacity-0 shadow-md group-hover/tip:visible group-hover/tip:opacity-100 group-focus-within/tip:visible group-focus-within/tip:opacity-100 ${PLACEMENT_CLASS[placement]} ${ALIGN_CLASS[align]}`}
      >
        {content}
      </span>
    </span>
  );
}
