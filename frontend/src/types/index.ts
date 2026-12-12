// ── Auth ──────────────────────────────────────────────────────
export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
}

// ── Documents ────────────────────────────────────────────────
export type ProcessingStatus = "pending" | "processing" | "ready" | "failed";

export interface DocumentVersion {
  id: string;
  versionNumber: number;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  processingStatus: ProcessingStatus;
  pageCount: number | null;
  isActive: boolean;
  createdAt: string;
}

export interface Document {
  id: string;
  title: string;
  category: string | null;
  activeVersion: DocumentVersion | null;
  createdAt: string;
  updatedAt: string;
}

export interface UploadProgress {
  fileName: string;
  progress: number;
  status: "uploading" | "processing" | "done" | "error";
  error?: string;
}

// ── Chat ─────────────────────────────────────────────────────
export interface MessageCitation {
  id: string;
  pageNumber: number;
  quotedSnippet: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  isRefusal: boolean;
  citations: MessageCitation[];
  createdAt: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

// ── API ──────────────────────────────────────────────────────
export interface ApiError {
  message: string;
  code?: string;
  status?: number;
}
