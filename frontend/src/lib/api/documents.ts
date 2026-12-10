import type { Document, DocumentCategory, UploadProgress } from "@/types";
import { mockDocuments } from "./mock-data";

const useMocks = process.env.NEXT_PUBLIC_USE_MOCKS === "true";
const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";

function delay(ms: number = Math.random() * 800 + 200): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export async function getDocuments(params?: {
  search?: string;
  category?: DocumentCategory;
  mock?: string;
}): Promise<Document[]> {
  if (useMocks) {
    await delay();
    if (params?.mock === "error") throw new Error("Failed to load documents");
    if (params?.mock === "empty") return [];

    let docs = [...mockDocuments];
    if (params?.search) {
      const q = params.search.toLowerCase();
      docs = docs.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.fileName.toLowerCase().includes(q)
      );
    }
    if (params?.category) {
      docs = docs.filter((d) => d.category === params.category);
    }
    return docs;
  }

  const qs = new URLSearchParams();
  if (params?.search) qs.set("search", params.search);
  if (params?.category) qs.set("category", params.category);
  const resp = await fetch(`${apiUrl}/api/documents?${qs}`);
  if (!resp.ok) throw new Error("Failed to load documents");
  return resp.json();
}

export async function getDocument(
  id: string,
  mock?: string
): Promise<Document> {
  if (useMocks) {
    await delay();
    if (mock === "error") throw new Error("Failed to load document");
    const doc = mockDocuments.find((d) => d.id === id);
    if (!doc) throw new Error("Document not found");
    return doc;
  }
  const resp = await fetch(`${apiUrl}/api/documents/${id}`);
  if (!resp.ok) throw new Error("Failed to load document");
  return resp.json();
}

export async function uploadDocuments(
  files: File[],
  onProgress: (updates: UploadProgress[]) => void
): Promise<Document[]> {
  if (useMocks) {
    const progresses: UploadProgress[] = files.map((f) => ({
      fileName: f.name,
      progress: 0,
      status: "uploading" as const,
    }));

    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = [
      "application/pdf",
      "text/plain",
    ];

    // Validate files
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > maxSize) {
        progresses[i] = {
          fileName: file.name,
          progress: 0,
          status: "error",
          error: "File exceeds 10MB limit",
        };
      } else if (!allowedTypes.includes(file.type)) {
        progresses[i] = {
          fileName: file.name,
          progress: 0,
          status: "error",
          error: "Unsupported file type. Only PDF and TXT are allowed.",
        };
      }
    }
    onProgress([...progresses]);

    // Simulate upload progress for valid files
    for (let pct = 20; pct <= 100; pct += 20) {
      await delay(300);
      for (let i = 0; i < progresses.length; i++) {
        if (progresses[i].status === "uploading") {
          progresses[i] = { ...progresses[i], progress: pct };
        }
      }
      onProgress([...progresses]);
    }

    // Simulate processing
    for (let i = 0; i < progresses.length; i++) {
      if (progresses[i].status === "uploading") {
        progresses[i] = { ...progresses[i], status: "processing" };
      }
    }
    onProgress([...progresses]);
    await delay(800);

    // Final state
    const results: Document[] = [];
    for (let i = 0; i < progresses.length; i++) {
      if (progresses[i].status === "processing") {
        progresses[i] = { ...progresses[i], status: "done", progress: 100 };
        results.push({
          id: `doc_new_${Date.now()}_${i}`,
          name: files[i].name.replace(/\.[^.]+$/, ""),
          fileName: files[i].name,
          category: "other",
          status: "processing",
          pages: Math.floor(Math.random() * 30) + 5,
          version: 1,
          versions: [
            {
              id: `ver_new_${Date.now()}_${i}`,
              version: 1,
              fileName: files[i].name,
              pages: Math.floor(Math.random() * 30) + 5,
              uploadedAt: new Date().toISOString(),
              isActive: true,
            },
          ],
          uploadedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    }
    onProgress([...progresses]);
    return results;
  }

  const formData = new FormData();
  files.forEach((f) => formData.append("files", f));
  const resp = await fetch(`${apiUrl}/api/documents/upload`, {
    method: "POST",
    body: formData,
  });
  if (!resp.ok) throw new Error("Upload failed");
  return resp.json();
}

export async function deleteDocument(id: string): Promise<void> {
  if (useMocks) {
    await delay();
    return;
  }
  const resp = await fetch(`${apiUrl}/api/documents/${id}`, {
    method: "DELETE",
  });
  if (!resp.ok) throw new Error("Failed to delete document");
}

export async function uploadNewVersion(
  id: string,
  file: File,
  onProgress: (p: UploadProgress) => void
): Promise<Document> {
  if (useMocks) {
    for (let pct = 0; pct <= 100; pct += 25) {
      await delay(200);
      onProgress({ fileName: file.name, progress: pct, status: "uploading" });
    }
    onProgress({ fileName: file.name, progress: 100, status: "done" });
    const original = mockDocuments.find((d) => d.id === id) || mockDocuments[0];
    return {
      ...original,
      version: original.version + 1,
      fileName: file.name,
      updatedAt: new Date().toISOString(),
    };
  }
  const formData = new FormData();
  formData.append("file", file);
  const resp = await fetch(`${apiUrl}/api/documents/${id}/version`, {
    method: "POST",
    body: formData,
  });
  if (!resp.ok) throw new Error("Failed to upload new version");
  return resp.json();
}

export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const ALLOWED_FILE_TYPES = ["application/pdf", "text/plain"];
export const ALLOWED_EXTENSIONS = [".pdf", ".txt"];
