import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { bootstrapDatabase } from "./config/database.js";
import { setupVectorColumn } from "./models/index.js";
import { errorHandler } from "./middleware/error-handler.js";
import authRoutes from "./routes/auth.js";
import resourceRoutes from "./routes/resource.js";
import documentRoutes from "./routes/documents.js";
import chatRoutes from "./routes/chat.js";
import { startPurgeScheduler } from "./services/purge.js";

const app = express();

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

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

  app.listen(env.PORT, () => {
    console.log(`Server running on port ${env.PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

export { app };
