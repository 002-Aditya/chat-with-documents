"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Select, Label, ListBox, ListBoxItem, Skeleton } from "@heroui/react";
import { MessageSquare } from "lucide-react";
import { getDocuments } from "@/lib/api/documents";
import { getChatStreamUrl } from "@/lib/api/chat";
import type { Document as DocType, Citation } from "@/types";
import { MessageItem } from "@/components/chat/message-item";
import { ChatComposer } from "@/components/chat/chat-composer";
import { SourcePanel } from "@/components/chat/source-panel";
import { EmptyState } from "@/components/states/empty-state";

function getMessageText(msg: { parts: Array<{ type: string; text?: string }> }): string {
  return (
    msg.parts
      .filter((p): p is { type: "text"; text: string } => p.type === "text" && typeof p.text === "string")
      .map((p) => p.text)
      .join("") || ""
  );
}

export default function ChatPage() {
  const searchParams = useSearchParams();
  const initialDoc = searchParams.get("doc");
  const initialQuestion = searchParams.get("q");

  const [documents, setDocuments] = useState<DocType[]>([]);
  const [scope, setScope] = useState<string>(initialDoc ?? "all");
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [inputValue, setInputValue] = useState(initialQuestion ?? "");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { messages, sendMessage, status, stop } = useChat({
    transport: new DefaultChatTransport({
      api: getChatStreamUrl(),
      body: { scope },
    }),
  });

  useEffect(() => {
    getDocuments()
      .then((docs) => setDocuments(docs.filter((d) => d.status === "ready")))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!inputValue.trim()) return;
    sendMessage({ text: inputValue });
    setInputValue("");
  }

  return (
    <div className="flex h-full">
      <div className="flex flex-1 flex-col">
        <div className="border-b border-[var(--app-border)] p-3">
          <Select
            selectedKey={scope}
            onSelectionChange={(key) => setScope(key as string)}
            className="max-w-sm"
            aria-label="Select document scope"
          >
            <Label className="sr-only">Document scope</Label>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBoxItem id="all">All documents</ListBoxItem>
                {documents.map((doc) => (
                  <ListBoxItem key={doc.id} id={doc.id}>
                    {doc.name}
                  </ListBoxItem>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <EmptyState
              icon={<MessageSquare size={48} />}
              title="Start a conversation"
              description="Ask questions about your documents and get answers with citations."
            />
          ) : (
            <div className="mx-auto flex max-w-3xl flex-col gap-4">
              {messages.map((msg) => (
                <MessageItem
                  key={msg.id}
                  message={{
                    id: msg.id,
                    role: msg.role as "user" | "assistant",
                    content: getMessageText(msg),
                    createdAt: new Date().toISOString(),
                  }}
                  onCitationClick={setSelectedCitation}
                />
              ))}

              {status === "streaming" &&
                messages.length > 0 &&
                !getMessageText(messages[messages.length - 1]) && (
                  <Skeleton className="h-20 w-full rounded-xl" />
                )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        <ChatComposer
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSubmit}
          onStop={stop}
          isLoading={status === "streaming"}
        />
      </div>

      {selectedCitation && (
        <SourcePanel
          citation={selectedCitation}
          isOpen={!!selectedCitation}
          onClose={() => setSelectedCitation(null)}
          isMobile={isMobile}
        />
      )}
    </div>
  );
}
