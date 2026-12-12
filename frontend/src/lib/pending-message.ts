// Module-level store for the first message (and optional category scope) when creating a new conversation.
// NewChatContent writes here, ChatDetailContent reads and clears.
export interface PendingChatMessage {
  text: string;
  category: string | null;
}

let pendingMessage: PendingChatMessage | null = null;

export function setPendingMessage(text: string, category: string | null = null) {
  pendingMessage = { text, category };
}

export function consumePendingMessage(): PendingChatMessage | null {
  const msg = pendingMessage;
  pendingMessage = null;
  return msg;
}
