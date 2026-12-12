import type {
  User,
  AuthResponse,
  LoginPayload,
  SignupPayload,
  Document,
  DocumentVersion,
  Conversation,
  ChatMessage,
  MessageCitation,
  UploadProgress,
} from "@/types";

// ── In-memory access token ───────────────────────────────────
let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null) {
  accessToken = token;
}

// ── Single-flight refresh with 429 backoff ───────────────────
let refreshPromise: Promise<AuthResponse | null> | null = null;

const MAX_REFRESH_RETRIES = 3;
const BACKOFF_BASE_MS = 1000;
const BACKOFF_CAP_MS = 30_000;

async function doRefresh(attempt: number): Promise<AuthResponse | null> {
  const res = await fetch("/api/auth/refresh", {
    method: "POST",
    credentials: "include",
  });

  if (res.ok) {
    const data = await res.json();
    const authResponse = mapAuthResponse(data);
    accessToken = authResponse.accessToken;
    return authResponse;
  }

  // 429 — rate limited. Back off and retry; do NOT clear the session.
  if (res.status === 429 && attempt < MAX_REFRESH_RETRIES) {
    const retryAfter = res.headers.get("Retry-After");
    let waitMs: number;
    if (retryAfter && !Number.isNaN(Number(retryAfter))) {
      waitMs = Math.min(Number(retryAfter) * 1000, BACKOFF_CAP_MS);
    } else {
      waitMs = Math.min(BACKOFF_BASE_MS * 2 ** attempt, BACKOFF_CAP_MS);
    }
    await new Promise((r) => setTimeout(r, waitMs));
    return doRefresh(attempt + 1);
  }

  // 401 or other non-recoverable error — session is truly gone
  accessToken = null;
  return null;
}

async function refreshAccessToken(): Promise<AuthResponse | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = doRefresh(0).catch(() => {
    accessToken = null;
    return null;
  }).finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

// ── Authenticated fetch wrapper ──────────────────────────────
async function apiFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(options.headers);
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  if (
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  let res = await fetch(url, { ...options, headers, credentials: "include" });

  if (res.status === 401 && accessToken) {
    const refreshResult = await refreshAccessToken();
    if (refreshResult) {
      headers.set("Authorization", `Bearer ${refreshResult.accessToken}`);
      res = await fetch(url, { ...options, headers, credentials: "include" });
    }
  }

  return res;
}

/**
 * Fetch wrapper with Bearer token injection and automatic 401 token refresh
 * for streaming endpoints (such as DefaultChatTransport) that bypass apiJson.
 */
export function authorizedFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  return apiFetch(typeof input === "string" ? input : input.toString(), init);
}

const FRIENDLY_CODES: Record<string, string> = {
  RATE_LIMITED: "Too many attempts. Please try again later.",
  UNAUTHORIZED: "Invalid email or password.",
  CONFLICT: "An account with this email already exists.",
};

