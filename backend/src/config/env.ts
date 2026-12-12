import "dotenv/config";
import { z } from "zod";

const LLM_PROVIDERS = ["openai", "gemini", "groq", "openrouter", "ollama", "anthropic"] as const;

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  FRONTEND_URL: z.string().url().default("http://localhost:3000"),

  DB_HOST: z.string().default("localhost"),
  DB_PORT: z.coerce.number().default(5432),
  DB_NAME: z.string().default("chat_documents"),
  DB_USER: z.string().default("postgres"),
  DB_PASSWORD: z.string().default("postgres"),

  JWT_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),

  R2_ACCOUNT_ID: z.string().default(""),
  R2_ACCESS_KEY_ID: z.string().default(""),
  R2_SECRET_ACCESS_KEY: z.string().default(""),
  R2_BUCKET_NAME: z.string().default("chat-documents"),

  LLM_PROVIDER: z.enum(LLM_PROVIDERS),
  LLM_API_KEY: z.string().default(""),
  LLM_MODEL: z.string().min(1, "LLM_MODEL is required"),
  LLM_BASE_URL: z.string().url().optional(),

  SMTP_HOST: z.string().default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  SMTP_FROM: z.string().default(""),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

// API key is required for cloud providers, not for Ollama
if (parsed.data.LLM_PROVIDER !== "ollama" && !parsed.data.LLM_API_KEY) {
  console.error(`LLM_API_KEY is required for provider "${parsed.data.LLM_PROVIDER}"`);
  process.exit(1);
}

export type LlmProvider = (typeof LLM_PROVIDERS)[number];
export const env = parsed.data;
