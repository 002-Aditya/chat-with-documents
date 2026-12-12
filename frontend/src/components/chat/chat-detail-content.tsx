"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Skeleton } from "@heroui/react";
import { getConversationHistory, getChatStreamUrl, getAccessToken } from "@/lib/api";
import type { ChatMessage, MessageCitation } from "@/types";
import { MessageItem } from "@/components/chat/message-item";
import { ChatComposer } from "@/components/chat/chat-composer";
import { SourcePanel } from "@/components/chat/source-panel";
import { ErrorState } from "@/components/states/error-state";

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
  const searchParams = useSearchParams();
  const chatId = params.id as string;
  const initialQuestion = searchParams.get("q");
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCitation, setSelectedCitation] = useState<MessageCitation | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sentInitialRef = useRef(false);

  const { messages, sendMessage, status, stop } = useChat({
    id: chatId,
    transport: new DefaultChatTransport({
      api: getChatStreamUrl(),
      headers: () => {
        const token = getAccessToken();
        return token ? { Authorization: `Bearer ${token}` } : {} as Record<string, string>;
      },
      body: { conversation_id: chatId },
    }),
  });

  useEffect(() => {
    getConversationHistory(chatId)
      .then(({ messages: msgs }) => {
        setHistory(msgs);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [chatId]);

  // Send initial question if navigated from new chat
  useEffect(() => {
    if (!loading && initialQuestion && !sentInitialRef.current && history.length === 0) {
      sentInitialRef.current = true;
      sendMessage({ text: initialQuestion });
    }
  }, [loading, initialQuestion, history.length, sendMessage]);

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

  if (error) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <ErrorState message={error} />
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
