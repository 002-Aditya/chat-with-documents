# Bugs Found and Fixed

This document lists every bug discovered during full-flow testing of the
ChatDocs application, how it was found, and how it was fixed.

---

## BUG-01: Chat contract mismatch (HIGH)

**How I found it:** Sent a message in the chat UI. The backend returned
`400 "message: Required"`. Checked the Network tab — the AI SDK sends
`{ messages: [{ role, parts }] }` but the server expected a flat
`{ message: string }`.

**What it means in simple terms:** The chat box and the server spoke
different languages, so every chat message was rejected.

**Fix:** Updated the zod schema in `backend/src/routes/chat.ts` to accept
both `message` (string) and `messages[]` (AI SDK format). A helper
`extractUserMessage()` pulls the text from the last user message's parts.
Added 6 contract tests with supertest.

---

## BUG-02: Bad credentials return 400 instead of 401

**How I found it:** Tried logging in with the wrong password. Got HTTP 400
instead of 401 — `BadRequestError` was thrown for invalid credentials.

**What it means:** The app says "you sent a bad request" when it should say
"wrong password". A 400 means the form is broken; a 401 means the user
typed the wrong credentials.

**Fix:** Changed `throw new BadRequestError(...)` to
`throw new UnauthorizedError(...)` in `backend/src/services/auth.ts`.
Updated `frontend/src/lib/api.ts` to parse the backend `{ error: { message, code } }`
shape into an `ApiError` class and show friendly text instead of
"Request failed (400)".

---

## BUG-03: Malformed JSON returns 500

**How I found it:** Sent `{bad json}` as the POST body with
`Content-Type: application/json`. Got a 500 Internal Server Error.

**What it means:** A garbled request crashes the server's error handling
instead of telling the client "your JSON is broken".

**Fix:** Added a body-parser error handler in `backend/src/server.ts` that
catches `SyntaxError` with `type === "entity.parse.failed"` and returns
`400 { error: { message: "Malformed JSON body", code: "INVALID_JSON" } }`.

---

## BUG-04: Logout doesn't clean up properly

**How I found it:** Code review. The logout callback cleared the token but
didn't handle a failed backend call. A failed refresh also left stale state.

**What it means:** If the backend is unreachable during logout, the user
stays "logged in" on the client even though they asked to sign out.

**Fix:** Wrapped `apiLogout()` in a try/catch — always clear `accessToken`
and `user` even if the backend call fails. Failed refresh now also clears
all client state.

---

## BUG-05: localStorage/sessionStorage usage for tokens

**How I found it:** Grep for `localStorage`/`sessionStorage` in the
frontend source. No current usage found, but legacy keys (`auth_token`,
`chat-docs-auth`, `user_id`) might still exist in existing browsers.

**What it means:** Tokens in localStorage are vulnerable to XSS. The design
says: access token in a module variable, refresh token in an httpOnly cookie.

**Fix:** Added a one-time cleanup in `AuthProvider` that removes the legacy
keys on mount. No new storage usage was introduced.

---

## BUG-06: Message text in the URL (?q=)

**How I found it:** Created a new chat — the URL changed to
`/chat/abc?q=Hello+world`. The user's question is visible in the address
bar and browser history.

**What it means:** Anyone looking at the URL bar or history can read what
the user asked.

**Fix:** Replaced the `?q=` pattern with a module-level store
(`frontend/src/lib/pending-message.ts`). `NewChatContent` calls
`setPendingMessage(text)` before navigating; `ChatDetailContent` calls
`consumePendingMessage()` on mount to send the initial message.

---

## BUG-07: New conversations don't appear in the sidebar

**How I found it:** Created a new chat. The sidebar still showed the old
list until a manual page refresh.

**What it means:** The user can't see or switch back to their new
conversation from the sidebar.

**Fix:** Switched the sidebar to TanStack Query with
`queryKey: ["conversations"]`. After creating a conversation,
`NewChatContent` calls `queryClient.invalidateQueries({ queryKey: ["conversations"] })`
which triggers an automatic refetch.

