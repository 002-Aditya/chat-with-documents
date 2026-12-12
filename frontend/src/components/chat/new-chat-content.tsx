"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Select, Label, ListBox, ListBoxItem, Skeleton } from "@heroui/react";
import { MessageSquare } from "lucide-react";
import { getDocuments, createConversation, getChatStreamUrl, getAccessToken } from "@/lib/api";
import type { Document as DocType } from "@/types";
import { ChatComposer } from "@/components/chat/chat-composer";
import { EmptyState } from "@/components/states/empty-state";

export function NewChatContent() {
  const router = useRouter();
  const [documents, setDocuments] = useState<DocType[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    getDocuments()
      .then((docs) => setDocuments(docs.filter((d) => d.activeVersion?.processingStatus === "ready")))
      .catch(() => {});
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!inputValue.trim() || creating) return;
    setCreating(true);
    try {
      const conversation = await createConversation(inputValue.trim().slice(0, 100));
      // Navigate to the conversation page, passing the initial message as a query param
      router.push(`/chat/${conversation.id}?q=${encodeURIComponent(inputValue.trim())}`);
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
