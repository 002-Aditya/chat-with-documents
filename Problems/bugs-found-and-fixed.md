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
