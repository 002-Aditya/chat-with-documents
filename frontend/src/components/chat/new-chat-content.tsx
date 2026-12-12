"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { MessageSquare } from "lucide-react";
import { createConversation } from "@/lib/api";
import { setPendingMessage } from "@/lib/pending-message";
import { ChatComposer } from "@/components/chat/chat-composer";
import { ChatCategorySelector } from "@/components/chat/chat-category-selector";
import { useToast } from "@/hooks/use-toast";

const SUGGESTED_PROMPTS = [
  {
    title: "Summarize key points",
    prompt: "Give me an overview of the main points in my uploaded documents.",
  },
  {
    title: "Policies & guidelines",
    prompt: "What are the key rules, policies, or requirements covered?",
  },
];

export function NewChatContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { error: toastError } = useToast();
  const [inputValue, setInputValue] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [creating, setCreating] = useState(false);

  async function startChatWithText(rawText: string) {
    const text = rawText.trim();
    if (!text || creating) return;
    setCreating(true);
    try {
      const conversation = await createConversation(text.slice(0, 100));
      setPendingMessage(text, selectedCategory || null);
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      router.push(`/chat/${conversation.id}`);
    } catch (err) {
      toastError(
        err instanceof Error ? err.message : "Failed to start chat. Please try again."
      );
      setCreating(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void startChatWithText(inputValue);
  }

  return (
    <div className="flex h-full flex-col justify-between">
      <ChatCategorySelector
        value={selectedCategory}
        onChange={setSelectedCategory}
        disabled={creating}
      />

      <div className="flex flex-1 items-center justify-center overflow-y-auto px-4 py-8 sm:px-8">
        <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-6 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] text-[var(--app-primary)] dark:text-[var(--app-foreground)]">
            <MessageSquare size={22} aria-hidden="true" />
          </span>

          <div className="flex flex-col gap-1.5">
            <h1 className="font-[family-name:var(--font-heading)] text-[24px] font-semibold leading-[32px] tracking-[-0.25px] text-[var(--app-foreground)]">
              Start a conversation
            </h1>
            <p className="text-sm text-[var(--app-secondary)]">
              {selectedCategory
                ? `Searching documents in "${selectedCategory}".`
                : "Ask questions across all your indexed documents."}
            </p>
          </div>

          <div className="grid w-full grid-cols-1 gap-2.5 md:grid-cols-2">
            {SUGGESTED_PROMPTS.map((item) => (
              <button
                key={item.title}
                type="button"
                disabled={creating}
                onClick={() => void startChatWithText(item.prompt)}
                className="cursor-pointer rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-4 text-left transition-colors duration-120 hover:border-[var(--app-primary)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <p className="text-sm font-medium text-[var(--app-foreground)]">
                  {item.title}
                </p>
                <p className="mt-1 text-[13px] leading-5 text-[var(--app-secondary)]">
                  {item.prompt}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>

      <ChatComposer
        value={inputValue}
        onChange={setInputValue}
        onSubmit={handleSubmit}
        onStop={() => {}}
        isLoading={creating}
        selectedCategory={selectedCategory}
      />
    </div>
  );
}
