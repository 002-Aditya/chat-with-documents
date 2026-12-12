import crypto from "node:crypto";
import { Buffer } from "node:buffer";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import { sequelize } from "../config/database.js";
import { Document, DocumentVersion, DocumentChunk, EMBEDDING_DIM } from "../models/index.js";
import { buildStorageKey, putObject } from "./storage.js";
import { embed } from "./embedding.js";
import { BadRequestError } from "../utils/errors.js";

const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "text/markdown",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const CHUNK_SIZE = 500; // tokens (approximate by words)
const CHUNK_OVERLAP = 50;

interface ParsedPage {
  pageNumber: number;
  content: string;
  isTable: boolean;
}

function approximateTokenCount(text: string): number {
  return Math.ceil(text.split(/\s+/).length * 1.3);
}

async function parsePdf(buffer: Buffer): Promise<ParsedPage[]> {
  const data = await pdfParse(buffer);
  const pages: ParsedPage[] = [];

  // pdf-parse returns all text; we split by page via the numpages info
  // For simplicity, split by form feeds or divide evenly
  const rawPages = data.text.split(/\f/);

  for (let i = 0; i < rawPages.length; i++) {
    const text = rawPages[i].trim();
    if (!text) continue;

    // Simple table detection: lines with multiple consecutive pipe chars or tab-separated columns
    const lines = text.split("\n");
    let tableBuffer: string[] = [];
    let textBuffer: string[] = [];

    for (const line of lines) {
      const isTableLine = (line.includes("|") && line.split("|").length >= 3) ||
        (line.includes("\t") && line.split("\t").length >= 3);

      if (isTableLine) {
        // Flush text buffer
        if (textBuffer.length > 0) {
          pages.push({ pageNumber: i + 1, content: textBuffer.join("\n"), isTable: false });
          textBuffer = [];
        }
        tableBuffer.push(line);
      } else {
        // Flush table buffer
        if (tableBuffer.length > 0) {
          pages.push({ pageNumber: i + 1, content: tableBuffer.join("\n"), isTable: true });
          tableBuffer = [];
        }
        textBuffer.push(line);
      }
    }

    if (textBuffer.length > 0) {
      pages.push({ pageNumber: i + 1, content: textBuffer.join("\n"), isTable: false });
    }
    if (tableBuffer.length > 0) {
      pages.push({ pageNumber: i + 1, content: tableBuffer.join("\n"), isTable: true });
    }
  }

  return pages;
}

function parsePlainText(buffer: Buffer, fileName: string): ParsedPage[] {
  const text = buffer.toString("utf-8").trim();
  if (!text) return [];
  return [{ pageNumber: 1, content: text, isTable: false }];
}

async function parseDocx(buffer: Buffer): Promise<ParsedPage[]> {
  const result = await mammoth.extractRawText({ buffer });
  const text = result.value.trim();
  if (!text) return [];
  return [{ pageNumber: 1, content: text, isTable: false }];
}

function chunkPages(pages: ParsedPage[]): Array<{ content: string; pageNumber: number; isTable: boolean }> {
  const chunks: Array<{ content: string; pageNumber: number; isTable: boolean }> = [];

  for (const page of pages) {
    // Tables are kept as single chunks
    if (page.isTable) {
      chunks.push({ content: page.content, pageNumber: page.pageNumber, isTable: true });
      continue;
    }

    const words = page.content.split(/\s+/);
    if (words.length <= CHUNK_SIZE) {
      chunks.push({ content: page.content, pageNumber: page.pageNumber, isTable: false });
      continue;
    }

    // Sliding window
    for (let i = 0; i < words.length; i += CHUNK_SIZE - CHUNK_OVERLAP) {
      const slice = words.slice(i, i + CHUNK_SIZE);
      if (slice.length < 20) continue; // skip tiny trailing chunks
      chunks.push({
        content: slice.join(" "),
        pageNumber: page.pageNumber,
        isTable: false,
      });
    }
  }

  return chunks;
}

