"use client";

import { type FormEvent } from "react";
import { Tooltip } from "@heroui/react";
import { Send, Square } from "lucide-react";

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
  onStop?: () => void;
  isLoading: boolean;
  disabled?: boolean;
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  onStop,
  isLoading,
  disabled,
}: Props) {
  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!value.trim() || disabled) return;
    onSubmit(e);
  }

  return (
    <div className="w-full px-4 pb-4 pt-2 sm:px-8 sm:pb-6">
      <form
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-2xl items-center gap-2"
      >
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ask a question about your documents..."
          disabled={disabled}
          aria-label="Chat message"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              handleSubmit(e);
            }
          }}
          className="flex-1 rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-4 py-2.5 text-sm text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)] disabled:opacity-60 sm:py-3"
        />

        {isLoading ? (
          <Tooltip delay={0}>
            <Tooltip.Trigger>
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop generating"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--app-danger)] text-[var(--app-danger-foreground)] transition-opacity duration-120 hover:opacity-90 sm:h-11 sm:w-11"
              >
                <Square size={16} aria-hidden="true" />
              </button>
            </Tooltip.Trigger>
            <Tooltip.Content>Stop generating</Tooltip.Content>
          </Tooltip>
        ) : (
          <Tooltip delay={0}>
            <Tooltip.Trigger>
              <button
                type="submit"
                disabled={!value.trim() || disabled}
                aria-label="Send message"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--app-primary)] text-[var(--app-primary-foreground)] transition-opacity duration-120 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 sm:h-11 sm:w-11"
              >
                <Send size={18} aria-hidden="true" />
              </button>
            </Tooltip.Trigger>
            <Tooltip.Content>Send message</Tooltip.Content>
          </Tooltip>
        )}
      </form>
    </div>
  );
}