export class ApiError extends Error {
  constructor(
    message: string,
    public code: string | undefined,
    public status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function apiJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await apiFetch(url, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    // Backend returns { error: { message, code } }
    const serverMsg = body?.error?.message ?? body?.message;
    const code = body?.error?.code as string | undefined;
    let friendly = code ? FRIENDLY_CODES[code] : undefined;
    // For rate limiting, include the wait time
    if (code === "RATE_LIMITED" && body?.error?.retryAfterSeconds) {
      const mins = Math.ceil(body.error.retryAfterSeconds / 60);
      friendly = `Too many attempts. Try again in ${mins} minute${mins === 1 ? "" : "s"}.`;
    }
    throw new ApiError(friendly ?? serverMsg ?? "Something went wrong", code, res.status);
  }
  return res.json();
}

// ── Response mappers (snake_case → camelCase) ────────────────
/* eslint-disable @typescript-eslint/no-explicit-any */

function mapUser(raw: any): User {
  return {
    id: raw.user_id ?? raw.userId,
    name: raw.full_name ?? raw.fullName,
    email: raw.email,
    createdAt: raw.created_at ?? raw.createdAt ?? new Date().toISOString(),
  };
}

function mapAuthResponse(raw: any): AuthResponse {
  return {
    accessToken: raw.accessToken,
    user: mapUser(raw.user),
  };
}

function mapDocumentVersion(raw: any): DocumentVersion {
  return {
    id: raw.document_version_id,
    versionNumber: raw.version_number,
    fileName: raw.original_file_name,
    mimeType: raw.mime_type,
    fileSizeBytes: raw.file_size_bytes,
    processingStatus: raw.processing_status,
    pageCount: raw.page_count,
    isActive: raw.is_active,
    createdAt: raw.created_at,
  };
}

function mapDocument(raw: any): Document {
  const versions: any[] = raw.DocumentVersions || raw.document_versions || [];
  const activeVersion = versions.length > 0 ? mapDocumentVersion(versions[0]) : null;
  return {
    id: raw.document_id,
    title: raw.title,
    category: raw.category ?? null,
    activeVersion,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
  };
}

function mapConversation(raw: any): Conversation {
  return {
    id: raw.conversation_id,
    title: raw.title,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
  };
}

function mapCitation(raw: any): MessageCitation {
  return {
    id: raw.message_citation_id,
    pageNumber: raw.page_number,
    quotedSnippet: raw.quoted_snippet,
  };
}

function mapMessage(raw: any): ChatMessage {
  const citations: any[] = raw.MessageCitations || raw.message_citations || [];
  return {
    id: raw.message_id,
    role: raw.role,
    content: raw.content,
    isRefusal: raw.is_refusal ?? false,
    citations: citations.map(mapCitation),
    createdAt: raw.created_at,
  };
}

/* eslint-enable @typescript-eslint/no-explicit-any */

// ── Auth API ─────────────────────────────────────────────────
export async function login(payload: LoginPayload): Promise<AuthResponse> {
  const data = await apiJson<any>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const result = mapAuthResponse(data);
  accessToken = result.accessToken;
  return result;
}

export async function signup(payload: SignupPayload): Promise<AuthResponse> {
  const data = await apiJson<any>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify({
      fullName: payload.name,
      email: payload.email,
      password: payload.password,
    }),
  });
  const result = mapAuthResponse(data);
  accessToken = result.accessToken;
  return result;
}

export async function refresh(): Promise<AuthResponse | null> {
  return refreshAccessToken();
}

export async function logout(): Promise<void> {
  try {
    await apiFetch("/api/auth/logout", { method: "POST" });
  } finally {
    accessToken = null;
  }
}

export async function sendOtp(email: string): Promise<{ expirySeconds: number }> {
  return apiJson("/api/auth/send-otp", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(email: string, otp: string, newPassword: string): Promise<void> {
  await apiJson("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ email, otp, newPassword }),
  });
  accessToken = null;
}

export async function getMe(): Promise<User> {
  const data = await apiJson<any>("/api/me");
  return mapUser(data.user);
}

// ── Documents API ────────────────────────────────────────────
export async function getDocuments(): Promise<Document[]> {
  const data = await apiJson<any>("/api/documents");
  return (data.documents || []).map(mapDocument);
}

export async function getCategories(): Promise<string[]> {
  const data = await apiJson<any>("/api/categories");
  return data.categories || [];
}

export async function uploadDocument(
  file: File,
  onProgress: (update: UploadProgress) => void,
  category?: string
): Promise<{ documentId: string }> {
  const progress: UploadProgress = {
    fileName: file.name,
    progress: 0,
    status: "uploading",
  };
  onProgress({ ...progress });

  const formData = new FormData();
  formData.append("file", file);
  if (category) {
    formData.append("category", category);
  }

  // Use XMLHttpRequest for upload progress
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/documents/upload");
    if (accessToken) {
      xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);
    }
    xhr.withCredentials = true;

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        progress.progress = Math.round((e.loaded / e.total) * 100);
        onProgress({ ...progress });
      }
    };

    xhr.onload = () => {
      if (xhr.status === 201 || xhr.status === 200) {
        progress.status = "processing";
        progress.progress = 100;
        onProgress({ ...progress });

        const data = JSON.parse(xhr.responseText);
        progress.status = "done";
        onProgress({ ...progress });
        resolve({ documentId: data.document.document_id });
      } else if (xhr.status === 401) {
        // Try refresh and retry
        refreshAccessToken().then((refreshResult) => {
          if (!refreshResult) {
            progress.status = "error";
            progress.error = "Authentication expired";
            onProgress({ ...progress });
            reject(new Error("Authentication expired"));
            return;
          }
          // Retry with new token
          const retryXhr = new XMLHttpRequest();
          retryXhr.open("POST", "/api/documents/upload");
          retryXhr.setRequestHeader(
            "Authorization",
            `Bearer ${refreshResult.accessToken}`
          );
          retryXhr.withCredentials = true;
          retryXhr.onload = () => {
            if (retryXhr.status === 201 || retryXhr.status === 200) {
              progress.status = "done";
              progress.progress = 100;
              onProgress({ ...progress });
              const data = JSON.parse(retryXhr.responseText);
              resolve({ documentId: data.document.document_id });
            } else {
              progress.status = "error";
              progress.error = "Upload failed";
              onProgress({ ...progress });
              reject(new Error("Upload failed"));
            }
          };
          retryXhr.onerror = () => {
            progress.status = "error";
            progress.error = "Network error";
            onProgress({ ...progress });
            reject(new Error("Network error"));
          };
          retryXhr.send(formData);
        });
      } else {
        let msg = "Upload failed";
        try {
          msg = JSON.parse(xhr.responseText).message || msg;
        } catch { /* ignore */ }
        progress.status = "error";
        progress.error = msg;
        onProgress({ ...progress });
        reject(new Error(msg));
      }
    };

    xhr.onerror = () => {
      progress.status = "error";
      progress.error = "Network error";
      onProgress({ ...progress });
      reject(new Error("Network error"));
    };

    xhr.send(formData);
  });
}

