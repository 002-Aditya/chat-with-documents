"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { MessageSquare } from "lucide-react";
import { createConversation } from "@/lib/api";
import { setPendingMessage } from "@/lib/pending-message";
import { ChatComposer } from "@/components/chat/chat-composer";
import { EmptyState } from "@/components/states/empty-state";

export function NewChatContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [inputValue, setInputValue] = useState("");
  const [creating, setCreating] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const text = inputValue.trim();
    if (!text || creating) return;
    setCreating(true);
    try {
      const conversation = await createConversation(text.slice(0, 100));
      // Store the message in memory — ChatDetailContent will pick it up
      setPendingMessage(text);
      // Invalidate the sidebar conversation list so it refetches
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      router.push(`/chat/${conversation.id}`);
    } catch {
      setCreating(false);
    }
  }

  return (
    <div className="flex h-full">
      <div className="flex flex-1 flex-col">
        <div className="flex-1 overflow-y-auto p-4">
          <EmptyState
            icon={<MessageSquare size={48} />}
            title="Start a conversation"
            description="Ask questions about your documents and get answers with citations."
          />
        </div>

        <ChatComposer
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSubmit}
          onStop={() => {}}
          isLoading={creating}
        />
      </div>
    </div>
  );
}
