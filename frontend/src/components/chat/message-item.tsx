"use client";

import { Card, Avatar } from "@heroui/react";
import { FileText, AlertCircle } from "lucide-react";
import { CitationChip } from "./citation-chip";
import type { MessageCitation, ChatMessage } from "@/types";

interface Props {
  message: ChatMessage;
  onCitationClick: (citation: MessageCitation) => void;
}

function renderContent(
  content: string,
  citations: MessageCitation[],
  onCitationClick: (c: MessageCitation) => void
) {
  if (citations.length === 0) {
    return <div className="whitespace-pre-wrap text-sm leading-relaxed">{content}</div>;
  }

  const parts = content.split(/(\[\d+\])/g);
  return (
    <div className="text-sm leading-relaxed">
      {parts.map((part, i) => {
        const match = part.match(/^\[(\d+)\]$/);
        if (match) {
          const num = parseInt(match[1], 10);
          const citation = citations[num - 1];
          if (citation) {
            return (
              <CitationChip
                key={i}
                index={num}
                citation={citation}
                onClick={onCitationClick}
              />
            );
          }
        }
        return (
          <span
            key={i}
            dangerouslySetInnerHTML={{
              __html: part
                .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                .replace(/\n/g, "<br />"),
            }}
          />
        );
      })}
    </div>
  );
}

export function MessageItem({ message, onCitationClick }: Props) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      <Avatar size="sm" className="mt-1 shrink-0">
        <Avatar.Fallback>{isUser ? "Y" : "AI"}</Avatar.Fallback>
      </Avatar>
      <div className={`max-w-[80%] ${isUser ? "items-end" : ""}`}>
        <Card
          className={
            isUser
              ? "bg-[var(--app-primary)] text-[var(--app-primary-foreground)]"
              : message.isRefusal
              ? "border border-[var(--app-warning)] bg-[var(--app-warning)]/10"
              : ""
          }
        >
          <Card.Content className="p-3">
            {message.isRefusal && (
              <div className="mb-2 flex items-center gap-2 text-[var(--app-warning)]">
                <AlertCircle size={16} />
                <span className="text-sm font-medium">
                  Not found in your documents
                </span>
              </div>
            )}

            {renderContent(message.content, message.citations, onCitationClick)}
          </Card.Content>
        </Card>

        {message.citations.length > 0 && !isUser && (
          <div className="mt-2 flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--app-secondary)]">
              Sources
            </span>
            {message.citations.map((c, idx) => (
              <button
                key={c.id}
                onClick={() => onCitationClick(c)}
                className="flex items-center gap-2 rounded-md px-2 py-1 text-left text-xs text-[var(--app-secondary)] transition-colors hover:bg-[var(--app-surface)]"
              >
                <FileText size={12} />
                <span>
                  [{idx + 1}] Page {c.pageNumber}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
