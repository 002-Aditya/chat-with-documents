"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Skeleton } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { getConversationHistory, getChatStreamUrl, getAccessToken, ApiError } from "@/lib/api";
import { consumePendingMessage } from "@/lib/pending-message";
import type { ChatMessage, MessageCitation } from "@/types";
import { MessageItem } from "@/components/chat/message-item";
import { ChatComposer } from "@/components/chat/chat-composer";
import { SourcePanel } from "@/components/chat/source-panel";
import { MessageSquare } from "lucide-react";

function getMessageText(msg: { parts: Array<{ type: string; text?: string }> }): string {
  return (
    msg.parts
      .filter((p): p is { type: "text"; text: string } => p.type === "text" && typeof p.text === "string")
      .map((p) => p.text)
      .join("") || ""
  );
}

export function ChatDetailContent() {
  const params = useParams();
  const chatId = params.id as string;
  const [selectedCitation, setSelectedCitation] = useState<MessageCitation | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sentInitialRef = useRef(false);

  // Fetch history with TanStack Query — deduplicated and cached per chatId
  const {
    data: historyData,
    isLoading: loading,
    error: historyError,
  } = useQuery({
    queryKey: ["conversation-history", chatId],
    queryFn: () => getConversationHistory(chatId),
    // Don't retry on 404 — show not-found immediately
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status === 404) return false;
      return failureCount < 2;
    },
  });

  const history: ChatMessage[] = historyData?.messages ?? [];
  const notFound =
    (historyError instanceof ApiError && historyError.status === 404) ||
    historyError?.message?.includes("not found") ||
    historyError?.message?.includes("Not found");

  const { messages, sendMessage, status, stop, setMessages } = useChat({
    id: chatId,
    transport: new DefaultChatTransport({
      api: getChatStreamUrl(),
      headers: () => {
        const token = getAccessToken();
        return token ? { Authorization: `Bearer ${token}` } : ({} as Record<string, string>);
      },
      body: { conversation_id: chatId },
    }),
  });

  // Reset streaming messages when chatId changes (BUG-08)
  useEffect(() => {
    setMessages([]);
    sentInitialRef.current = false;
    setSelectedCitation(null);
  }, [chatId, setMessages]);

  // Send the pending message (from new-chat) once history loads
  useEffect(() => {
    if (!loading && !sentInitialRef.current && history.length === 0) {
      const pending = consumePendingMessage();
      if (pending) {
        sentInitialRef.current = true;
        sendMessage({ text: pending });
      }
    }
  }, [loading, history.length, sendMessage]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, history]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!inputValue.trim()) return;
    sendMessage({ text: inputValue });
    setInputValue("");
  }

  if (loading) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  // BUG-08: Unknown or foreign conversation id
  if (notFound) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-4 text-center">
        <MessageSquare size={48} className="text-[var(--app-secondary)]" />
        <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold">
          Conversation not found
        </h2>
        <p className="text-sm text-[var(--app-secondary)]">
          This conversation doesn&apos;t exist or you don&apos;t have access to it.
        </p>
        <Link
          href="/chat"
          className="rounded-lg bg-[var(--app-primary)] px-4 py-2 text-sm font-medium text-white transition-colors hover:opacity-90"
        >
          Start a new chat
        </Link>
      </div>
    );
  }

  if (historyError) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <p className="text-[var(--app-danger)]">
          {historyError instanceof Error ? historyError.message : "Failed to load conversation"}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      <div className="flex flex-1 flex-col">
        <div className="flex-1 overflow-y-auto p-4">
          <div className="mx-auto flex max-w-3xl flex-col gap-4">
            {history.map((msg) => (
              <MessageItem
                key={msg.id}
                message={msg}
                onCitationClick={setSelectedCitation}
              />
            ))}

            {messages.map((msg) => (
              <MessageItem
                key={msg.id}
                message={{
                  id: msg.id,
                  role: msg.role as "user" | "assistant",
                  content: getMessageText(msg),
                  isRefusal: false,
                  citations: [],
                  createdAt: new Date().toISOString(),
                }}
                onCitationClick={setSelectedCitation}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>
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
