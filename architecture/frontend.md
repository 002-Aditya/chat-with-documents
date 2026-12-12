# Frontend Architecture

Next.js 16 application with App Router, HeroUI components, TanStack Query for data fetching, and Vercel AI SDK for streaming chat.

## Stack

- **Framework:** Next.js 16.5.1 (App Router, Turbopack)
- **UI Library:** HeroUI v3 (compound component API)
- **Styling:** TailwindCSS with CSS custom properties for theming
- **State Management:** TanStack React Query for server state, React hooks for local state
- **Chat:** Vercel AI SDK React (`useChat` + `DefaultChatTransport`)
- **Auth:** In-memory access token + httpOnly refresh cookie
- **File Upload:** react-dropzone with XHR for progress tracking

## App Structure

```
src/
├── app/
│   ├── layout.tsx              # Root layout (fonts, providers)
│   ├── page.tsx                # Redirect to /login
│   ├── (auth)/
│   │   ├── layout.tsx          # Auth pages layout
│   │   ├── login/page.tsx
│   │   ├── signup/page.tsx
│   │   └── forgot-password/page.tsx
│   └── (app)/
│       ├── layout.tsx          # Protected layout (AuthGuard + Header)
│       ├── documents/
│       │   ├── page.tsx        # Document list + upload
│       │   └── [id]/page.tsx   # Document detail
│       ├── chat/
│       │   ├── page.tsx        # New conversation
│       │   └── [id]/page.tsx   # Conversation view
│       ├── settings/page.tsx
│       └── states/page.tsx     # UI component showcase (dev)
├── components/
│   ├── layout/                 # Providers, AuthGuard, Header, ThemeToggle
│   ├── chat/                   # ChatComposer, MessageItem, ChatDetailContent
│   ├── documents/              # DocumentTable, UploadDropzone, DocumentsPageContent
│   └── states/                 # EmptyState, ErrorState, LoadingState
├── hooks/
│   ├── use-auth.ts             # Auth context + session management
│   └── use-toast.ts            # Toast notification wrapper
├── lib/
│   ├── api.ts                  # API client, token management, response mappers
│   └── pending-message.ts      # Cross-page message store for new chats
├── types/
│   └── index.ts                # TypeScript interfaces
└── test/                       # Vitest tests
```

## Pages & Routing

| Path | Component | Description |
|------|-----------|-------------|
| `/` | — | Redirects to `/login` |
| `/login` | LoginPage | Email + password form |
| `/signup` | SignupPage | Registration form |
| `/documents` | DocumentsPageContent | Upload dropzone, search, category filters, document table |
| `/documents/[id]` | DocumentDetailPage | View single document |
| `/chat` | NewChatContent | Empty state with message composer |
| `/chat/[id]` | ChatDetailContent | Conversation history + streaming messages |
| `/settings` | SettingsPage | User settings |

**Route Groups:**
- `(auth)` — Public pages (login, signup)
- `(app)` — Protected by `AuthGuard`, includes `Header` navigation

## Key Components

### Layout

**Providers** (`layout/providers.tsx`)
Wraps the app with:
1. `QueryClientProvider` — TanStack Query (30s stale time, no auto-refetch on focus)
2. `NextThemesProvider` — Class-based theming (system default)
3. `AuthProvider` — Session restoration on mount
4. `Toast.Provider` — HeroUI toast (top-right placement)

**AuthGuard** (`layout/auth-guard.tsx`)
- Checks `useAuth().isAuthenticated`
- Redirects to `/login` while loading or if unauthenticated
- Renders children when authenticated

**Header** (`layout/header.tsx`)
- Navigation links (Documents, Chat)
- User menu dropdown (Settings, Sign Out)
- Theme toggle

### Documents

**DocumentsPageContent** (`documents/documents-page-content.tsx`)
- Fetches documents via `useQuery({ queryKey: ["documents"] })`
- Polls every 3s while any document is `pending` or `processing`
- Search input filters by title, filename, or category
- Category filter chips (derived from loaded documents)
- Renders `UploadDropzone` and `DocumentTable`

**UploadDropzone** (`documents/upload-dropzone.tsx`)
- Drag-and-drop file selection (PDF, DOCX, MD)
- Category input with `datalist` suggestions from existing categories
- Sequential upload with per-file progress bars
- Shows upload/processing/done/error states per file

**DocumentTable** (`documents/document-table.tsx`)
- Desktop: Full table (Name, Category, File, Pages, Status, Uploaded, Actions)
- Mobile: Card layout with key info
- Action dropdown: Open, Delete
- Delete confirmation modal with hard-delete (immediate + permanent)

### Chat

