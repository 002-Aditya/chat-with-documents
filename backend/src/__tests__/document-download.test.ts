import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";
import { Readable } from "node:stream";

const mockDocFindOne = vi.fn();
const mockVersionFindOne = vi.fn();
const mockGetObject = vi.fn();

vi.mock("../middleware/authenticate.js", () => ({
  authenticate: (
    req: express.Request,
    _res: express.Response,
    next: express.NextFunction
  ) => {
    req.auth = { userId: "user-1", email: "user@example.com" };
    next();
  },
}));

vi.mock("../models/index.js", () => ({
  Document: {
    findOne: (...args: unknown[]) => mockDocFindOne(...args),
  },
  DocumentVersion: {
    findOne: (...args: unknown[]) => mockVersionFindOne(...args),
    findByPk: vi.fn(),
  },
}));

vi.mock("../services/storage.js", () => ({
  deleteObject: vi.fn(),
  getObject: (...args: unknown[]) => mockGetObject(...args),
}));

vi.mock("../services/ingestion.js", () => ({
  processUpload: vi.fn(),
  MAX_FILE_SIZE: 10 * 1024 * 1024,
}));

vi.mock("../services/document-delete.js", () => ({
  hardDeleteDocument: vi.fn(),
}));

import documentsRouter from "../routes/documents.js";
import { errorHandler } from "../middleware/error-handler.js";

const app = express();
app.use(express.json());
app.use("/api/documents", documentsRouter);
app.use(errorHandler);

const DOC_ID = "11111111-1111-4111-8111-111111111111";

describe("POST /api/documents/download", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("streams the active document file with Content-Disposition attachment", async () => {
    mockDocFindOne.mockResolvedValue({
      document_id: DOC_ID,
      current_version_id: "ver-1",
    });
    mockVersionFindOne.mockResolvedValue({
      document_version_id: "ver-1",
      storage_key: "user-1/report.pdf",
      original_file_name: "Quarterly Report.pdf",
      mime_type: "application/pdf",
    });
    mockGetObject.mockResolvedValue(Readable.from([Buffer.from("%PDF-1.4 mock")]));

    const res = await request(app)
      .post("/api/documents/download")
      .send({ document_id: DOC_ID });

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("application/pdf");
    expect(res.headers["content-disposition"]).toContain("attachment");
    expect(res.headers["content-disposition"]).toContain("Quarterly Report.pdf");
    expect(res.body.toString()).toBe("%PDF-1.4 mock");
  });

  it("returns 404 when document is missing or unowned", async () => {
    mockDocFindOne.mockResolvedValue(null);

    const res = await request(app)
      .post("/api/documents/download")
      .send({ document_id: DOC_ID });

    expect(res.status).toBe(404);
  });

  it("returns 404 when the file does not exist in storage", async () => {
    mockDocFindOne.mockResolvedValue({
      document_id: DOC_ID,
      current_version_id: "ver-1",
    });
    mockVersionFindOne.mockResolvedValue({
      document_version_id: "ver-1",
      storage_key: "user-1/missing.pdf",
      original_file_name: "missing.pdf",
      mime_type: "application/pdf",
    });
    const enoent = Object.assign(new Error("ENOENT"), { code: "ENOENT" });
    mockGetObject.mockRejectedValue(enoent);

    const res = await request(app)
      .post("/api/documents/download")
      .send({ document_id: DOC_ID });

    expect(res.status).toBe(404);
  });
});
