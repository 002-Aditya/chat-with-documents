import { pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";
import { sequelize } from "../config/database.js";

let embedder: FeatureExtractionPipeline | null = null;
let embedderPromise: Promise<FeatureExtractionPipeline> | null = null;

const MODEL_NAME = "Xenova/bge-small-en-v1.5";

async function getEmbedder(): Promise<FeatureExtractionPipeline> {
  if (embedder) return embedder;
  if (!embedderPromise) {
    embedderPromise = (async () => {
      console.log(`Loading embedding model: ${MODEL_NAME}...`);
      const model = await pipeline("feature-extraction", MODEL_NAME, {
        dtype: "fp32",
      });
      embedder = model;
      console.log("Embedding model loaded");
      return model;
    })();
  }
  return embedderPromise;
}

/** Call at server startup to preload the model so first query is fast */
export function preloadEmbeddingModel(): void {
  getEmbedder().catch((err) => console.error("Failed to preload embedding model:", err));
}

export async function embed(texts: string[]): Promise<number[][]> {
  const model = await getEmbedder();
  const results: number[][] = [];

  // Process in batches to avoid OOM
  const BATCH_SIZE = 32;
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const output = await model(batch, { pooling: "cls", normalize: true });
    // output.tolist() returns number[][]
    const embeddings = output.tolist() as number[][];
    results.push(...embeddings);
  }

  return results;
}

export async function embedSingle(text: string): Promise<number[]> {
  const [result] = await embed([text]);
  return result;
}

/**
 * Finds chunks with NULL embeddings and repairs them.
 * Runs once at startup after the model is loaded.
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