---

## BUG-08: No "not found" state for unknown conversation IDs

**How I found it:** Navigated to `/chat/00000000-0000-0000-0000-000000000000`.
Got a generic error or stale messages from a previous conversation.

**What it means:** A bad link shows confusing content instead of a clear
"this conversation doesn't exist" message.

**Fix:** `ChatDetailContent` checks if the error message contains
"not found" and shows a dedicated not-found UI with a link to start a new
chat. All message state resets when the `:id` param changes.

---

## BUG-09: Duplicate API calls on load

**How I found it:** Opened the Network tab with React StrictMode on.
`/api/documents` and `/api/conversations` were called twice on every mount.

**What it means:** Wasted bandwidth and double the database load. In
StrictMode, effects run twice to surface bugs.

**Fix:** Switched documents page, chat history, and sidebar to TanStack
Query which deduplicates concurrent requests and caches results.

---

## BUG-10: Rate limiter missing standard headers

**How I found it:** Triggered the rate limit by sending 31 rapid login
requests. Got a 429 but no `Retry-After` header or useful message.

**What it means:** The user (or their app) has no idea when they can try
again.

**Fix:** Configured `express-rate-limit` with `standardHeaders: "draft-7"`
and a custom `handler` that sets `Retry-After` and includes
`retryAfterSeconds` in the JSON body. The frontend parses this into
"Too many attempts. Try again in N minutes."

---

## BUG-11: Browser tooltips override field validation

**How I found it:** Entered "notanemail" in the email field and submitted.
The browser's built-in tooltip appeared instead of the app's inline error.

**What it means:** Two validation systems fight. The browser tooltip
doesn't match the app's design and can't be styled.

**Fix:** Added `noValidate` to both the login and signup `<form>` elements
so zod + react-hook-form handles all validation with styled `<FieldError>`
components.

---

## BUG-12: Document actions invisible on mobile

**How I found it:** Opened the documents page at 375 px width. The table
switches to cards, but the cards had no delete or actions menu.

**What it means:** Mobile users can't delete documents.

**Fix:** Added a kebab (three-dot) `<Dropdown>` menu to each mobile card
with Open and Delete actions, matching the desktop table's functionality.

---

## BUG-13: Missing security headers

**How I found it:** Checked response headers with `curl -I`. No CSP,
X-Frame-Options, or X-Content-Type-Options present.

**What it means:** The app is vulnerable to clickjacking, MIME sniffing,
and has no Content Security Policy.

**Fix:** Backend: added `helmet` with CSP (frame-ancestors 'none'),
X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy,
and HSTS (production only). Frontend: added matching headers via
`next.config.ts headers()`.

---

## Not Fixed (Intentional)

**BUG-14:** `POST /api/documents/delete` uses the `:action` route pattern
instead of `DELETE /api/documents/:id`. This is intentional — the app keeps
the API surface to 4 route files using the `:action` convention.

**BUG-15:** Production deploy should use `next build && next start`. Noted
in the README deploy section.

---

## BUG-16: Streamed chat answer doesn't appear live (MEDIUM)

**How I found it:** Sent a message in the chat UI. The streaming response
never appeared — the assistant message was blank. Inspected the Network tab
and saw the backend was sending `0:"text"\n` (the old Vercel AI SDK data
stream format) while the frontend's `DefaultChatTransport` expects the
UI Message Stream v1 protocol (`data: {"type":"text-delta",...}\n\n` SSE).

**What it means:** Chat appears completely broken — users type a question
and get nothing back, even though the LLM is generating an answer.

**Fix:** Rewrote `backend/src/services/chat.ts` streaming output to use the
UI Message Stream v1 SSE protocol. Each response sends: `start` →
`start-step` → `text-start` → `text-delta` (per token) → `text-end` →
`finish-step` → `finish`. Added headers `Content-Type: text/event-stream`
and `X-Vercel-AI-UI-Message-Stream: v1`.

---

## BUG-17: Refresh token reuse detection too aggressive (MEDIUM)

