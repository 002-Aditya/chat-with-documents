import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Response } from "express";

const mockStreamText = vi.fn();
const mockSearchChunks = vi.fn();
const mockConversationFindOne = vi.fn();
const mockMessageCreate = vi.fn();
const mockMessageFindAll = vi.fn();
const mockMessageCitationCreate = vi.fn();

vi.mock("../services/llm.js", () => ({
  getChatModel: () => ({ id: "mock-model" }),
  streamText: (...args: unknown[]) => mockStreamText(...args),
}));

vi.mock("../services/retrieval.js", () => ({
  searchChunks: (...args: unknown[]) => mockSearchChunks(...args),
}));

vi.mock("../models/index.js", () => ({
  Conversation: {
    findOne: (...args: unknown[]) => mockConversationFindOne(...args),
  },
  Message: {
    create: (...args: unknown[]) => mockMessageCreate(...args),
    findAll: (...args: unknown[]) => mockMessageFindAll(...args),
  },
  MessageCitation: {
    create: (...args: unknown[]) => mockMessageCitationCreate(...args),
  },
}));

import { streamAnswer } from "../services/chat.js";

function createMockRes() {
  const writes: string[] = [];
  let headStatus = 0;
  let headHeaders: Record<string, string> = {};
  const res = {
    writableEnded: false,
    destroyed: false,
    writeHead(status: number, headers: Record<string, string>) {
      headStatus = status;
      headHeaders = headers;
      return this;
    },
    flushHeaders: vi.fn(),
    write(chunk: string) {
      writes.push(chunk);
      return true;
    },
    end() {
      res.writableEnded = true;
      return this;
    },
  };
  return {
    res: res as unknown as Response,
    getStatus: () => headStatus,
    getHeaders: () => headHeaders,
    writes,
  };
}

function parseSsePayloads(writes: string[]): Array<Record<string, unknown>> {
  return writes
    .filter((w) => w.startsWith("data: "))
    .map((w) => JSON.parse(w.slice("data: ".length).trim()) as Record<string, unknown>);
}

describe("streamAnswer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockConversationFindOne.mockResolvedValue({
      conversation_id: "conv-1",
      update: vi.fn(),
    });
    mockMessageCreate
      .mockResolvedValueOnce({ message_id: "user-msg-1" })
      .mockResolvedValueOnce({ message_id: "assistant-msg-1" });
    mockMessageFindAll.mockResolvedValue([]);
    mockSearchChunks.mockResolvedValue([
      {
        document_chunk_id: "chunk-1",
        document_id: "doc-1",
        document_title: "Billing Guide",
        page_number: 2,
        content: "AWS Cost Explorer tracks spending.",
        content_type: "text",
        similarity: 0.9,
      },
    ]);
  });

  it("streams text-delta events with no-transform header and saves citations", async () => {
    mockStreamText.mockReturnValue({
      fullStream: (async function* () {
        yield { type: "step-start" };
        yield { type: "text-delta", textDelta: "AWS Cost Explorer " };
        yield { type: "text-delta", textDelta: "tracks spending [1]." };
        yield { type: "finish", finishReason: "stop" };
      })(),
    });

    const mock = createMockRes();
    await streamAnswer("user-1", "conv-1", "Tell me about billing", mock.res);

    expect(mock.getStatus()).toBe(200);
    expect(mock.getHeaders()["Cache-Control"]).toBe("no-cache, no-transform");
    const events = parseSsePayloads(mock.writes);
    const deltas = events
      .filter((e) => e.type === "text-delta")
      .map((e) => e.delta)
      .join("");
    expect(deltas).toBe("AWS Cost Explorer tracks spending [1].");
    expect(mockMessageCreate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        role: "assistant",
        content: "AWS Cost Explorer tracks spending [1].",
        is_refusal: false,
      })
    );
    expect(mockMessageCitationCreate).toHaveBeenCalledTimes(1);
  });

  it("surfaces fullStream error parts as a fallback answer instead of silent empty stream", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockStreamText.mockReturnValue({
      fullStream: (async function* () {
        yield { type: "error", error: new Error("Ollama connection failed") };
      })(),
    });

    const mock = createMockRes();
    await streamAnswer("user-1", "conv-1", "Tell me about billing", mock.res);
    errorSpy.mockRestore();

    const events = parseSsePayloads(mock.writes);
    const deltas = events
      .filter((e) => e.type === "text-delta")
      .map((e) => e.delta)
      .join("");
    expect(deltas).toContain("encountered an error");
    expect(mockMessageCreate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        role: "assistant",
        content: expect.stringContaining("encountered an error"),
        is_refusal: true,
      })
    );
    expect(mockMessageCitationCreate).not.toHaveBeenCalled();
  });
});
