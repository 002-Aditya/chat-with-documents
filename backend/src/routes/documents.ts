import { Router, type Request, type Response, type NextFunction } from "express";
import multer from "multer";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate.js";
import { processUpload, MAX_FILE_SIZE } from "../services/ingestion.js";
import { Document, DocumentVersion } from "../models/index.js";
import { hardDeleteDocument } from "../services/document-delete.js";
import { deleteObject, getObject } from "../services/storage.js";
import { sequelize } from "../config/database.js";
import { BadRequestError, NotFoundError } from "../utils/errors.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_SIZE } });

const deleteSchema = z.object({
  document_id: z.string().uuid(),
});

const categorySchema = z.object({
  document_id: z.string().uuid(),
  category: z.string().trim().max(100).nullable(),
});

router.post(
  "/:action",
  authenticate,
  (req: Request, res: Response, next: NextFunction) => {
    // Only apply multer for upload action
    if (req.params.action === "upload") {
      upload.single("file")(req, res, next);
    } else {
      next();
    }
  },
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.auth!.userId;

      switch (req.params.action) {
        case "upload": {
          if (!req.file) {
            throw new BadRequestError("No file provided");
          }
          const category = typeof req.body?.category === "string" ? req.body.category.trim() : undefined;
          const { document, version } = await processUpload(userId, req.file, category || undefined);
          res.status(201).json({
            document: {
              document_id: document.document_id,
              title: document.title,
              category: document.category,
            },
            version: {
              document_version_id: version.document_version_id,
              version_number: version.version_number,
              processing_status: version.processing_status,
            },
          });
          return;
        }
        case "delete": {
          const body = deleteSchema.parse(req.body);
          const doc = await Document.findOne({
            where: { document_id: body.document_id, user_id: userId },
          });
          if (!doc) throw new NotFoundError("Document not found");

          const transaction = await sequelize.transaction();
          let storageKeys: string[];
          try {
            storageKeys = await hardDeleteDocument(doc, transaction);
            await transaction.commit();
          } catch (err) {
            await transaction.rollback();
            throw err;
          }

          // Delete R2 files (best effort, outside transaction)
          for (const key of storageKeys) {
            deleteObject(key).catch((err) =>
              console.error(`Failed to delete R2 object ${key}:`, err)
            );
          }

          res.json({ message: "Document deleted" });
          return;
        }
        case "category": {
          const body = categorySchema.parse(req.body);
          const doc = await Document.findOne({
            where: { document_id: body.document_id, user_id: userId },
          });
          if (!doc) throw new NotFoundError("Document not found");

          const nextCategory = body.category && body.category.length > 0 ? body.category : null;
          doc.category = nextCategory;
          await doc.save();

          res.json({
            document: {
              document_id: doc.document_id,
              category: doc.category,
            },
          });
          return;
        }
        case "download": {
          const body = deleteSchema.parse(req.body);
          const doc = await Document.findOne({
            where: { document_id: body.document_id, user_id: userId },
          });
          if (!doc) throw new NotFoundError("Document not found");

          const version =
            (await DocumentVersion.findOne({
              where: { document_id: doc.document_id, is_active: true },
            })) ??
            (doc.current_version_id
              ? await DocumentVersion.findByPk(doc.current_version_id)
              : null);

          if (!version) throw new NotFoundError("Document file not found");

          let fileStream;
          try {
            fileStream = await getObject(version.storage_key);
          } catch (storageErr: unknown) {
            const errCode =
              typeof storageErr === "object" && storageErr !== null
                ? (storageErr as { code?: string; name?: string }).code ??
                  (storageErr as { name?: string }).name
                : undefined;
            if (errCode === "ENOENT" || errCode === "NoSuchKey") {
              throw new NotFoundError("Document file not found in storage");
            }
            throw storageErr;
          }

          const safeFileName = version.original_file_name.replace(/["\r\n\\]/g, "_");
          const encodedFileName = encodeURIComponent(version.original_file_name);

          res.setHeader(
            "Content-Type",
            version.mime_type || "application/octet-stream"
          );
          res.setHeader(
            "Content-Disposition",
            `attachment; filename="${safeFileName}"; filename*=UTF-8''${encodedFileName}`
          );

          fileStream.on("error", (streamErr) => {
            if (!res.headersSent) {
              next(streamErr);
            } else {
              res.destroy(streamErr);
            }
          });
          fileStream.pipe(res);
          return;
        }
        default:
          next(new BadRequestError(`Unknown action: ${req.params.action}`));
      }
    } catch (err) {
      next(err);
    }
  }
);

export default router;
