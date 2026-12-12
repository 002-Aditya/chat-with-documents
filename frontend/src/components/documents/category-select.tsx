"use client";

import { Select, ListBox, ListBoxItem } from "@heroui/react";

const ALL_CATEGORIES_KEY = "__all__";

interface Props {
  value: string;
  onChange: (category: string) => void;
  categories: string[];
  ariaLabel: string;
  isDisabled?: boolean;
  className?: string;
  triggerClassName?: string;
}

export function CategorySelect({
  value,
  onChange,
  categories,
  ariaLabel,
  isDisabled,
  className = "w-full sm:w-52",
  triggerClassName = "h-9 min-h-9",
}: Props) {
  return (
    <Select
      selectedKey={value || ALL_CATEGORIES_KEY}
      onSelectionChange={(key) => {
        if (key == null) return;
        const next = String(key);
        onChange(next === ALL_CATEGORIES_KEY ? "" : next);
      }}
      isDisabled={isDisabled}
      aria-label={ariaLabel}
      className={className}
    >
      <Select.Trigger
        className={`${triggerClassName} w-full items-center justify-between rounded-[10px] border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-3.5 pe-9 text-sm text-[var(--app-foreground)] shadow-none transition-colors hover:border-[var(--app-primary)]`}
      >
        <Select.Value className="truncate text-sm font-normal text-[var(--app-foreground)]" />
        <Select.Indicator className="end-3 text-[var(--app-secondary)]" />
      </Select.Trigger>
      <Select.Popover className="rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-1 shadow-lg">
        <ListBox>
          <ListBoxItem id={ALL_CATEGORIES_KEY} textValue="All categories">
            All categories
          </ListBoxItem>
          {categories.map((cat) => (
            <ListBoxItem key={cat} id={cat} textValue={cat}>
              {cat}
            </ListBoxItem>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
