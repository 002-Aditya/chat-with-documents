# PaperTalk

**Chat with your documents using AI.** Upload PDFs, Word documents, and Markdown files — then ask questions and get answers grounded in your content with inline citations.

Built with a RAG (Retrieval-Augmented Generation) pipeline: documents are chunked, embedded via Gemini, stored in pgvector, and retrieved at query time to ground every LLM response in your actual files.

---

## Tech Stack

| Layer | Technology |
| ----------- | ------------------------------------------------------------------ |
| Frontend | Next.js 16, TypeScript, Tailwind CSS v4, HeroUI v3, Vercel AI SDK v7 |
| Backend | Express, TypeScript, Sequelize, PostgreSQL + pgvector |
| Embeddings | Gemini Embedding API (`gemini-embedding-001`, 768d) |
| LLM | Provider-agnostic — OpenAI, Gemini, Anthropic, Groq, OpenRouter, Ollama |
| Storage | Cloudflare R2 (S3-compatible) with local fallback for dev |
| Auth | JWT access tokens + rotating httpOnly refresh cookies |
| Email | Nodemailer (SMTP / Gmail) |

---

## Quick Start

### 1. Prerequisites

- Node.js 20+
- PostgreSQL 15+ with [pgvector](https://github.com/pgvector/pgvector) extension
- Cloudflare R2 bucket (or use local storage for dev)
- An LLM API key (OpenAI, Gemini, etc.)

### 2. Clone and configure

```bash
git clone https://github.com/002-Aditya/chat-with-documents.git
cd chat-with-documents

# Backend
cp backend/.env.example backend/.env
# Edit backend/.env — set your LLM provider, API key, R2 credentials, SMTP, etc.

# Frontend
cp frontend/.env.example frontend/.env.local
# BACKEND_URL defaults to http://localhost:3001
```

### 3. Run with Docker

```bash
docker compose up --build
```

This starts PostgreSQL (pgvector) and the backend. The backend runs on `http://localhost:3001`.

Then start the frontend:

```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
```

The app is available at `http://localhost:3000`.

### 4. Run without Docker

Start PostgreSQL with pgvector manually, then:

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (separate terminal)
cd frontend
npm install --legacy-peer-deps
npm run dev
```

---

## Project Structure

```
papertalk/
├── frontend/                # Next.js 16 app
│   └── src/
│       ├── app/
│       │   ├── (auth)/      # /login, /signup, /forgot-password
│       │   └── (app)/       # /documents, /chat, /settings (auth-guarded)
│       ├── components/
│       │   ├── layout/      # Header, ThemeToggle, AuthGuard, BrandLogo
│       │   ├── chat/        # MessageItem, ChatComposer, ChatSidebar, SourcePanel
│       │   └── documents/   # DocumentTable, UploadDropzone
│       ├── hooks/           # useAuth, useToast
│       ├── lib/api.ts       # Unified API client with token refresh
│       ├── styles/theme.css # All design tokens (light + dark)
│       └── test/            # Vitest + React Testing Library
│
├── backend/                 # Express API server
│   └── src/
│       ├── config/          # Env validation, Sequelize bootstrap
│       ├── models/
│       │   ├── auth/        # User, RefreshToken
│       │   ├── documents/   # Document, DocumentVersion, DocumentChunk
│       │   └── chat/        # Conversation, Message, MessageCitation
│       ├── middleware/       # Auth, error handler, rate limiter
│       ├── routes/          # auth, resource, documents, chat
│       ├── services/        # auth, storage, ingestion, embedding, retrieval, llm, chat, mail, purge
│       └── server.ts        # Entry point
│
└── docker-compose.yml       # PostgreSQL (pgvector) + backend
```

---

## Features

- **Multi-format upload** — PDF, DOCX, and Markdown files up to 10 MB
- **RAG chat** — Answers are synthesized from your indexed documents with inline citations
- **Broad query support** — Questions spanning multiple documents retrieve chunks distributed across your library
- **Markdown responses** — AI answers render as formatted markdown (headings, lists, code blocks, tables)
- **Category filtering** — Organize documents into categories and scope queries accordingly
- **Conversation history** — Chat threads are persisted and resumable
- **Light/dark theme** — System-aware with manual override
- **Secure auth** — Bcrypt passwords, JWT access tokens, rotating refresh cookies, rate limiting
- **Password reset** — OTP-based email verification via SMTP
- **Auto-repair embeddings** — Missing embeddings are detected and rebuilt on startup

---

## API Routes

| Method | Route | Description |
| ------ | -------------------------- | ---------------------------------------- |
| POST | `/api/auth/:action` | signup, login, refresh, logout, send-otp, reset-password |
| GET | `/api/me` | Current user profile |
| GET | `/api/documents` | List documents |
| GET | `/api/conversations` | List conversations |
| POST | `/api/documents/:action` | upload (multipart), delete |
| POST | `/api/chat/:action` | create, history, message (SSE stream) |

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Required |
| ---------------------- | ----------------------------------------- | -------- |
| `PORT` | Server port | No (3001) |
| `NODE_ENV` | `development` or `production` | No |
| `FRONTEND_URL` | Frontend origin for CORS | Yes |
| `DB_HOST` | PostgreSQL host | Yes |
| `DB_PORT` | PostgreSQL port | No (5432) |
| `DB_NAME` | Database name | Yes |
| `DB_USER` | Database user | Yes |
| `DB_PASSWORD` | Database password | Yes |
| `JWT_SECRET` | Secret for access tokens | Yes |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens | Yes |
| `R2_ACCOUNT_ID` | Cloudflare R2 account ID | No* |
| `R2_ACCESS_KEY_ID` | R2 access key | No* |
| `R2_SECRET_ACCESS_KEY` | R2 secret key | No* |
| `R2_BUCKET_NAME` | R2 bucket name | No* |
| `LLM_PROVIDER` | `openai`, `gemini`, `anthropic`, `groq`, `openrouter`, `ollama` | Yes |
| `LLM_API_KEY` | API key for chosen provider | Yes** |
| `LLM_MODEL` | Model name | Yes |
| `LLM_BASE_URL` | Custom base URL (optional per provider) | No |
| `SMTP_HOST` | SMTP server host | No |
| `SMTP_PORT` | SMTP server port | No (587) |
| `SMTP_USER` | SMTP username | No |
| `SMTP_PASS` | SMTP password / app password | No |
| `SMTP_FROM` | Sender name and email | No |

\* Falls back to local disk storage when R2 credentials are empty.
\** Not required for Ollama (local).

### Frontend (`frontend/.env.local`)

| Variable | Description | Default |
| ------------ | -------------------- | ----------------------- |
| `BACKEND_URL` | Backend API base URL | `http://localhost:3001` |

---

## Scripts

### Frontend

| Command | Description |
| --------------- | -------------------------------- |
| `npm run dev` | Dev server with Turbopack |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run test` | Unit tests (Vitest) |
| `npm run format` | Prettier |

### Backend

| Command | Description |
| --------------- | -------------------------------- |
| `npm run dev` | Dev server with hot reload (tsx) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled JS (production) |

---

## Deployment

```bash
# Backend
cd backend
npm run build
NODE_ENV=production npm start

# Frontend
cd frontend
npm run build
npm start
```

The frontend proxies `/api/*` to the backend via Next.js rewrites. In production, use a reverse proxy (nginx, Cloudflare Tunnel, etc.) and set `BACKEND_URL`, `FRONTEND_URL`, and `NODE_ENV=production` so HSTS and secure cookies are enabled.

---

## License

This project is for educational and personal use.
