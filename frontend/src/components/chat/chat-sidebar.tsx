"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button, Drawer, Skeleton } from "@heroui/react";
import { Plus, MessageSquare, Menu, X } from "lucide-react";
import { getConversations } from "@/lib/api";
import type { Conversation } from "@/types";
import { useOverlayState } from "@heroui/react";

interface Props {
  isMobile: boolean;
}

export function ChatSidebar({ isMobile }: Props) {
  const pathname = usePathname();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const drawerState = useOverlayState();

  useEffect(() => {
    getConversations()
      .then(setConversations)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between p-3">
        <h2 className="font-[family-name:var(--font-heading)] font-semibold">
          Chats
        </h2>
        <Link href="/chat">
          <Button
            isIconOnly
            size="sm"
            variant="primary"
            aria-label="New chat"
          >
            <Plus size={16} />
          </Button>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-2">
        {loading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-lg" />
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <p className="p-3 text-center text-sm text-[var(--app-secondary)]">
            No conversations yet
          </p>
        ) : (
          <div className="flex flex-col gap-1">
            {conversations.map((conv) => {
              const isActive = pathname === `/chat/${conv.id}`;
              return (
                <Link
                  key={conv.id}
                  href={`/chat/${conv.id}`}
                  onClick={() => isMobile && drawerState.close()}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? "bg-[var(--app-primary)]/10 text-[var(--app-primary)]"
                      : "text-[var(--app-foreground)] hover:bg-[var(--app-surface)]"
                  }`}
                >
                  <MessageSquare size={14} className="shrink-0" />
                  <span className="truncate">{conv.title}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <>
        <Button
          isIconOnly
          variant="ghost"
          size="sm"
          onPress={drawerState.open}
          aria-label="Open chat history"
          className="fixed bottom-20 left-4 z-30"
        >
          <Menu size={20} />
        </Button>
        <Drawer state={drawerState}>
          <Drawer.Backdrop />
          <Drawer.Content placement="left">
            <Drawer.Dialog>
              <Drawer.Header>
                <Drawer.Heading className="font-[family-name:var(--font-heading)] font-semibold">
                  Chat History
                </Drawer.Heading>
                <Button isIconOnly size="sm" variant="ghost" onPress={drawerState.close} aria-label="Close">
                  <X size={16} />
                </Button>
              </Drawer.Header>
              <Drawer.Body className="p-0">{sidebarContent}</Drawer.Body>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer>
      </>
    );
  }

  return (
    <aside className="w-64 shrink-0 border-r border-[var(--app-border)] bg-[var(--app-surface)]">
      {sidebarContent}
    </aside>
  );
}
