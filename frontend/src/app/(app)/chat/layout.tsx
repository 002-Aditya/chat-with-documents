"use client";

import { useEffect, useState } from "react";
import { ChatSidebar } from "@/components/chat/chat-sidebar";

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      <ChatSidebar isMobile={isMobile} />
      <div className="flex flex-1 flex-col overflow-hidden">{children}</div>
    </div>
  );
}
