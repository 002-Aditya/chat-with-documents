"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button, Drawer, Skeleton, useOverlayState } from "@heroui/react";
import { Plus, Menu, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getConversations } from "@/lib/api";
import { InstantTooltip } from "@/components/ui/instant-tooltip";

interface Props {
  isMobile: boolean;
}

export function ChatSidebar({ isMobile }: Props) {
  const pathname = usePathname();
  const drawerState = useOverlayState();

  const { data: conversations = [], isLoading: loading } = useQuery({
    queryKey: ["conversations"],
    queryFn: getConversations,
  });

  const activeConv = conversations.find((c) => pathname === `/chat/${c.id}`);

  const conversationList = loading ? (
    <div className="flex flex-col gap-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-9 w-full rounded-[10px]" />
      ))}
    </div>
  ) : conversations.length === 0 ? (
    <p className="px-3 py-6 text-center text-[13px] text-[var(--app-secondary)]">
      No conversations yet
    </p>
  ) : (
    <nav aria-label="Conversation history" className="flex flex-col gap-1">
      {conversations.map((conv) => {
        const isActive = pathname === `/chat/${conv.id}`;
        return (
          <Link
            key={conv.id}
            href={`/chat/${conv.id}`}
            onClick={() => isMobile && drawerState.close()}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center rounded-[10px] px-3 py-2 text-[13px] leading-5 transition-colors duration-120 ${
              isActive
                ? "bg-[var(--app-surface-container)] font-medium text-[var(--app-foreground)]"
                : "text-[var(--app-secondary)] hover:bg-[var(--app-surface-container)]/60 hover:text-[var(--app-foreground)]"
            }`}
          >
            <span className="truncate">{conv.title}</span>
          </Link>
        );
      })}
    </nav>
  );

  if (isMobile) {
    return (
      <>
        <div className="flex items-center justify-between gap-2 border-b border-[var(--app-outline-variant)] bg-[var(--app-background)] px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <InstantTooltip content="Chat history" placement="bottom" align="start">
              <button
                type="button"
                onClick={drawerState.open}
                aria-label="Open chat history"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] text-[var(--app-foreground)]"
              >
                <Menu size={16} aria-hidden="true" />
              </button>
            </InstantTooltip>
            <span className="truncate font-[family-name:var(--font-heading)] text-[15px] font-medium text-[var(--app-foreground)]">
              {activeConv?.title ?? "New chat"}
            </span>
          </div>

          <Link
            href="/chat"
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] px-3 py-1 text-xs font-medium text-[var(--app-foreground)] transition-colors hover:bg-[var(--app-surface-container)]"
          >
            <Plus size={14} aria-hidden="true" />
            New chat
          </Link>
        </div>

        <Drawer state={drawerState}>
          <Drawer.Backdrop />
          <Drawer.Content placement="left">
            <Drawer.Dialog>
              <Drawer.Header>
                <Drawer.Heading className="font-[family-name:var(--font-heading)] text-[15px] font-medium">
                  Chats
                </Drawer.Heading>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  onPress={drawerState.close}
                  aria-label="Close"
                >
                  <X size={16} />
                </Button>
              </Drawer.Header>
              <Drawer.Body className="p-3">{conversationList}</Drawer.Body>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer>
      </>
    );
  }

  return (
    <aside className="flex w-[260px] shrink-0 flex-col gap-4 border-r border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-[family-name:var(--font-heading)] text-[15px] font-medium text-[var(--app-foreground)]">
          Chats
        </h2>
        <InstantTooltip content="New chat" placement="bottom" align="end">
          <Link
            href="/chat"
            aria-label="New chat"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-container)] text-[var(--app-foreground)] transition-opacity duration-120 hover:opacity-85"
          >
            <Plus size={17} aria-hidden="true" />
          </Link>
        </InstantTooltip>
      </div>

      <div className="flex-1 overflow-y-auto">{conversationList}</div>
    </aside>
  );
}
