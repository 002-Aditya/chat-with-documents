"use client";

import { type FormEvent } from "react";
import { Button, InputGroup, Tooltip } from "@heroui/react";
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
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-2 border-t border-[var(--app-border)] bg-[var(--app-background)] p-3"
    >
      <InputGroup className="flex-1">
        <InputGroup.Input
          value={value}
          onChange={(e) => onChange((e.target as HTMLInputElement).value)}
          placeholder="Ask a question about your documents..."
          disabled={disabled}
          aria-label="Chat message"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              handleSubmit(e);
            }
          }}
        />
      </InputGroup>
      {isLoading ? (
        <Tooltip delay={0}>
          <Tooltip.Trigger>
            <Button
              isIconOnly
              variant="danger"
              onPress={onStop}
              aria-label="Stop generating"
            >
              <Square size={16} />
            </Button>
          </Tooltip.Trigger>
          <Tooltip.Content>Stop generating</Tooltip.Content>
        </Tooltip>
      ) : (
        <Tooltip delay={0}>
          <Tooltip.Trigger>
            <Button
              isIconOnly
              variant="primary"
              type="submit"
              isDisabled={!value.trim() || disabled}
              aria-label="Send message"
            >
              <Send size={16} />
            </Button>
          </Tooltip.Trigger>
          <Tooltip.Content>Send message</Tooltip.Content>
        </Tooltip>
      )}
    </form>
  );
}
