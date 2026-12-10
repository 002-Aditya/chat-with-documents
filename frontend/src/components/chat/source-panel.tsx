"use client";

import { Button, Card, Drawer } from "@heroui/react";
import { X, FileText, AlertCircle } from "lucide-react";
import type { Citation } from "@/types";

interface Props {
  citation: Citation | null;
  isOpen: boolean;
  onClose: () => void;
  isMobile: boolean;
}

function SourceContent({ citation }: { citation: Citation }) {
  if (citation.isDeleted) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <AlertCircle size={32} className="text-[var(--app-danger)]" />
        <p className="font-medium">Source deleted</p>
        <p className="text-sm text-[var(--app-secondary)]">
          This document has been removed.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <FileText size={18} className="text-[var(--app-secondary)]" />
        <div>
          <p className="font-medium">{citation.documentName}</p>
          <p className="text-sm text-[var(--app-secondary)]">
            Page {citation.page}
          </p>
        </div>
      </div>
      <div className="rounded-lg border-l-4 border-[var(--app-primary)] bg-[var(--app-surface)] p-4">
        <p className="text-sm italic leading-relaxed">&ldquo;{citation.quote}&rdquo;</p>
      </div>
    </div>
  );
}

export function SourcePanel({ citation, isOpen, onClose, isMobile }: Props) {
  if (!citation) return null;

  if (isMobile) {
    return (
      <Drawer>
        <Drawer.Backdrop />
        <Drawer.Content placement="bottom">
          <Drawer.Dialog>
            <Drawer.Header>
              <Drawer.Heading className="font-[family-name:var(--font-heading)] font-semibold">
                Source
              </Drawer.Heading>
            </Drawer.Header>
            <Drawer.Body>
              <SourceContent citation={citation} />
            </Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer>
    );
  }

  if (!isOpen) return null;

  return (
    <Card
      className="sticky top-20 w-80 shrink-0"
      aria-label="Source detail panel"
    >
      <Card.Header className="flex justify-between">
        <Card.Title className="font-[family-name:var(--font-heading)] font-semibold">
          Source
        </Card.Title>
        <Button isIconOnly size="sm" variant="ghost" onPress={onClose} aria-label="Close source panel">
          <X size={16} />
        </Button>
      </Card.Header>
      <Card.Content>
        <SourceContent citation={citation} />
      </Card.Content>
    </Card>
  );
}