export async function deleteDocument(documentId: string): Promise<void> {
  await apiJson("/api/documents/delete", {
    method: "POST",
    body: JSON.stringify({ document_id: documentId }),
  });
}

function extractDownloadFilename(
  contentDisposition: string | null,
  fallback: string
): string {
  if (!contentDisposition) return fallback;
  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return utf8Match[1].trim();
    }
  }
  const plainMatch = contentDisposition.match(/filename="([^"]+)"/i);
  return plainMatch?.[1]?.trim() || fallback;
}

export async function downloadDocument(
  documentId: string,
  fallbackFileName = "document"
): Promise<void> {
  const res = await apiFetch("/api/documents/download", {
    method: "POST",
    body: JSON.stringify({ document_id: documentId }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = body?.error?.message ?? body?.message ?? "Failed to download document";
    throw new ApiError(msg, body?.error?.code, res.status);
  }

  const blob = await res.blob();
  const filename = extractDownloadFilename(
    res.headers.get("content-disposition"),
    fallbackFileName
  );

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}

export async function updateDocumentCategory(
  documentId: string,
  category: string | null
): Promise<{ documentId: string; category: string | null }> {
  const data = await apiJson<{
    document: { document_id: string; category: string | null };
  }>("/api/documents/category", {
    method: "POST",
    body: JSON.stringify({ document_id: documentId, category }),
  });
  return {
    documentId: data.document.document_id,
    category: data.document.category,
  };
}

// ── Chat API ─────────────────────────────────────────────────
export async function getConversations(): Promise<Conversation[]> {
  const data = await apiJson<any>("/api/conversations");
  return (data.conversations || []).map(mapConversation);
}

export async function createConversation(
  title?: string
): Promise<Conversation> {
  const data = await apiJson<any>("/api/chat/create", {
    method: "POST",
    body: JSON.stringify({ title }),
  });
  return mapConversation(data.conversation);
}

export async function getConversationHistory(
  conversationId: string
): Promise<{ conversation: Conversation; messages: ChatMessage[] }> {
  const data = await apiJson<any>("/api/chat/history", {
    method: "POST",
    body: JSON.stringify({ conversation_id: conversationId }),
  });
  return {
    conversation: mapConversation(data.conversation),
    messages: (data.messages || []).map(mapMessage),
  };
}

export function getChatStreamUrl(): string {
  return "/api/chat/message";
}

export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/markdown",
];
export const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".md"];

export function validateUploadFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  const hasAllowedExtension = ALLOWED_EXTENSIONS.some((ext) =>
    lower.endsWith(ext)
  );
  if (!hasAllowedExtension) {
    return `"${file.name}" is unsupported. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`;
  }
  if (file.size > MAX_FILE_SIZE) {
    return `"${file.name}" exceeds the 10 MB limit`;
  }
  return null;
}
