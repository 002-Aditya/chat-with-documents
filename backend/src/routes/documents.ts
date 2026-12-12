import { Router, type Request, type Response, type NextFunction } from "express";
import multer from "multer";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate.js";
import { processUpload } from "../services/ingestion.js";
import { Document } from "../models/index.js";
import { BadRequestError, NotFoundError } from "../utils/errors.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

const deleteSchema = z.object({
  document_id: z.string().uuid(),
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
          await doc.destroy(); // paranoid soft delete
          res.json({ message: "Document deleted" });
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
