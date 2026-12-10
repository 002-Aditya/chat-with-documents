import {
  createUIMessageStream,
  createUIMessageStreamResponse,
} from "ai";

import {
  mockStreamResponse,
  mockNotFoundResponse,
} from "@/lib/api/mock-data";

export async function POST(req: Request) {
  const body = await req.json();
  const messages = body.messages ?? [];
  const lastMessage = messages?.[messages.length - 1];
  const lastText =
    typeof lastMessage?.content === "string"
      ? lastMessage.content
      : lastMessage?.parts?.find(
          (p: { type: string }) => p.type === "text"
        )?.text ?? "";

  const isNotFound =
    lastText.toLowerCase().includes("crypto") ||
    lastText.toLowerCase().includes("not found");

  const responseText = isNotFound ? mockNotFoundResponse : mockStreamResponse;
  const words = responseText.split(/(\s+)/);

  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      const msgId = `msg_${Date.now()}`;
      writer.write({ type: "text-start", id: msgId });

      for (const word of words) {
        await new Promise((r) => setTimeout(r, 30));
        writer.write({ type: "text-delta", delta: word, id: msgId });
      }

      writer.write({ type: "text-end", id: msgId });
    },
  });

  return createUIMessageStreamResponse({ stream });
}
