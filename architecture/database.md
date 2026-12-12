# Database Architecture

PostgreSQL with Sequelize ORM, three schemas, and pgvector for semantic search.

## Connection

- **Dialect:** PostgreSQL
- **Database:** `chat_documents` (auto-created on first run)
- **ORM:** Sequelize v6 with `alter: true` in development (auto-applies schema changes)
- **Extension:** pgvector for embedding storage and similarity search

## Schemas

```
chat_documents
├── auth          # Users and refresh tokens
├── documents     # Documents, versions, chunks (with embeddings)
└── chat          # Conversations, messages, citations
```

## Entity Relationship Diagram

```
auth.users
  │
  ├──< auth.refresh_tokens          (1:N)
  ├──< documents.documents          (1:N)
  │       │
  │       └──< documents.document_versions   (1:N)
  │               │
  │               └──< documents.document_chunks  (1:N)
  │                       │
  └──< chat.conversations          (1:N)
          │
          └──< chat.messages               (1:N)
                  │
                  └──< chat.message_citations     (1:N)
                          │
                          └──> documents.document_chunks  (N:1)
```

## Tables

### auth.users

| Column | Type | Constraints |
|--------|------|-------------|
| `user_id` | UUID | PK, auto-generated |
| `full_name` | VARCHAR(255) | NOT NULL |
| `email` | VARCHAR(255) | NOT NULL, UNIQUE |
| `password_hash` | VARCHAR(255) | NOT NULL (bcrypt, 12 rounds) |
| `created_at` | TIMESTAMPTZ | NOT NULL |
| `updated_at` | TIMESTAMPTZ | NOT NULL |
| `deleted_at` | TIMESTAMPTZ | Nullable (soft delete) |

**Paranoid:** Yes — `destroy()` sets `deleted_at` instead of removing the row.

### auth.refresh_tokens

| Column | Type | Constraints |
|--------|------|-------------|
| `refresh_token_id` | UUID | PK, auto-generated |
| `user_id` | UUID | FK → auth.users, NOT NULL, CASCADE |
| `token_hash` | VARCHAR(255) | NOT NULL (SHA-256) |
| `expires_at` | TIMESTAMPTZ | NOT NULL (30 days) |
| `revoked_at` | TIMESTAMPTZ | Nullable — set on rotation or logout |
| `replaced_by_token_id` | UUID | Nullable — tracks rotation chain |
| `user_agent` | VARCHAR(500) | Nullable — client identification |
| `created_at` | TIMESTAMPTZ | NOT NULL |

**No updatedAt** — tokens are write-once, then revoked.

### documents.documents

| Column | Type | Constraints |
|--------|------|-------------|
| `document_id` | UUID | PK, auto-generated |
| `user_id` | UUID | FK → auth.users, NOT NULL |
| `title` | VARCHAR(500) | NOT NULL (derived from filename) |
| `category` | VARCHAR(100) | Nullable — user-provided |
| `current_version_id` | UUID | Nullable — latest active version |
| `created_at` | TIMESTAMPTZ | NOT NULL |
| `updated_at` | TIMESTAMPTZ | NOT NULL |
| `deleted_at` | TIMESTAMPTZ | Nullable (soft delete) |

**Paranoid:** Yes.
**Note:** Re-uploading a file with the same title creates a new version under the same document.

### documents.document_versions

| Column | Type | Constraints |
|--------|------|-------------|
| `document_version_id` | UUID | PK, auto-generated |
| `document_id` | UUID | FK → documents.documents, NOT NULL |
| `version_number` | INTEGER | NOT NULL (incremental) |
| `original_file_name` | VARCHAR(500) | NOT NULL |
| `mime_type` | VARCHAR(100) | NOT NULL |
| `file_size_bytes` | BIGINT | NOT NULL |
| `storage_key` | VARCHAR(1000) | NOT NULL — R2 path: `{userId}/{fileName}` |
| `checksum_sha256` | VARCHAR(64) | NOT NULL — file integrity |
| `processing_status` | ENUM | `pending`, `processing`, `ready`, `failed` |
| `error_message` | TEXT | Nullable — set on processing failure |
| `page_count` | INTEGER | Nullable — set after parsing |
| `is_active` | BOOLEAN | Only one active version per document |
| `created_at` | TIMESTAMPTZ | NOT NULL |

**No updatedAt.**

### documents.document_chunks