**ChatDetailContent** (`chat/chat-detail-content.tsx`)
- Fetches history via `useQuery({ queryKey: ["conversation-history", chatId] })`
- Streams new messages via `useChat` with `DefaultChatTransport`
- Auto-sends pending message on first load (from new-chat flow)
- Auto-scrolls to latest message
- Handles 404 (conversation not found) with friendly UI

**MessageItem** (`chat/message-item.tsx`)
- Renders user messages (right-aligned, primary color) and assistant messages (left-aligned)
- Strips `[n]` citation markers from text
- Renders bold text (`**...**` → `<strong>`)
- Shows refusal badge when LLM couldn't answer from documents

**ChatComposer** (`chat/chat-composer.tsx`)
- Text input with send button
- Stop button during streaming
- Submit on Enter

**NewChatContent** (`chat/new-chat-content.tsx`)
- Empty state with description
- Composer at bottom
- On submit: creates conversation via API, navigates to `/chat/[id]`, stores message in `pendingMessage`

## API Client (`lib/api.ts`)

### Token Management

Access token stored as a module-level variable (never in localStorage). On 401 response:
1. Call `POST /api/auth/refresh` (refresh cookie sent automatically)
2. On 429: back off with `Retry-After` or exponential backoff (max 3 retries, 30s cap)
3. On success: update in-memory token, retry original request
4. On failure: clear token (session expired)

Single-flight pattern: concurrent 401s share the same refresh promise.

### Response Mappers

Backend returns snake_case; frontend uses camelCase. Mappers handle both formats for resilience:

```
mapUser:     user_id/userId → id, full_name/fullName → name
mapDocument: document_id → id, DocumentVersions/document_versions → activeVersion
mapMessage:  message_id → id, MessageCitations/message_citations → citations
```

### Exported Functions

| Function | Method | Endpoint |
|----------|--------|----------|
| `login(payload)` | POST | `/api/auth/login` |
| `signup(payload)` | POST | `/api/auth/signup` |
| `refresh()` | POST | `/api/auth/refresh` |
| `logout()` | POST | `/api/auth/logout` |
| `getMe()` | GET | `/api/me` |
| `getDocuments()` | GET | `/api/documents` |
| `getCategories()` | GET | `/api/categories` |
| `uploadDocument(file, onProgress, category?)` | POST | `/api/documents/upload` |
| `deleteDocument(documentId)` | POST | `/api/documents/delete` |
| `getConversations()` | GET | `/api/conversations` |
| `createConversation(title?)` | POST | `/api/chat/create` |
| `getConversationHistory(id)` | POST | `/api/chat/history` |
| `getChatStreamUrl()` | — | Returns `"/api/chat/message"` |

### Error Handling

`ApiError` class with `message`, `code`, and `status`. Friendly messages for known codes:

| Code | Message |
|------|---------|
| `RATE_LIMITED` | "Too many attempts. Try again in X minutes." |
| `UNAUTHORIZED` | "Invalid email or password." |
| `CONFLICT` | "An account with this email already exists." |

## Auth Hook (`hooks/use-auth.ts`)

```typescript
interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  signOut: () => Promise<void>;
}
```

**Lifecycle:**
1. Mount → call `refresh()` to restore session from cookie
2. Valid → set user, mark authenticated
3. Invalid → clear state, redirect via AuthGuard
4. Sign out → call API logout, clear client state

## Types (`types/index.ts`)

```typescript
// Auth
User { id, name, email, createdAt }
AuthResponse { accessToken, user }
LoginPayload { email, password }
SignupPayload { name, email, password }

// Documents
ProcessingStatus = "pending" | "processing" | "ready" | "failed"
DocumentVersion { id, versionNumber, fileName, mimeType, fileSizeBytes,
                  processingStatus, pageCount, isActive, createdAt }
Document { id, title, category, activeVersion, createdAt, updatedAt }
UploadProgress { fileName, progress, status, error? }

// Chat
MessageCitation { id, pageNumber, quotedSnippet }
ChatMessage { id, role, content, isRefusal, citations, createdAt }
Conversation { id, title, createdAt, updatedAt }
```

## Features Summary

| Feature | Implementation |
|---------|---------------|
| Document upload | react-dropzone + XHR progress + category tagging |
| Document polling | TanStack Query `refetchInterval` while processing |
| Category filtering | Client-side chips derived from document data |
| Search | Real-time client-side filter (title, filename, category) |
| Streaming chat | Vercel AI SDK `useChat` + SSE |
| Auth persistence | httpOnly cookie refresh on page load |
| Responsive layout | Tailwind breakpoints, mobile cards vs desktop table |
| Theme support | next-themes with system/light/dark |
| Toast notifications | HeroUI Toast for success/error feedback |
