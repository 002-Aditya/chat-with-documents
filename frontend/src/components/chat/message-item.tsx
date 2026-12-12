"use client";

import { Card, Avatar } from "@heroui/react";
import { AlertCircle } from "lucide-react";
import type { ChatMessage } from "@/types";

interface Props {
  message: ChatMessage;
}

function renderContent(content: string) {
  return (
    <div className="text-sm leading-relaxed">
      {content.split(/(\[\d+\])/g).map((part, i) => {
        // Strip citation markers like [1], [2] from the text
        if (/^\[\d+\]$/.test(part)) return null;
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

export function MessageItem({ message }: Props) {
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

            {renderContent(message.content)}
          </Card.Content>
        </Card>
      </div>
    </div>
  );
}