| Column | Type | Constraints |
|--------|------|-------------|
| `document_chunk_id` | UUID | PK |
| `document_version_id` | UUID | FK → document_versions, NOT NULL |
| `user_id` | UUID | FK → auth.users, NOT NULL (denormalized for fast search) |
| `chunk_index` | INTEGER | NOT NULL — sequential order |
| `page_number` | INTEGER | NOT NULL — source page |
| `content` | TEXT | NOT NULL — chunk text |
| `content_type` | ENUM | `text`, `table` |
| `token_count` | INTEGER | NOT NULL — approximate |
| `embedding` | vector(384) | pgvector column — created via raw SQL |
| `created_at` | TIMESTAMPTZ | NOT NULL |

**No updatedAt.**

**Indexes:**
- `user_id` — for filtering chunks by owner
- HNSW index on `embedding` with `vector_cosine_ops` — fast approximate nearest-neighbor search

**Note:** `user_id` is denormalized from the parent document to avoid a JOIN during vector search, which must be fast.

### chat.conversations

| Column | Type | Constraints |
|--------|------|-------------|
| `conversation_id` | UUID | PK, auto-generated |
| `user_id` | UUID | FK → auth.users, NOT NULL |
| `title` | VARCHAR(500) | NOT NULL |
| `created_at` | TIMESTAMPTZ | NOT NULL |
| `updated_at` | TIMESTAMPTZ | NOT NULL |
| `deleted_at` | TIMESTAMPTZ | Nullable (soft delete) |

**Paranoid:** Yes.

### chat.messages

| Column | Type | Constraints |
|--------|------|-------------|
| `message_id` | UUID | PK, auto-generated |
| `conversation_id` | UUID | FK → chat.conversations, NOT NULL |
| `role` | ENUM | `user`, `assistant` |
| `content` | TEXT | NOT NULL |
| `is_refusal` | BOOLEAN | Default false — set when LLM can't answer from docs |
| `created_at` | TIMESTAMPTZ | NOT NULL |

**No updatedAt** — messages are immutable.

### chat.message_citations

| Column | Type | Constraints |
|--------|------|-------------|
| `message_citation_id` | UUID | PK, auto-generated |
| `message_id` | UUID | FK → chat.messages, NOT NULL |
| `document_chunk_id` | UUID | FK → document_chunks, NOT NULL |
| `page_number` | INTEGER | NOT NULL |
| `quoted_snippet` | TEXT | NOT NULL — exact text from document |

**No timestamps.**

## Vector Search

### Embedding Pipeline

1. Document text chunked into ~500-token segments (50-token overlap)
2. Each chunk embedded using `bge-small-en-v1.5` (384 dimensions)
3. Embeddings stored in `vector(384)` column via raw SQL insert

### Search Query

```sql
SELECT
  dc.document_chunk_id,
  d.document_id,
  d.title AS document_title,
  dc.page_number,
  dc.content,
  1 - (dc.embedding <=> $query_embedding) AS similarity
FROM documents.document_chunks dc
JOIN documents.documents d ON d.document_id = (
  SELECT dv.document_id
  FROM documents.document_versions dv
  WHERE dv.document_version_id = dc.document_version_id
)
WHERE dc.user_id = $userId
ORDER BY dc.embedding <=> $query_embedding
LIMIT 8
```

- **Distance metric:** Cosine distance (`<=>` operator)
- **Minimum similarity:** 0.35 (results below this are filtered out)
- **Top K:** 8 chunks returned per query
- **Index:** HNSW (Hierarchical Navigable Small World) for approximate search

### HNSW Index

Created at startup:
```sql
CREATE INDEX IF NOT EXISTS idx_chunks_embedding
ON documents.document_chunks
USING hnsw (embedding vector_cosine_ops)
```

HNSW provides sub-linear search time, trading a small amount of recall accuracy for major speed improvements on large datasets.

## Data Lifecycle

### Upload
```
File → Document (create/find) → DocumentVersion (create) → R2 upload
  → async: Parse → Chunk → Embed → DocumentChunk (bulk insert)
  → Version status: pending → processing → ready
```

### Delete
```
User clicks delete → Hard-delete: DocumentChunks → DocumentVersions → Document
  → R2 file deleted (best-effort)
```

No soft-delete step — deletion is immediate and permanent.

### Purge (safety net)
```
Scheduler (every 24h) → Find soft-deleted docs older than 30 days
  → Hard-delete records + R2 files
```

## Supported File Types

| MIME Type | Extension | Parser |
|-----------|-----------|--------|
| `application/pdf` | .pdf | pdf-parse (page-aware) |
| `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | .docx | mammoth |
| `text/markdown` | .md | Plain text reader |
