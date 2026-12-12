"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button, Drawer, Skeleton, useOverlayState } from "@heroui/react";
import { Plus, Menu, X, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getConversations } from "@/lib/api";
import { InstantTooltip } from "@/components/ui/instant-tooltip";

interface Props {
  isMobile: boolean;
}

export function ChatSidebar({ isMobile }: Props) {
  const pathname = usePathname();
  const drawerState = useOverlayState();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: conversations = [], isLoading: loading } = useQuery({
    queryKey: ["conversations"],
    queryFn: getConversations,
  });

  const activeConv = conversations.find((c) => pathname === `/chat/${c.id}`);
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const visibleConversations = normalizedSearch
    ? conversations.filter((c) =>
        c.title.toLowerCase().includes(normalizedSearch)
      )
    : conversations;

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
  ) : visibleConversations.length === 0 ? (
    <p className="px-3 py-6 text-center text-[13px] text-[var(--app-secondary)]">
      No matching chats
    </p>
  ) : (
    <nav aria-label="Conversation history" className="flex flex-col gap-1">
      {visibleConversations.map((conv) => {
        const isActive = pathname === `/chat/${conv.id}`;
        return (
          <Link
            key={conv.id}
            href={`/chat/${conv.id}`}
            onClick={() => isMobile && drawerState.close()}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center rounded-xl px-3 py-2.5 text-[13px] leading-5 transition-colors duration-120 ${
              isActive
                ? "border border-[var(--app-outline-variant)] bg-[var(--app-surface-container)] font-medium text-[var(--app-foreground)]"
                : "border border-transparent text-[var(--app-secondary)] hover:bg-[var(--app-surface-container)]/60 hover:text-[var(--app-foreground)]"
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
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] text-[var(--app-foreground)]"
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
            <Drawer.Dialog className="flex h-full flex-col border-r border-[var(--app-outline-variant)] bg-[var(--app-surface-low)] p-0 text-[var(--app-foreground)]">
              <Drawer.Header className="!flex-row items-center justify-between border-b border-[var(--app-outline-variant)] px-4 py-3.5">
                <div className="flex w-full items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Drawer.Heading className="font-[family-name:var(--font-heading)] text-[16px] font-semibold text-[var(--app-foreground)]">
                      Chats
                    </Drawer.Heading>
                    {conversations.length > 0 && (
                      <span className="inline-flex items-center rounded-full bg-[var(--app-surface-container)] px-2 py-0.5 text-[11px] font-medium text-[var(--app-secondary)] tabular-nums">
                        {conversations.length}
                      </span>
                    )}
                  </div>
                  <Button
                    isIconOnly
                    size="sm"
                    variant="ghost"
                    onPress={drawerState.close}
                    aria-label="Close"
                    className="h-8 w-8 rounded-full text-[var(--app-secondary)] hover:bg-[var(--app-surface-container)] hover:text-[var(--app-foreground)]"
                  >
                    <X size={16} aria-hidden="true" />
                  </Button>
                </div>
              </Drawer.Header>

              <div className="flex flex-col gap-3 border-b border-[var(--app-outline-variant)]/60 px-4 py-3">
                <Link
                  href="/chat"
                  onClick={() => drawerState.close()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--app-primary)] px-4 py-2.5 text-sm font-medium text-[var(--app-primary-foreground)] transition-opacity hover:opacity-90"
                >
                  <Plus size={16} aria-hidden="true" />
                  New chat
                </Link>

                {conversations.length > 0 && (
                  <div className="relative flex items-center">
                    <Search
                      size={15}
                      className="pointer-events-none absolute left-3 text-[var(--app-secondary)]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search chats..."
                      aria-label="Search chats"
                      className="w-full rounded-xl border border-[var(--app-outline-variant)] bg-[var(--app-background)] py-2 pl-9 pr-3 text-xs text-[var(--app-foreground)] placeholder:text-[var(--app-secondary)] focus:border-[var(--app-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--app-primary)]"
                    />
                  </div>
                )}
              </div>

              <Drawer.Body className="m-0 flex-1 overflow-y-auto px-3 py-3">
                {conversations.length > 0 && (
                  <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-[var(--app-secondary)]">
                    Recent
                  </p>
                )}
                {conversationList}
              </Drawer.Body>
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
