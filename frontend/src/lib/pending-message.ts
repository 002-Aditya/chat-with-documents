// Module-level store for the first message when creating a new conversation.
// NewChatContent writes here, ChatDetailContent reads and clears.
let pendingMessage: string | null = null;

export function setPendingMessage(msg: string) {
  pendingMessage = msg;
}

export function consumePendingMessage(): string | null {
  const msg = pendingMessage;
  pendingMessage = null;
  return msg;
}
