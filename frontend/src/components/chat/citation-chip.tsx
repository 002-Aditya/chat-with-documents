"use client";

import { Chip } from "@heroui/react";
import type { Citation } from "@/types";

interface Props {
  citation: Citation;
  onClick: (citation: Citation) => void;
}

export function CitationChip({ citation, onClick }: Props) {
  if (citation.isDeleted) {
    return (
      <Chip
        size="sm"
        variant="soft"
        color="danger"
        className="cursor-default"
        aria-label="Source deleted"
      >
        [{citation.id}] Source deleted
      </Chip>
    );
  }

  return (
    <Chip
      size="sm"
      variant="soft"
      color="accent"
      className="cursor-pointer transition-opacity hover:opacity-80"
      onClick={() => onClick(citation)}
      role="button"
      aria-label={`Citation ${citation.id}: ${citation.documentName}, page ${citation.page}`}
    >
      [{citation.id}]
    </Chip>
  );
}