**How I found it:** Opened the app in two tabs. Both tabs tried to refresh
the access token at the same time. The second request found a revoked token
and nuked all sessions — logging the user out everywhere.

**What it means:** Normal browser behavior (multiple tabs, page reload
during a refresh) can lock users out of their account.

**Fix:** Added a 30-second grace window in `backend/src/services/auth.ts`.
When a revoked token is reused within 30 seconds and has a `replaced_by_token_id`,
the server returns a fresh access token instead of revoking the entire chain.
Outside the grace window, reuse still triggers full revocation for security.

---

## BUG-18: Document status stuck on "Processing" (LOW)

**How I found it:** Uploaded a document and watched the documents page.
The status stayed on "Processing" until a manual page refresh, even
though the backend had finished processing.

**What it means:** Users think their upload is stuck when it's actually done.

**Fix:** Added `refetchInterval` to the TanStack Query in
`frontend/src/components/documents/documents-page-content.tsx`. When any
document has `processingStatus` of "pending" or "processing", the query
polls every 3 seconds. Polling stops automatically when all documents
are done.

---

## BUG-19: Slow not-found state for unknown conversations (LOW)

**How I found it:** Navigated to a non-existent conversation ID. TanStack
Query retried the 404 response twice before showing the not-found state,
adding several seconds of unnecessary loading.

**What it means:** A simple "conversation not found" takes 5+ seconds
to appear instead of being instant.

**Fix:** Added a custom `retry` function to the conversation history
query in `frontend/src/components/chat/chat-detail-content.tsx` that
returns `false` when the error is an `ApiError` with status 404. Other
errors still retry up to 2 times.

---

## BUG-20: CSP allows unsafe-inline and unsafe-eval in production (LOW)

**How I found it:** Inspected the Content-Security-Policy header in
production mode. `script-src` included `'unsafe-inline'` and
`'unsafe-eval'`, which weaken XSS protections significantly.

**What it means:** An attacker who can inject HTML could execute
inline scripts even with CSP enabled.

**Fix:** Updated `frontend/next.config.ts` to only add `'unsafe-inline'`
and `'unsafe-eval'` to `script-src` in development mode. Production
builds use `script-src 'self'` only. `style-src 'unsafe-inline'` is
kept because Next.js and HeroUI inject runtime styles.

---

## Empty conversations linger in history (Observation)

**How I found it:** A chat whose first message failed (e.g. due to BUG-16)
still appeared in the sidebar with no messages. The conversation record
was created before the message was sent.

**What it means:** Users see ghost conversations they can't do anything with.

**Fix:** Modified the GET `/api/conversations` query in
`backend/src/routes/resource.ts` to filter out conversations that have
zero messages using a `WHERE EXISTS (SELECT 1 FROM chat.messages ...)` subquery.

---

## BUG-21: Document delete modal hangs page and never opens (HIGH)

**How I found it:** Clicked Delete in the document actions menu on the
documents page. No confirmation dialog appeared, the page became
unresponsive, and no delete request was sent. Inspecting `@heroui/react`'s
`Modal` implementation showed `<Modal.Backdrop />` was rendered as a
self-closing sibling before `<Modal.Container>` in
`frontend/src/components/documents/document-table.tsx`.

**What it means:** `<Modal.Backdrop />` mounted an empty full-screen
`ModalOverlay` (`fixed inset-0`) while `<Modal.Container>` created a
second unstyled `ModalOverlay` outside it and marked the rest of
`document.body`—including the fixed backdrop—as `inert`. Users could not
see the dialog, dismiss the backdrop, or delete any documents.

**Fix:** Nested `<Modal.Container>` inside `<Modal.Backdrop>` in
`frontend/src/components/documents/document-table.tsx`, switched modal open
state to controlled `isOpen`/`onOpenChange` (guarding close while
`deleting` and clearing `deleteId` on close), and set
`isDismissable={!deleting}`. Added unit tests in
`frontend/src/test/document-table.test.tsx`.
