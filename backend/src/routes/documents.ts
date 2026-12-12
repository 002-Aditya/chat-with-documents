import { Router, type Request, type Response, type NextFunction } from "express";
import multer from "multer";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate.js";
import { processUpload } from "../services/ingestion.js";
import { Document, DocumentVersion, DocumentChunk } from "../models/index.js";
import { deleteObject } from "../services/storage.js";
import { sequelize } from "../config/database.js";
import { BadRequestError, NotFoundError } from "../utils/errors.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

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

          // Collect storage keys before deleting DB records
          const versions = await DocumentVersion.findAll({
            where: { document_id: doc.document_id },
          });
          const storageKeys = versions
            .map((v) => v.storage_key)
            .filter((k): k is string => !!k);

          // Hard delete: chunks → versions → document
          const transaction = await sequelize.transaction();
          try {
            for (const version of versions) {
              await DocumentChunk.destroy({
                where: { document_version_id: version.document_version_id },
                transaction,
              });
            }
            await DocumentVersion.destroy({
              where: { document_id: doc.document_id },
              transaction,
            });
            await doc.destroy({ force: true, transaction });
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
        default:
          next(new BadRequestError(`Unknown action: ${req.params.action}`));
      }
    } catch (err) {
      next(err);
    }
  }
);

export default router;
