"use client";

import { Chip, Tooltip } from "@heroui/react";
import type { MessageCitation } from "@/types";

interface Props {
  index: number;
  citation: MessageCitation;
  onClick: (citation: MessageCitation) => void;
}

export function CitationChip({ index, citation, onClick }: Props) {
  return (
    <Tooltip delay={0}>
      <Tooltip.Trigger>
        <Chip
          size="sm"
          variant="soft"
          color="accent"
          className="cursor-pointer transition-opacity hover:opacity-80"
          onClick={() => onClick(citation)}
          role="button"
          aria-label={`Citation ${index}: page ${citation.pageNumber}`}
        >
          [{index}]
        </Chip>
      </Tooltip.Trigger>
      <Tooltip.Content>
        Page {citation.pageNumber}
      </Tooltip.Content>
    </Tooltip>
  );
}
