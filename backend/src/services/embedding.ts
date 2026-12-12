import { env } from "../config/env.js";
import { sequelize } from "../config/database.js";
import { EMBEDDING_DIM } from "../models/documents/document-chunk.js";

const MODEL = "gemini-embedding-001";
const BATCH_SIZE = 100;
const API_BASE = "https://generativelanguage.googleapis.com/v1";

interface EmbedResponse {
  embeddings: Array<{ values: number[] }>;
}

export async function embed(texts: string[]): Promise<number[][]> {
  const results: number[][] = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);

    const res = await fetch(
      `${API_BASE}/models/${MODEL}:batchEmbedContents?key=${env.LLM_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requests: batch.map((text) => ({
            model: `models/${MODEL}`,
            content: { parts: [{ text }] },
            outputDimensionality: EMBEDDING_DIM,
          })),
        }),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Gemini embedding failed (${res.status}): ${err}`);
    }

    const data = (await res.json()) as EmbedResponse;
    results.push(...data.embeddings.map((e) => e.values));
  }

  return results;
}

export async function embedSingle(text: string): Promise<number[]> {
  const [result] = await embed([text]);
  return result;
}

/** No-op — Gemini API needs no preloading */
export function preloadEmbeddingModel(): void {
  console.log(`Embedding: using Gemini ${MODEL} (${EMBEDDING_DIM}d, API-based)`);
}

/**
 * Finds chunks with NULL embeddings and repairs them.
 * Runs once at startup.
 */
export async function repairMissingEmbeddings(): Promise<void> {
  const [rows] = (await sequelize.query(
    `SELECT document_chunk_id, content FROM documents.document_chunks WHERE embedding IS NULL`
  )) as [Array<{ document_chunk_id: string; content: string }>, unknown];

  if (rows.length === 0) return;

  console.log(`[embedding-repair] Found ${rows.length} chunks with missing embeddings, repairing...`);

  const texts = rows.map((r) => r.content);
  const embeddings = await embed(texts);

  for (let i = 0; i < rows.length; i++) {
    const embStr = "[" + embeddings[i].join(",") + "]";
    await sequelize.query(
      "UPDATE documents.document_chunks SET embedding = $1::vector WHERE document_chunk_id = $2",
      { bind: [embStr, rows[i].document_chunk_id] }
    );
  }

  console.log(`[embedding-repair] Repaired ${rows.length} chunks`);
}
