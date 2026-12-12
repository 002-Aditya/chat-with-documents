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
const MIN_SIMILARITY = 0.2;
const BROAD_PER_DOC = 2;
const BROAD_MAX_TOTAL = 15;

export async function searchChunks(
  userId: string,
  query: string,
  topK = TOP_K,
  category?: string,
  broad = false
): Promise<RetrievedChunk[]> {
  const queryEmbedding = await embedSingle(query);
  const embeddingStr = `[${queryEmbedding.join(",")}]`;

  if (broad) {
    return searchBroad(embeddingStr, userId, category);
  }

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

/**
 * For broad queries (overviews / summaries), pick the top N chunks
 * per document so every uploaded document is represented.
 */
async function searchBroad(
  embeddingStr: string,
  userId: string,
  category?: string
): Promise<RetrievedChunk[]> {
  const bind: unknown[] = [embeddingStr, userId, BROAD_PER_DOC];
  const categoryFilter = category ? `AND d.category = $4` : "";
  if (category) {
    bind.push(category);
  }

  const [results] = (await sequelize.query(
    `
    SELECT *
    FROM (
      SELECT
        dc.document_chunk_id,
        d.document_id,
        d.title AS document_title,
        dc.page_number,
        dc.content,
        dc.content_type,
        1 - (dc.embedding <=> $1::vector) AS similarity,
        ROW_NUMBER() OVER (
          PARTITION BY d.document_id
          ORDER BY dc.embedding <=> $1::vector
        ) AS rn
      FROM documents.document_chunks dc
      JOIN documents.document_versions dv
        ON dv.document_version_id = dc.document_version_id
        AND dv.is_active = true
      JOIN documents.documents d
        ON d.document_id = dv.document_id
        AND d.deleted_at IS NULL
      WHERE dc.user_id = $2
        ${categoryFilter}
    ) ranked
    WHERE rn <= $3
    ORDER BY similarity DESC
    `,
    { bind }
  )) as [RetrievedChunk[], unknown];

  return results.filter((r) => r.similarity >= MIN_SIMILARITY).slice(0, BROAD_MAX_TOTAL);
}
