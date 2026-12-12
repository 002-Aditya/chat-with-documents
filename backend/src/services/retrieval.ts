import { sequelize } from "../config/database.js";
import { embedSingle } from "./embedding.js";

export interface RetrievedChunk {
  document_chunk_id: string;
  document_id: string;
  document_title: string;
  page_number: number;
  content: string;
  content_type: string;
  similarity: number;
}

const TOP_K = 8;
const MIN_SIMILARITY = 0.35;

export async function searchChunks(
  userId: string,
  query: string,
  topK = TOP_K,
  category?: string
): Promise<RetrievedChunk[]> {
  const queryEmbedding = await embedSingle(query);
  const embeddingStr = `[${queryEmbedding.join(",")}]`;

  const bind: unknown[] = [embeddingStr, userId, topK];
  const categoryFilter = category ? `AND d.category = $4` : "";
  if (category) {
    bind.push(category);
  }

  const [results] = (await sequelize.query(
    `
    SELECT
      dc.document_chunk_id,
      d.document_id,
      d.title AS document_title,
      dc.page_number,
      dc.content,
      dc.content_type,
      1 - (dc.embedding <=> $1::vector) AS similarity
    FROM documents.document_chunks dc
    JOIN documents.document_versions dv
      ON dv.document_version_id = dc.document_version_id
      AND dv.is_active = true
    JOIN documents.documents d
      ON d.document_id = dv.document_id
      AND d.deleted_at IS NULL
    WHERE dc.user_id = $2
      ${categoryFilter}
    ORDER BY dc.embedding <=> $1::vector
    LIMIT $3
    `,
    {
      bind,
    }
  )) as [RetrievedChunk[], unknown];

  return results.filter((r) => r.similarity >= MIN_SIMILARITY);
}
