import { Router, type Request, type Response, type NextFunction } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { Op } from "sequelize";
import { sequelize } from "../config/database.js";
import { User, Document, DocumentVersion, Conversation } from "../models/index.js";
import { BadRequestError, NotFoundError } from "../utils/errors.js";

const router = Router();

router.get("/:resource", authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.auth!.userId;

    switch (req.params.resource) {
      case "me": {
        const user = await User.findByPk(userId, {
          attributes: ["user_id", "full_name", "email", "created_at"],
        });
        if (!user) throw new NotFoundError("User not found");
        res.json({ user });
        return;
      }
      case "documents": {
        const docs = await Document.findAll({
          where: { user_id: userId },
          include: [
            {
              model: DocumentVersion,
              where: { is_active: true },
              required: false,
              attributes: [
                "document_version_id",
                "version_number",
                "original_file_name",
                "mime_type",
                "file_size_bytes",
                "processing_status",
                "page_count",
                "created_at",
              ],
            },
          ],
          order: [["updated_at", "DESC"]],
        });
        res.json({ documents: docs });
        return;
      }
      case "categories": {
        const rows = await Document.findAll({
          where: { user_id: userId },
          attributes: [[sequelize.fn("DISTINCT", sequelize.col("category")), "category"]],
          raw: true,
        });
        const categories = rows
          .map((r: any) => r.category)
          .filter((c: string | null): c is string => !!c)
          .sort();
        res.json({ categories });
        return;
      }
      case "conversations": {
        const convos = await Conversation.findAll({
          where: {
            user_id: userId,
            // Only return conversations that have at least one message
            [Op.and]: sequelize.literal(
              `EXISTS (SELECT 1 FROM chat.messages m WHERE m.conversation_id = "Conversation".conversation_id)`
            ),
          },
          order: [["updated_at", "DESC"]],
          attributes: ["conversation_id", "title", "created_at", "updated_at"],
        });
        res.json({ conversations: convos });
        return;
      }
      default:
        next(new BadRequestError(`Unknown resource: ${req.params.resource}`));
    }
  } catch (err) {
    next(err);
  }
});

export default router;
