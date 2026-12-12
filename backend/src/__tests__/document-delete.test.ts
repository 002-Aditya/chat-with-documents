import { describe, it, expect, vi, beforeEach } from "vitest";

const callOrder: string[] = [];

const mockVersionFindAll = vi.fn();
const mockChunkFindAll = vi.fn();
const mockCitationDestroy = vi.fn();
const mockChunkDestroy = vi.fn();
const mockVersionDestroy = vi.fn();

vi.mock("../models/index.js", () => ({
  Document: {},
  DocumentVersion: {
    findAll: (...args: unknown[]) => mockVersionFindAll(...args),
    destroy: (...args: unknown[]) => {
      callOrder.push("DocumentVersion.destroy");
      return mockVersionDestroy(...args);
    },
  },
  DocumentChunk: {
    findAll: (...args: unknown[]) => mockChunkFindAll(...args),
    destroy: (...args: unknown[]) => {
      callOrder.push("DocumentChunk.destroy");
      return mockChunkDestroy(...args);
    },
  },
  MessageCitation: {
    destroy: (...args: unknown[]) => {
      callOrder.push("MessageCitation.destroy");
      return mockCitationDestroy(...args);
    },
  },
}));

describe("hardDeleteDocument", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    callOrder.length = 0;
  });

  it("deletes message_citations before document_chunks, versions, and document", async () => {
    const { hardDeleteDocument } = await import("../services/document-delete.js");

    mockVersionFindAll.mockResolvedValue([
      { document_version_id: "ver-1", storage_key: "u1/d1/v1.pdf" },
    ]);
    mockChunkFindAll.mockResolvedValue([
      { document_chunk_id: "chunk-1" },
      { document_chunk_id: "chunk-2" },
    ]);
    mockCitationDestroy.mockResolvedValue(2);
    mockChunkDestroy.mockResolvedValue(2);
    mockVersionDestroy.mockResolvedValue(1);

    const docDestroy = vi.fn().mockImplementation(async () => {
      callOrder.push("Document.destroy");
    });

    const fakeDoc = {
      document_id: "doc-1",
      destroy: docDestroy,
    } as any;

    const fakeTx = {} as any;
    const keys = await hardDeleteDocument(fakeDoc, fakeTx);

    expect(keys).toEqual(["u1/d1/v1.pdf"]);
    expect(callOrder).toEqual([
      "MessageCitation.destroy",
      "DocumentChunk.destroy",
      "DocumentVersion.destroy",
      "Document.destroy",
    ]);
    expect(mockCitationDestroy).toHaveBeenCalledWith({
      where: { document_chunk_id: ["chunk-1", "chunk-2"] },
      transaction: fakeTx,
    });
    expect(mockChunkDestroy).toHaveBeenCalledWith({
      where: { document_version_id: ["ver-1"] },
      transaction: fakeTx,
    });
    expect(mockVersionDestroy).toHaveBeenCalledWith({
      where: { document_id: "doc-1" },
      transaction: fakeTx,
    });
    expect(docDestroy).toHaveBeenCalledWith({ force: true, transaction: fakeTx });
  });
});
