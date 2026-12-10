import type { Chat } from "@/types";
import { mockChats } from "./mock-data";

const useMocks = process.env.NEXT_PUBLIC_USE_MOCKS === "true";
const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";

function delay(ms: number = Math.random() * 800 + 200): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export async function getChats(mock?: string): Promise<Chat[]> {
  if (useMocks) {
    await delay();
    if (mock === "error") throw new Error("Failed to load chats");
    if (mock === "empty") return [];
    return mockChats;
  }
  const resp = await fetch(`${apiUrl}/api/chats`);
  if (!resp.ok) throw new Error("Failed to load chats");
  return resp.json();
}

export async function getChat(id: string, mock?: string): Promise<Chat> {
  if (useMocks) {
    await delay();
    if (mock === "error") throw new Error("Failed to load chat");
    const chat = mockChats.find((c) => c.id === id);
    if (!chat) throw new Error("Chat not found");
    return chat;
  }
  const resp = await fetch(`${apiUrl}/api/chats/${id}`);
  if (!resp.ok) throw new Error("Failed to load chat");
  return resp.json();
}

export async function createChat(documentScope: string[] | "all"): Promise<Chat> {
  if (useMocks) {
    await delay();
    return {
      id: `chat_${Date.now()}`,
      title: "New Chat",
      documentScope,
      messages: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }
  const resp = await fetch(`${apiUrl}/api/chats`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ documentScope }),
  });
  if (!resp.ok) throw new Error("Failed to create chat");
  return resp.json();
}

export async function deleteChat(id: string): Promise<void> {
  if (useMocks) {
    await delay();
    return;
  }
  const resp = await fetch(`${apiUrl}/api/chats/${id}`, {
    method: "DELETE",
  });
  if (!resp.ok) throw new Error("Failed to delete chat");
}

export function getChatStreamUrl(): string {
  if (useMocks) return "/api/mock-chat";
  return `${apiUrl}/api/chat`;
}
