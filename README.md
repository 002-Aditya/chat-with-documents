# Chat With Your Documents

A RAG-powered application that lets users upload PDF/TXT documents and chat with them, receiving answers grounded in their content with inline citations.

## Quick Start (Docker)

```bash
# Set your R2 and Anthropic credentials
cp backend/.env.example backend/.env
# Edit backend/.env with your actual values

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
cp .env.example .env.local   # NEXT_PUBLIC_USE_MOCKS=true by default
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

| Variable                 | Description                          | Default |
| ------------------------ | ------------------------------------ | ------- |
| `NEXT_PUBLIC_API_URL`    | Backend API base URL                 | (none)  |
| `NEXT_PUBLIC_USE_MOCKS`  | Use mock API layer (no backend needed) | `true`  |

### Folder Structure

```
frontend/src/
  app/
    (auth)/          # /login, /signup, /forgot-password
    (app)/           # /documents, /chat, /settings (auth-guarded)
    api/mock-chat/   # Mock streaming chat endpoint
  components/
    layout/          # Header, ThemeToggle, AuthGuard, Providers
    chat/            # MessageItem, CitationChip, SourcePanel, ChatComposer, ChatSidebar
    documents/       # DocumentTable, UploadDropzone
    states/          # EmptyState, ErrorState
  hooks/             # useAuth, useToast
  lib/api/           # Mock API layer (auth, documents, chat, mock-data)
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
- **Claude** (Anthropic SDK) for generating cited answers
- **JWT** access tokens + rotating **httpOnly refresh cookies**

### Getting Started (without Docker)

```bash
cd backend
npm install
cp .env.example .env    # fill in your R2 + Anthropic credentials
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
  services/        # auth, storage (R2), ingestion, embedding, retrieval, chat, purge
  utils/           # error classes
  server.ts        # Express app entry point
```
