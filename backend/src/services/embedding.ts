import { pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";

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