export async function processUpload(
  userId: string,
  file: Express.Multer.File,
  category?: string
): Promise<{ document: Document; version: DocumentVersion }> {
  const { originalname, mimetype, buffer, size } = file;

  if (!ALLOWED_MIME_TYPES.includes(mimetype)) {
    throw new BadRequestError(`Unsupported file type: ${mimetype}`);
  }
  if (size > MAX_FILE_SIZE) {
    throw new BadRequestError("File exceeds 10 MB limit");
  }

  const checksum = crypto.createHash("sha256").update(buffer).digest("hex");
  const title = originalname.replace(/\.[^.]+$/, "");

  // Check if a document with the same title already exists for this user
  let doc = await Document.findOne({
    where: { user_id: userId, title },
  });

  const transaction = await sequelize.transaction();

  try {
    if (!doc) {
      doc = await Document.create({ user_id: userId, title, category: category || null }, { transaction });
    } else if (category && doc.category !== category) {
      doc.category = category;
      await doc.save({ transaction });
    }

    // Determine version number
    const lastVersion = await DocumentVersion.findOne({
      where: { document_id: doc.document_id },
      order: [["version_number", "DESC"]],
      transaction,
    });
    const versionNumber = lastVersion ? lastVersion.version_number + 1 : 1;

    // Deactivate previous active version
    if (lastVersion?.is_active) {
      await DocumentVersion.update(
        { is_active: false },
        { where: { document_id: doc.document_id, is_active: true }, transaction }
      );
    }

    // Create version record
    const version = await DocumentVersion.create(
      {
        document_id: doc.document_id,
        version_number: versionNumber,
        original_file_name: originalname,
        mime_type: mimetype,
        file_size_bytes: size,
        storage_key: "", // set after upload
        checksum_sha256: checksum,
        processing_status: "pending",
        is_active: true,
      },
      { transaction }
    );

    // Upload to R2 — key is {userId}/{fileName}
    const storageKey = buildStorageKey(userId, originalname);
    await putObject(storageKey, buffer, mimetype);

    version.storage_key = storageKey;
    await version.save({ transaction });

    doc.current_version_id = version.document_version_id;
    await doc.save({ transaction });

    await transaction.commit();

    // Start async ingestion (don't await — the client gets an immediate response)
    ingestVersion(userId, doc.document_id, version.document_version_id, buffer, mimetype, originalname).catch(
      (err) => console.error("Ingestion failed:", err)
    );

    return { document: doc, version };
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

async function ingestVersion(
  userId: string,
  documentId: string,
  versionId: string,
  buffer: Buffer,
  mimeType: string,
  fileName: string
): Promise<void> {
  try {
    await DocumentVersion.update(
      { processing_status: "processing" },
      { where: { document_version_id: versionId } }
    );

    // Parse
    let pages: ParsedPage[];
    if (mimeType === "application/pdf") {
      pages = await parsePdf(buffer);
    } else if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      pages = await parseDocx(buffer);
    } else {
      pages = parsePlainText(buffer, fileName);
    }

    if (pages.length === 0) {
      await DocumentVersion.update(
        { processing_status: "failed", error_message: "No content extracted" },
        { where: { document_version_id: versionId } }
      );
      return;
    }

    // Chunk
    const chunks = chunkPages(pages);

    // Embed
    const texts = chunks.map((c) => c.content);
    const embeddings = await embed(texts);

    // Store chunks with embeddings via raw query (pgvector column)
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const embedding = embeddings[i];
      const tokenCount = approximateTokenCount(chunk.content);

      const chunkId = crypto.randomUUID();
      const embeddingStr = `[${embedding.join(",")}]`;

      await sequelize.query(
        `INSERT INTO documents.document_chunks
         (document_chunk_id, document_version_id, user_id, chunk_index, page_number, content, content_type, token_count, embedding, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::vector, NOW())`,
        {
          bind: [
            chunkId,
            versionId,
            userId,
            i,
            chunk.pageNumber,
            chunk.content,
            chunk.isTable ? "table" : "text",
            tokenCount,
            embeddingStr,
          ],
        }
      );
    }

    // Verify all chunks actually have embeddings before marking ready
    const [verified] = (await sequelize.query(
      `SELECT COUNT(*) AS total, COUNT(embedding) AS with_emb
       FROM documents.document_chunks WHERE document_version_id = $1`,
      { bind: [versionId] }
    )) as [Array<{ total: string; with_emb: string }>, unknown];

    const { total, with_emb } = verified[0];
    if (total !== with_emb) {
      throw new Error(
        `Embedding verification failed: ${with_emb}/${total} chunks have embeddings`
      );
    }

    // Update version status
    const pageCount = Math.max(...pages.map((p) => p.pageNumber));
    await DocumentVersion.update(
      { processing_status: "ready", page_count: pageCount },
      { where: { document_version_id: versionId } }
    );

    console.log(`Ingested ${chunks.length} chunks for document ${documentId} v${versionId}`);
  } catch (err) {
    console.error("Ingestion error:", err);
    await DocumentVersion.update(
      {
        processing_status: "failed",
        error_message: err instanceof Error ? err.message : "Unknown error",
      },
      { where: { document_version_id: versionId } }
    );
  }
}
