# Backend Architecture

Express.js server with JWT authentication, document ingestion pipeline, vector search, and streaming LLM chat.

## Stack

- **Runtime:** Node.js with TypeScript (tsx)
- **Framework:** Express.js
- **Database:** PostgreSQL + Sequelize ORM + pgvector
- **Storage:** Cloudflare R2 (S3-compatible), falls back to local filesystem
- **Embeddings:** Xenova/bge-small-en-v1.5 via Transformers.js (384-dim)
- **LLM:** Vercel AI SDK with pluggable providers (OpenAI, Gemini, Anthropic, Groq, OpenRouter, Ollama)
- **Auth:** JWT access tokens + refresh token rotation with httpOnly cookies

## Server Entry Point

**File:** `src/server.ts`

Startup sequence:
1. Bootstrap database (create DB, schemas, pgvector extension)
2. Sync Sequelize models (`alter: true` in dev)
3. Setup HNSW index on embedding column
4. Register middleware (Helmet, CORS, JSON parser, cookie parser)
5. Mount routes
6. Start purge scheduler (24h interval)
7. Listen on `PORT` (default 3001)

## Middleware Stack

| Middleware | Purpose |
|-----------|---------|
| Helmet | Security headers (CSP, HSTS, X-Frame-Options) |
| CORS | Restricted to `FRONTEND_URL` |
| JSON parser | With malformed JSON error handling |
| Cookie parser | For refresh token cookies |
| `authenticate` | Extracts JWT from `Authorization: Bearer` header, sets `req.auth` |
| `authRateLimit` | 30 req / 15 min for login/signup (keyed by IP + email) |
| `refreshRateLimit` | 120 req / 15 min for token refresh (keyed by IP) |
| Error handler | Catches `AppError`, `ZodError`, unhandled errors |

## API Endpoints

### Auth (`/api/auth/:action`)

| Action | Description | Rate Limit |
|--------|-------------|------------|
| `POST /signup` | Create account, return tokens | Auth (strict) |
| `POST /login` | Authenticate, return tokens | Auth (strict) |
| `POST /refresh` | Rotate refresh token | Refresh (generous) |
| `POST /logout` | Revoke refresh token | None |

Refresh token stored as `httpOnly, secure, sameSite=strict` cookie (30-day expiry).

### Documents (`/api/documents/:action`)

| Action | Description | Auth |
|--------|-------------|------|
| `POST /upload` | Upload file (multipart/form-data) | Required |
| `POST /delete` | Permanently delete document + R2 file | Required |

### Chat (`/api/chat/:action`)

| Action | Description | Auth |
|--------|-------------|------|
| `POST /create` | Create new conversation | Required |
| `POST /history` | Fetch conversation messages + citations | Required |
| `POST /message` | Stream chat response (SSE) | Required |

### Resources (`GET /api/:resource`)

| Resource | Returns |
|----------|---------|
| `me` | Current user profile |
| `documents` | User's documents with active version |
| `categories` | Distinct document categories |
| `conversations` | Conversations that have at least 1 message |

## Services

### Auth Service (`services/auth.ts`)

Handles signup, login, refresh, and logout.

**Token Rotation:**
- Each refresh creates a new token and revokes the old one
- 30-second grace window allows concurrent requests using a recently-rotated token
- If a revoked token is replayed outside the grace window, all user tokens are revoked (session hijack detection)
- Chain tracked via `replaced_by_token_id`

**Password:** bcrypt with 12 salt rounds.

### Ingestion Service (`services/ingestion.ts`)

**Upload flow:**
1. Validate MIME type (PDF, DOCX, Markdown) and size (50 MB max)
2. SHA-256 checksum for integrity
3. Create/update Document record (re-upload bumps version)
4. Upload raw file to R2 at key `{userId}/{fileName}`
5. Return immediately — async ingestion begins in background

**Ingestion pipeline:**
1. Parse document (pdf-parse for PDF, mammoth for DOCX, raw read for MD)
2. Split into chunks (500 tokens, 50-token overlap)
3. Detect tables (lines with 3+ pipes or tabs kept as single chunks)
4. Generate embeddings in batches of 32
5. Insert `DocumentChunk` records with pgvector embeddings
6. Update version status to `ready`

