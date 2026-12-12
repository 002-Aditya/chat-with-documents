"use client";

import { Button, Card, Drawer } from "@heroui/react";
import { X, FileText } from "lucide-react";
import type { MessageCitation } from "@/types";

interface Props {
  citation: MessageCitation | null;
  isOpen: boolean;
  onClose: () => void;
  isMobile: boolean;
}

function SourceContent({ citation }: { citation: MessageCitation }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <FileText size={18} className="text-[var(--app-secondary)]" />
        <div>
          <p className="text-sm text-[var(--app-secondary)]">
            Page {citation.pageNumber}
          </p>
        </div>
      </div>
      <div className="rounded-lg border-l-4 border-[var(--app-primary)] bg-[var(--app-surface)] p-4">
        <p className="text-sm italic leading-relaxed">&ldquo;{citation.quotedSnippet}&rdquo;</p>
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
