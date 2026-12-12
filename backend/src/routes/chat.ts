import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate.js";
import * as chatService from "../services/chat.js";
import { BadRequestError } from "../utils/errors.js";

const router = Router();

const createSchema = z.object({
  title: z.string().min(1).max(500).optional().default("New conversation"),
});

const historySchema = z.object({
  conversation_id: z.string().uuid(),
});

const messageSchema = z.object({
  conversation_id: z.string().uuid(),
  message: z.string().min(1).max(10000),
});

router.post("/:action", authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.auth!.userId;

    switch (req.params.action) {
      case "create": {
        const body = createSchema.parse(req.body);
        const conversation = await chatService.createConversation(userId, body.title);
        res.status(201).json({
          conversation: {
            conversation_id: conversation.conversation_id,
            title: conversation.title,
          },
        });
        return;
      }
      case "history": {
        const body = historySchema.parse(req.body);
        const { conversation, messages } = await chatService.getConversationHistory(
          userId,
          body.conversation_id
        );
        res.json({ conversation, messages });
        return;
      }
      case "message": {
        const body = messageSchema.parse(req.body);
        // streamAnswer handles the response directly
        await chatService.streamAnswer(userId, body.conversation_id, body.message, res);
        return;
      }
      default:
        next(new BadRequestError(`Unknown action: ${req.params.action}`));
    }
  } catch (err) {
    next(err);
  }
});

export default router;
