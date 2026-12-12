import express from "express";
import type { Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { env } from "./config/env.js";
import { bootstrapDatabase } from "./config/database.js";
import { setupVectorColumn } from "./models/index.js";
import { errorHandler } from "./middleware/error-handler.js";
import authRoutes from "./routes/auth.js";
import resourceRoutes from "./routes/resource.js";
import documentRoutes from "./routes/documents.js";
import chatRoutes from "./routes/chat.js";
import { startPurgeScheduler } from "./services/purge.js";
import { preloadEmbeddingModel, repairMissingEmbeddings } from "./services/embedding.js";

const app = express();

// Security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "blob:"],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    xFrameOptions: { action: "deny" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    hsts: env.NODE_ENV === "production" ? { maxAge: 63072000, includeSubDomains: true } : false,
  })
);

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

// Catch body-parser SyntaxError (malformed JSON) → 400
app.use((err: Error & { type?: string }, _req: Request, res: Response, next: NextFunction) => {
  if (err instanceof SyntaxError && "body" in err && (err as any).type === "entity.parse.failed") {
    res.status(400).json({
      error: { message: "Malformed JSON body", code: "INVALID_JSON" },
    });
    return;
  }
  next(err);
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api", resourceRoutes);

app.use(errorHandler);

async function start() {
  await bootstrapDatabase();
  await setupVectorColumn();

  startPurgeScheduler();
  preloadEmbeddingModel();

  // After model loads, repair any chunks that lost their embeddings
  repairMissingEmbeddings().catch((err) =>
    console.error("Embedding repair failed:", err)
  );

  app.listen(env.PORT, () => {
    console.log(`Server running on port ${env.PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

export { app };
