import Anthropic from "@anthropic-ai/sdk";
import { env } from "../config/env.js";
import { Conversation, Message, MessageCitation } from "../models/index.js";
import { searchChunks, type RetrievedChunk } from "./retrieval.js";
import { NotFoundError } from "../utils/errors.js";
import type { Response } from "express";

const anthropic = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are a helpful document assistant. Answer the user's question based ONLY on the provided document context.

Rules:
- Cite your sources using [n] notation where n is the source number.
- If the context doesn't contain enough information to answer, say so clearly. Do NOT guess or make up information.
- When citing, include the document name and page number.
- If the user asks what documents they have or what they can ask about, summarize the available context.
- Keep answers clear, concise, and well-structured.`;

function buildContextBlock(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) return "No relevant document content found.";

  return chunks
    .map(
      (c, i) =>
        `[Source ${i + 1}] Document: "${c.document_title}", Page ${c.page_number}\n${c.content}`
    )
    .join("\n\n---\n\n");
}

export async function createConversation(userId: string, title: string): Promise<Conversation> {
  return Conversation.create({ user_id: userId, title });
}

export async function getConversationHistory(
  userId: string,
  conversationId: string
): Promise<{ conversation: Conversation; messages: Message[] }> {
  const conversation = await Conversation.findOne({
    where: { conversation_id: conversationId, user_id: userId },
  });
  if (!conversation) throw new NotFoundError("Conversation not found");

  const messages = await Message.findAll({
    where: { conversation_id: conversationId },
    include: [{ model: MessageCitation }],
    order: [["created_at", "ASC"]],
  });

  return { conversation, messages };
}

export async function streamAnswer(
  userId: string,
  conversationId: string,
  userMessage: string,
  res: Response
): Promise<void> {
  // Verify conversation ownership
  const conversation = await Conversation.findOne({
    where: { conversation_id: conversationId, user_id: userId },
  });
  if (!conversation) throw new NotFoundError("Conversation not found");

  // Save user message
  await Message.create({
    conversation_id: conversationId,
    role: "user",
    content: userMessage,
  });

  // Retrieve relevant chunks
  const chunks = await searchChunks(userId, userMessage);
  const contextBlock = buildContextBlock(chunks);
  const isWeak = chunks.length === 0;

  // Get conversation history for context
  const history = await Message.findAll({
    where: { conversation_id: conversationId },
    order: [["created_at", "ASC"]],
    limit: 20,
  });

  const historyMessages: Array<{ role: "user" | "assistant"; content: string }> = history.map(
    (m) => ({ role: m.role, content: m.content })
  );

  // Build the messages for Claude
  const messages: Array<{ role: "user" | "assistant"; content: string }> = [
    ...historyMessages.slice(0, -1), // exclude the latest user message, we add it with context
    {
      role: "user" as const,
      content: `Context from documents:\n\n${contextBlock}\n\nUser question: ${userMessage}`,
    },
  ];

  // Set up SSE headers compatible with Vercel AI SDK
  res.writeHead(200, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
    "Transfer-Encoding": "chunked",
  });

  let fullAnswer = "";
  let isRefusal = false;

  try {
    const stream = anthropic.messages.stream({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages,
    });

    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        const text = event.delta.text;
        fullAnswer += text;
        // Write as plain text chunks (AI SDK data stream protocol)
        res.write(`0:${JSON.stringify(text)}\n`);
      }
    }

    // Detect refusal
    const refusalPhrases = [
      "i don't have enough information",
      "i cannot find",
      "not enough context",
      "no relevant information",
      "i couldn't find",
      "the provided documents don't contain",
      "the documents don't mention",
    ];
    isRefusal =
      isWeak ||
      refusalPhrases.some((p) => fullAnswer.toLowerCase().includes(p));
  } catch (err) {
    console.error("Stream error:", err);
    fullAnswer = "I encountered an error while generating a response. Please try again.";
    isRefusal = true;
    res.write(`0:${JSON.stringify(fullAnswer)}\n`);
  }

  // Finish stream
  res.write(`d:{"finishReason":"stop"}\n`);
  res.end();

  // Save assistant message
  const assistantMsg = await Message.create({
    conversation_id: conversationId,
    role: "assistant",
    content: fullAnswer,
    is_refusal: isRefusal,
  });

  // Save citations from the chunks that were used
  if (!isRefusal && chunks.length > 0) {
    const citationPromises = chunks.map((chunk) =>
      MessageCitation.create({
        message_id: assistantMsg.message_id,
        document_chunk_id: chunk.document_chunk_id,
        page_number: chunk.page_number,
        quoted_snippet: chunk.content.slice(0, 500),
      })
    );
    await Promise.all(citationPromises);
  }

  // Update conversation title if it's the first message
  if (history.length <= 1) {
    const newTitle = userMessage.slice(0, 100);
    await conversation.update({ title: newTitle });
  }
}
