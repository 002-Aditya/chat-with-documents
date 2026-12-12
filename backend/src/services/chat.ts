import crypto from "node:crypto";
import { getChatModel, streamText } from "./llm.js";
import { Conversation, Message, MessageCitation } from "../models/index.js";
import { searchChunks, type RetrievedChunk } from "./retrieval.js";
import { NotFoundError } from "../utils/errors.js";
import type { Response } from "express";

const SYSTEM_PROMPT = `You are a helpful document assistant. Answer the user's question based ONLY on the provided document context.

Rules:
- Use the document context to give thorough, well-structured answers.
- If the user asks for an overview, summary, or what their documents contain, provide a comprehensive summary of ALL the context provided — cover every document mentioned.
- If the context doesn't contain enough information to answer a specific question, say so clearly. Do NOT guess or make up information.
- Keep answers clear, well-organized, and use bullet points or sections when summarizing multiple documents.
- Be helpful and informative. When you have context, use it fully.`;

function buildContextBlock(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) return "No relevant document content found.";

  return chunks
    .map(
      (c, i) =>
        `[Source ${i + 1}] Document: "${c.document_title}", Page ${c.page_number}\n${c.content}`
    )
    .join("\n\n---\n\n");
}

// Write a single SSE event
function sse(res: Response, data: Record<string, unknown>) {
  if (!res.writableEnded && !res.destroyed) {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  }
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
  res: Response,
  category?: string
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

  // Detect broad queries (overviews, summaries, "what documents do I have")
  const broadPatterns = [
    /overview/i, /summar/i, /what.*document/i, /all.*document/i,
    /what.*uploaded/i, /what.*have/i, /main\s*point/i, /key\s*point/i,
    /tell me about/i, /what('s| is) in my/i,
  ];
  const isBroadQuery = broadPatterns.some((p) => p.test(userMessage));

  // Retrieve relevant chunks (optionally scoped to a document category)
  // For broad queries, use per-document distribution so every document is represented
  const chunks = await searchChunks(userId, userMessage, undefined, category, isBroadQuery);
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

  // Build the messages for the LLM
  const messages: Array<{ role: "user" | "assistant"; content: string }> = [
    ...historyMessages.slice(0, -1), // exclude the latest user message, we add it with context
    {
      role: "user" as const,
      content: `Context from documents:\n\n${contextBlock}\n\nUser question: ${userMessage}`,
    },
  ];

  // SSE headers for the AI SDK UI Message Stream protocol; no-transform disables proxy gzip buffering
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Vercel-AI-UI-Message-Stream": "v1",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders?.();

  const messageId = crypto.randomUUID();
  const textPartId = crypto.randomUUID();

  let fullAnswer = "";
  let isRefusal = false;

  // Start the message
  sse(res, { type: "start", messageId });
  sse(res, { type: "start-step" });
  sse(res, { type: "text-start", id: textPartId });

  // Prevent proxy inactivity timeouts while local models evaluate long RAG prompts
  const keepalive = setInterval(() => {
    if (!res.writableEnded && !res.destroyed) {
      res.write(": keepalive\n\n");
    }
  }, 10_000);

  try {
    const result = streamText({
      model: getChatModel(),
      system: SYSTEM_PROMPT,
      messages,
      maxTokens: isBroadQuery ? 4096 : 2048,
    });

    // Iterate fullStream rather than textStream so provider stream errors aren't silently dropped
    for await (const part of result.fullStream) {
      if (part.type === "text-delta") {
        fullAnswer += part.textDelta;
        sse(res, { type: "text-delta", id: textPartId, delta: part.textDelta });
      } else if (part.type === "error") {
        throw part.error instanceof Error
          ? part.error
          : new Error(typeof part.error === "string" ? part.error : "LLM streaming error");
      }
    }

    if (!fullAnswer.trim()) {
      fullAnswer = "I couldn't generate a response. Please try again.";
      isRefusal = true;
      sse(res, { type: "text-delta", id: textPartId, delta: fullAnswer });
    } else {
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
    }
  } catch (err) {
    console.error("Stream error:", err);
    if (!fullAnswer.trim()) {
      fullAnswer = "I encountered an error while generating a response. Please try again.";
      isRefusal = true;
      sse(res, { type: "text-delta", id: textPartId, delta: fullAnswer });
    }
  } finally {
    clearInterval(keepalive);
  }

  // End the text part and step
  sse(res, { type: "text-end", id: textPartId });
  sse(res, {
    type: "finish-step",
    finishReason: "stop",
    isContinued: false,
  });
  sse(res, {
    type: "finish",
    finishReason: "stop",
  });
  if (!res.writableEnded) {
    res.end();
  }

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
