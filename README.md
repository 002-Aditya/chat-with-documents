# Chat With Your Documents

A RAG-powered application that lets users upload PDF/TXT documents and chat with them, receiving answers grounded in their content with inline citations.

## Quick Start (Docker)

```bash
# Set your R2 and LLM credentials
cp backend/.env.example backend/.env
# Edit backend/.env — pick an LLM_PROVIDER and set your key

# Start Postgres (pgvector) + backend
docker compose up --build
```

The backend runs on `http://localhost:3001`, Postgres on port `5432`.

---

## Frontend

The frontend lives in `/frontend` and is built with:

- **Next.js 16** (App Router, Turbopack)
- **TypeScript** (strict mode)
- **Tailwind CSS v4** + **HeroUI v3**
- **Vercel AI SDK v7** (`useChat` with `DefaultChatTransport`)
- **react-hook-form** + **Zod v4** for form validation
- **react-dropzone** for file uploads
- **next-themes** for light/dark/system theme
- **Vitest** + **React Testing Library** for unit tests

### Getting Started

```bash
cd frontend
npm install --legacy-peer-deps
cp .env.example .env.local   # BACKEND_URL defaults to localhost:3001
npm run dev
```

### Scripts

| Command           | Description                  |
| ----------------- | ---------------------------- |
| `npm run dev`     | Start dev server (Turbopack) |
| `npm run build`   | Production build             |
| `npm run lint`    | ESLint check                 |
| `npm run test`    | Run unit tests (Vitest)      |
| `npm run format`  | Format with Prettier         |

### Environment Variables

| Variable       | Description                | Default                  |
| -------------- | -------------------------- | ------------------------ |
| `BACKEND_URL`  | Backend API base URL       | `http://localhost:3001`  |

### Folder Structure

```
frontend/src/
  app/
    (auth)/          # /login, /signup, /forgot-password
    (app)/           # /documents, /chat, /settings (auth-guarded)
  components/
    layout/          # Header, ThemeToggle, AuthGuard, Providers
    chat/            # MessageItem, CitationChip, SourcePanel, ChatComposer, ChatSidebar
    documents/       # DocumentTable, UploadDropzone
    states/          # EmptyState, ErrorState
  hooks/             # useAuth, useToast
  lib/api.ts         # Unified API client (auth, documents, chat)
  styles/
    theme.css        # Single theme file — ALL color/typography tokens live here
  test/              # Unit tests
  types/             # Shared TypeScript types
```

### Theming

All design tokens are defined in a single file: **`src/styles/theme.css`**.

This file contains CSS custom properties for both light and dark themes, including colors, typography, spacing, and shadows. It maps semantic tokens (e.g. `--app-primary`, `--app-surface`) to HeroUI's internal variables. To change the look and feel, edit only this file.

### Pages

| Route                | Description                              |
| -------------------- | ---------------------------------------- |
| `/login`             | Email/password login                     |
| `/signup`            | Registration with password confirmation  |
| `/forgot-password`   | Password reset request                   |
| `/documents`         | Document library with upload, search, filter |
| `/documents/[id]`    | Document detail with versions & suggested questions |
| `/chat`              | New chat with document scope selector    |
| `/chat/[id]`         | Existing chat with citation support      |
| `/settings`          | Profile, theme preference, danger zone   |
| `/states`            | Dev-only: UI state showcase              |

---

## Backend

The backend lives in `/backend` and provides the RAG API:

- **TypeScript**, **Express**, **Sequelize** (PostgreSQL + pgvector)
- **Cloudflare R2** for file storage via `@aws-sdk/client-s3`
- **transformers.js** (`bge-small-en-v1.5`) for local embeddings — no paid API key
- **Provider-agnostic LLM** via Vercel AI SDK (OpenAI, Gemini, Anthropic, Groq, OpenRouter, Ollama)
- **JWT** access tokens + rotating **httpOnly refresh cookies**

### Getting Started (without Docker)

```bash
cd backend
npm install
cp .env.example .env    # pick an LLM_PROVIDER and fill in credentials
npm run dev             # requires a running Postgres with pgvector
```

### Scripts

| Command         | Description                      |
| --------------- | -------------------------------- |
| `npm run dev`   | Start with hot reload (tsx)      |
| `npm run build` | Compile TypeScript to dist/      |
| `npm start`     | Run compiled JS (production)     |

### API

| Method | Route                      | Actions                            |
| ------ | -------------------------- | ---------------------------------- |
| POST   | `/api/auth/:action`        | signup, login, refresh, logout     |
| GET    | `/api/:resource`           | me, documents, conversations       |
| POST   | `/api/documents/:action`   | upload (multipart), delete         |
| POST   | `/api/chat/:action`        | create, history, message (streams) |

### Database

Three schemas (`auth`, `documents`, `chat`) bootstrapped on startup via Sequelize.
pgvector extension is auto-enabled. All models use `underscored: true`, UUID primary keys,
and timestamptz columns. Soft-deleted documents are purged after 30 days.

### Folder Structure

```
backend/src/
  config/          # env validation, Sequelize instance + bootstrap
  models/
    auth/          # User, RefreshToken
    documents/     # Document, DocumentVersion, DocumentChunk
    chat/          # Conversation, Message, MessageCitation
  middleware/      # authenticate, error-handler, rate-limit, validate
  routes/          # auth, resource, documents, chat
  services/        # auth, storage (R2 or local), ingestion, embedding, retrieval, llm, chat, purge
  utils/           # error classes
  server.ts        # Express app entry point
```

---

## Deploy

**Production build:**

```bash
# Backend
cd backend
npm run build
NODE_ENV=production npm start   # runs dist/server.js

# Frontend
cd frontend
npm run build
npm start                       # next start on port 3000
```

The frontend proxies `/api/*` to the backend via Next.js rewrites.
In production use a reverse proxy (nginx, Cloudflare Tunnel, etc.) and set
`BACKEND_URL`, `FRONTEND_URL`, and `NODE_ENV=production` so HSTS and
secure cookies are enabled.

---

## Design Trade-offs

- **`:action` route pattern** — The API uses `POST /api/chat/:action` and
  `POST /api/documents/:action` instead of REST-style verbs. This keeps the
  route count low (4 route files) at the cost of a less standard URL scheme.
  `POST /api/documents/delete` is intentional and stays as-is.
- **Local storage fallback** — When R2 credentials are empty the backend
  writes uploaded files to `.local-storage/` on disk. Fine for development,
  not suitable for production.
- **Rate limiter key** — Auth endpoints are limited to 30 requests per
  15-minute window. For `/api/auth/login` the key is IP + email to avoid one
  user locking out everyone behind a shared IP.
