// ── Auth ──────────────────────────────────────────────────────
export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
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
export type DocumentStatus = "processing" | "ready" | "failed";
export type DocumentCategory =
  | "policy"
  | "employee"
  | "inventory"
  | "finance"
  | "legal"
  | "technical"
  | "other";

export interface DocumentVersion {
  id: string;
  version: number;
  fileName: string;
  pages: number;
  uploadedAt: string;
  isActive: boolean;
}

export interface Document {
  id: string;
  name: string;
  fileName: string;
  category: DocumentCategory;
  status: DocumentStatus;
  pages: number;
  version: number;
  summary?: string;
  suggestedQuestions?: string[];
  versions: DocumentVersion[];
  uploadedAt: string;
  updatedAt: string;
}

export interface UploadProgress {
  fileName: string;
  progress: number;
  status: "uploading" | "processing" | "done" | "error";
  error?: string;
}

// ── Chat ─────────────────────────────────────────────────────
export interface Citation {
  id: number;
  documentId: string;
  documentName: string;
  page: number;
  quote: string;
  isDeleted?: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  searchedFiles?: string[];
  isNotFound?: boolean;
  createdAt: string;
}

export interface Chat {
  id: string;
  title: string;
  documentScope: string[] | "all";
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

// ── API ──────────────────────────────────────────────────────
export interface ApiError {
  message: string;
  code?: string;
  status?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}
