import { pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";

let embedder: FeatureExtractionPipeline | null = null;

const MODEL_NAME = "Xenova/bge-small-en-v1.5";

async function getEmbedder(): Promise<FeatureExtractionPipeline> {
  if (!embedder) {
    console.log(`Loading embedding model: ${MODEL_NAME}...`);
    embedder = await pipeline("feature-extraction", MODEL_NAME, {
      dtype: "fp32",
    });
    console.log("Embedding model loaded");
  }
  return embedder;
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
