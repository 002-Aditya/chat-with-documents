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

const aiMessagePartSchema = z.object({
  type: z.string(),
  text: z.string().optional(),
});

const aiMessageSchema = z.object({
  role: z.enum(["user", "assistant", "system"]),
  content: z.string().optional(),
  parts: z.array(aiMessagePartSchema).optional(),
});

const messageSchema = z.object({
  conversation_id: z.string().uuid(),
  category: z.string().trim().max(100).nullish(),
  // Accept either a plain message string or the AI SDK messages[] array
  message: z.string().min(1).max(10000).optional(),
  messages: z.array(aiMessageSchema).optional(),
}).refine(
  (d) => d.message || (d.messages && d.messages.length > 0),
  { message: "Either message or messages[] is required" }
);

function extractUserMessage(body: z.infer<typeof messageSchema>): string {
  if (body.message) return body.message;
  // Find the last user message and extract text from its parts
  const userMsgs = body.messages!.filter((m) => m.role === "user");
  const last = userMsgs[userMsgs.length - 1];
  if (!last) throw new BadRequestError("No user message found in messages[]");
  // Collect text from parts or fall back to content
  if (last.parts) {
    const text = last.parts
      .filter((p) => p.type === "text" && p.text)
      .map((p) => p.text)
      .join("");
    if (text) return text;
  }
  if (last.content) return last.content;
  throw new BadRequestError("No text content in the last user message");
}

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
        const userMessage = extractUserMessage(body);
        const category = body.category && body.category.length > 0 ? body.category : undefined;
        await chatService.streamAnswer(userId, body.conversation_id, userMessage, res, category);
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
