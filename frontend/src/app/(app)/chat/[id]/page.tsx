"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Skeleton } from "@heroui/react";
import { getChat, getChatStreamUrl } from "@/lib/api/chat";
import type { Chat, Citation } from "@/types";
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

export default function ChatDetailPage() {
  const params = useParams();
  const chatId = params.id as string;
  const [chat, setChat] = useState<Chat | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { messages, sendMessage, status, stop } = useChat({
    id: chatId,
    transport: new DefaultChatTransport({
      api: getChatStreamUrl(),
      body: { chatId },
    }),
  });

  useEffect(() => {
    getChat(chatId)
      .then(setChat)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [chatId]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chat]);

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

  const historicalMessages = chat?.messages ?? [];

  return (
    <div className="flex h-full">
      <div className="flex flex-1 flex-col">
        <div className="flex-1 overflow-y-auto p-4">
          <div className="mx-auto flex max-w-3xl flex-col gap-4">
            {historicalMessages.map((msg) => (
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
