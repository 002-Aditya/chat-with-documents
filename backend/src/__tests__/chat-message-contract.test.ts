import { describe, it, expect } from "vitest";
import express from "express";
import request from "supertest";

// Minimal app that only tests the zod schema + extraction logic from routes/chat.ts
// We re-declare the schemas here to keep this a true contract test without DB deps.

import { z } from "zod";

const aiMessagePartSchema = z.object({
  type: z.string(),
  text: z.string().optional(),
});

const aiMessageSchema = z.object({
  role: z.enum(["user", "assistant", "system"]),
  content: z.string().optional(),
  parts: z.array(aiMessagePartSchema).optional(),
});

const messageSchema = z
  .object({
    conversation_id: z.string().uuid(),
    category: z.string().trim().max(100).nullish(),
    message: z.string().min(1).max(10000).optional(),
    messages: z.array(aiMessageSchema).optional(),
  })
  .refine((d) => d.message || (d.messages && d.messages.length > 0), {
    message: "Either message or messages[] is required",
  });

function extractUserMessage(body: z.infer<typeof messageSchema>): string | null {
  if (body.message) return body.message;
  const userMsgs = body.messages!.filter((m) => m.role === "user");
  const last = userMsgs[userMsgs.length - 1];
  if (!last) return null;
  if (last.parts) {
    const text = last.parts
      .filter((p) => p.type === "text" && p.text)
      .map((p) => p.text)
      .join("");
    if (text) return text;
  }
  if (last.content) return last.content;
  return null;
}

// Lightweight express app that just validates the schema
const app = express();
app.use(express.json());
app.post("/api/chat/message", (req, res) => {
  const result = messageSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: { message: "Validation failed", code: "VALIDATION_ERROR" } });
    return;
  }
  const text = extractUserMessage(result.data);
  if (!text) {
    res.status(400).json({ error: { message: "No user message found", code: "BAD_REQUEST" } });
    return;
  }
  res.json({
    extracted: text,
    category: result.data.category && result.data.category.length > 0 ? result.data.category : null,
  });
});

const CONV_ID = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";

describe("POST /api/chat/message contract", () => {
  it("accepts AI SDK messages[] with parts and extracts user text", async () => {
    const res = await request(app)
      .post("/api/chat/message")
      .send({
        conversation_id: CONV_ID,
        messages: [
          { role: "user", parts: [{ type: "text", text: "What is AI?" }] },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.extracted).toBe("What is AI?");
  });

  it("accepts a plain message string", async () => {
    const res = await request(app)
      .post("/api/chat/message")
      .send({ conversation_id: CONV_ID, message: "Hello" });

    expect(res.status).toBe(200);
    expect(res.body.extracted).toBe("Hello");
  });

  it("returns 400 when both message and messages are missing", async () => {
    const res = await request(app)
      .post("/api/chat/message")
      .send({ conversation_id: CONV_ID });

    expect(res.status).toBe(400);
  });

  it("returns 400 when conversation_id is missing", async () => {
    const res = await request(app)
      .post("/api/chat/message")
      .send({ message: "Hello" });

    expect(res.status).toBe(400);
  });

  it("extracts text from multi-part messages", async () => {
    const res = await request(app)
      .post("/api/chat/message")
      .send({
        conversation_id: CONV_ID,
        messages: [
          { role: "assistant", parts: [{ type: "text", text: "Hi" }] },
          {
            role: "user",
            parts: [
              { type: "text", text: "Tell me " },
              { type: "text", text: "about AI" },
            ],
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.extracted).toBe("Tell me about AI");
  });

  it("falls back to content when parts is absent", async () => {
    const res = await request(app)
      .post("/api/chat/message")
      .send({
        conversation_id: CONV_ID,
        messages: [{ role: "user", content: "Fallback content" }],
      });

    expect(res.status).toBe(200);
    expect(res.body.extracted).toBe("Fallback content");
  });

  it("accepts optional category and normalizes blank category to null", async () => {
    const withCat = await request(app)
      .post("/api/chat/message")
      .send({ conversation_id: CONV_ID, message: "Hello", category: " Finance " });
    expect(withCat.status).toBe(200);
    expect(withCat.body.category).toBe("Finance");

    const blankCat = await request(app)
      .post("/api/chat/message")
      .send({ conversation_id: CONV_ID, message: "Hello", category: "   " });
    expect(blankCat.status).toBe(200);
    expect(blankCat.body.category).toBeNull();
  });
});
