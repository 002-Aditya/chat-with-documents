"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Skeleton } from "@heroui/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getConversationHistory,
  getChatStreamUrl,
  authorizedFetch,
  ApiError,
} from "@/lib/api";
import { consumePendingMessage } from "@/lib/pending-message";
import type { ChatMessage } from "@/types";
import { MessageItem, isRefusalResponse } from "@/components/chat/message-item";
import { ChatComposer } from "@/components/chat/chat-composer";
import { ChatCategorySelector } from "@/components/chat/chat-category-selector";
import { AlertCircle, MessageSquare, RotateCcw } from "lucide-react";

function getMessageText(
  msg: { parts: Array<{ type: string; text?: string }> }
): string {
  return (
    msg.parts
      .filter(
        (p): p is { type: "text"; text: string } =>
          p.type === "text" && typeof p.text === "string"
      )
      .map((p) => p.text)
      .join("") || ""
  );
}

export function ChatDetailContent() {
  const params = useParams();
  const chatId = params.id as string;
  const queryClient = useQueryClient();
  const [inputValue, setInputValue] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const selectedCategoryRef = useRef("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sentInitialRef = useRef(false);

  function handleCategoryChange(cat: string) {
    selectedCategoryRef.current = cat;
    setSelectedCategory(cat);
  }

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

  const {
    messages,
    sendMessage,
    status,
    stop,
    setMessages,
    error: chatError,
    clearError,
    regenerate,
  } = useChat({
    id: chatId,
    transport: new DefaultChatTransport({
      api: getChatStreamUrl(),
      fetch: authorizedFetch,
      body: () => ({
        conversation_id: chatId,
        ...(selectedCategoryRef.current
          ? { category: selectedCategoryRef.current }
          : {}),
      }),
    }),
    onFinish: () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });

  const isBusy = status === "submitted" || status === "streaming";
  const lastStreamingMessage = messages[messages.length - 1];
  const showThinking =
    isBusy &&
    (!lastStreamingMessage ||
      lastStreamingMessage.role !== "assistant" ||
      !getMessageText(lastStreamingMessage).trim());

  // Reset streaming messages when chatId changes (BUG-08)
  useEffect(() => {
    setMessages([]);
    sentInitialRef.current = false;
  }, [chatId, setMessages]);

  // Send the pending message (from new-chat) once history loads
  useEffect(() => {
    if (!loading && !sentInitialRef.current && history.length === 0) {
      const pending = consumePendingMessage();
      if (pending) {
        sentInitialRef.current = true;
        selectedCategoryRef.current = pending.category ?? "";
        setSelectedCategory(pending.category ?? "");
        sendMessage({ text: pending.text });
      }
    }
  }, [loading, history.length, sendMessage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, history]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const text = inputValue.trim();
    if (!text || isBusy) return;
    clearError();
    sendMessage({ text });
    setInputValue("");
  }

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-6 sm:px-8">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  // BUG-08: Unknown or foreign conversation id
  if (notFound) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] text-[var(--app-secondary)]">
          <MessageSquare size={22} aria-hidden="true" />
        </div>
        <h2 className="font-[family-name:var(--font-heading)] text-xl font-semibold text-[var(--app-foreground)]">
          Conversation not found
        </h2>
        <p className="max-w-sm text-sm text-[var(--app-secondary)]">
          This conversation doesn&apos;t exist or you don&apos;t have access to
          it.
        </p>
        <Link
          href="/chat"
          className="rounded-full bg-[var(--app-primary)] px-5 py-2 text-sm font-medium text-[var(--app-primary-foreground)] transition-opacity hover:opacity-90"
        >
          Start a new chat
        </Link>
      </div>
    );
  }

  if (historyError) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <p className="text-sm text-[var(--app-danger)]">
          {historyError instanceof Error
            ? historyError.message
            : "Failed to load conversation"}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col justify-between">
      <ChatCategorySelector
        value={selectedCategory}
        onChange={handleCategoryChange}
        disabled={isBusy}
      />

      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          {history.map((msg, idx) => {
            const prevUserMsg =
              msg.role === "assistant"
                ? [...history.slice(0, idx)].reverse().find((m) => m.role === "user")
                : undefined;
            return (
              <MessageItem
                key={msg.id}
                message={msg}
                retryDisabled={isBusy}
                onRetry={
                  prevUserMsg
                    ? () => {
                        clearError();
                        sendMessage({ text: prevUserMsg.content });
                      }
                    : undefined
                }
              />
            );
          })}

          {messages.map((msg) => {
            const content = getMessageText(msg);
            if (msg.role === "assistant" && !content.trim()) {
              return null;
            }
            return (
              <MessageItem
                key={msg.id}
                retryDisabled={isBusy}
                onRetry={() => {
                  clearError();
                  void regenerate({ messageId: msg.id });
                }}
                message={{
                  id: msg.id,
                  role: msg.role as "user" | "assistant",
                  content,
                  isRefusal:
                    msg.role === "assistant" && !isBusy && isRefusalResponse(content),
                  citations: [],
                  createdAt: new Date().toISOString(),
                }}
              />
            );
          })}

          {showThinking && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-3 rounded-2xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-4 py-3 text-sm text-[var(--app-secondary)]"
            >
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[var(--app-primary)]" />
              <span>Searching your documents and generating an answer…</span>
            </div>
          )}

          {chatError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--app-danger)]/40 bg-[var(--app-danger)]/10 px-4 py-3 text-sm text-[var(--app-danger)]"
            >
              <div className="flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
                <span>
                  {chatError.message || "Failed to generate an answer. Please try again."}
                </span>
              </div>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearError();
                    void regenerate();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--app-danger)]/40 px-3 py-1 text-xs font-medium hover:bg-[var(--app-danger)]/10"
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  Retry
                </button>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <ChatComposer
        value={inputValue}
        onChange={setInputValue}
        onSubmit={handleSubmit}
        onStop={stop}
        isLoading={isBusy}
        selectedCategory={selectedCategory}
        focusKey={chatId}
      />
    </div>
  );
}
