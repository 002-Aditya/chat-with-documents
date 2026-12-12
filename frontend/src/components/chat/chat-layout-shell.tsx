"use client";

import { useEffect, useState } from "react";
import { ChatSidebar } from "@/components/chat/chat-sidebar";

export function ChatLayoutShell({ children }: { children: React.ReactNode }) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return (
    <div className="flex h-[calc(100dvh-6.25rem)] flex-col bg-[var(--app-background)] sm:h-[calc(100dvh-4rem)] md:flex-row">
      <ChatSidebar isMobile={isMobile} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}