### Chat Service (`services/chat.ts`)

**Message flow:**
1. Save user message to DB
2. Vector search: embed query, find top 8 matching chunks (cosine similarity ≥ 0.35)
3. Build system prompt with context block containing `[Source n]` markers
4. Load last 20 messages as conversation history
5. Stream LLM response via SSE (Vercel AI SDK UI Message Stream v1)
6. Detect refusal if no context found or response contains refusal phrases
7. Save assistant message with `is_refusal` flag

### Retrieval Service (`services/retrieval.ts`)

Raw SQL query using pgvector cosine distance:
```sql
SELECT *, 1 - (embedding <=> $query_embedding) AS similarity
FROM documents.document_chunks
WHERE user_id = $userId
ORDER BY embedding <=> $query_embedding
LIMIT 8
```

HNSW index on `embedding` column with cosine ops for fast approximate nearest-neighbor search.

### Storage Service (`services/storage.ts`)

| Function | Description |
|----------|-------------|
| `buildStorageKey(userId, fileName)` | Returns `{userId}/{fileName}` |
| `putObject(key, body, contentType)` | Upload to R2 or local filesystem |
| `getObject(key)` | Returns readable stream |
| `getPresignedUrl(key, expiresIn)` | Signed URL (5 min default) |
| `deleteObject(key)` | Delete from R2 or local |

Auto-detects local mode when R2 credentials are missing.

### LLM Service (`services/llm.ts`)

Provider-agnostic via Vercel AI SDK. Configured by `LLM_PROVIDER` env:

| Provider | Base URL |
|----------|----------|
| `openai` | Default OpenAI |
| `gemini` | Google Generative AI |
| `anthropic` | Anthropic |
| `groq` | `https://api.groq.com/openai/v1` |
| `openrouter` | `https://openrouter.ai/api/v1` |
| `ollama` | `http://localhost:11434/v1` |

### Embedding Service (`services/embedding.ts`)

- **Model:** `Xenova/bge-small-en-v1.5` (runs locally via Transformers.js)
- **Dimension:** 384
- **Pooling:** CLS token with L2 normalization
- **Batch size:** 32

### Purge Service (`services/purge.ts`)

Safety net for orphaned soft-deleted documents:
- Finds documents with `deleted_at` older than 30 days
- Hard-deletes chunks, versions, document (in transaction)
- Deletes R2 files (best-effort)
- Runs on 24-hour interval

Note: The main delete route already performs immediate hard deletion, so this primarily catches edge cases.

## Error Handling

Custom error classes in `utils/errors.ts`:

| Class | Status |
|-------|--------|
| `BadRequestError` | 400 |
| `UnauthorizedError` | 401 |
| `ForbiddenError` | 403 |
| `NotFoundError` | 404 |
| `ConflictError` | 409 |

Global error handler catches `AppError` (structured JSON), `ZodError` (validation details), and unhandled errors (500 generic).

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: 3001) |
| `NODE_ENV` | No | Environment mode |
| `FRONTEND_URL` | Yes | CORS origin |
| `DB_HOST` | Yes | PostgreSQL host |
| `DB_PORT` | No | PostgreSQL port (default: 5432) |
| `DB_NAME` | Yes | Database name |
| `DB_USER` | Yes | Database user |
| `DB_PASSWORD` | Yes | Database password |
| `JWT_SECRET` | Yes | Access token secret (min 16 chars) |
| `JWT_REFRESH_SECRET` | Yes | Refresh token secret (min 16 chars) |
| `LLM_PROVIDER` | Yes | openai, gemini, anthropic, groq, openrouter, ollama |
| `LLM_MODEL` | Yes | Model name |
| `LLM_API_KEY` | Varies | Required for cloud providers, optional for Ollama |
| `LLM_BASE_URL` | No | Custom API endpoint override |
| `R2_ACCOUNT_ID` | No | Cloudflare R2 (falls back to local if missing) |
| `R2_ACCESS_KEY_ID` | No | R2 access key |
| `R2_SECRET_ACCESS_KEY` | No | R2 secret key |
| `R2_BUCKET_NAME` | No | R2 bucket name |
