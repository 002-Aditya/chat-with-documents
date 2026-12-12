import { streamText, type LanguageModel } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createAnthropic } from "@ai-sdk/anthropic";
import { env, type LlmProvider } from "../config/env.js";

const DEFAULT_BASE_URLS: Partial<Record<LlmProvider, string>> = {
  groq: "https://api.groq.com/openai/v1",
  openrouter: "https://openrouter.ai/api/v1",
  ollama: "http://localhost:11434/v1",
};

function buildModel(): LanguageModel {
  const provider = env.LLM_PROVIDER;
  const baseURL = env.LLM_BASE_URL ?? DEFAULT_BASE_URLS[provider];

  switch (provider) {
    case "openai": {
      const openai = createOpenAI({ apiKey: env.LLM_API_KEY, baseURL });
      return openai(env.LLM_MODEL);
    }
    case "gemini": {
      const google = createGoogleGenerativeAI({ apiKey: env.LLM_API_KEY, baseURL });
      return google(env.LLM_MODEL);
    }
    case "anthropic": {
      const anthropic = createAnthropic({ apiKey: env.LLM_API_KEY, baseURL });
      return anthropic(env.LLM_MODEL);
    }
    case "groq":
    case "openrouter":
    case "ollama": {
      const compat = createOpenAI({ apiKey: env.LLM_API_KEY, baseURL });
      return compat(env.LLM_MODEL);
    }
    default:
      throw new Error(`Unsupported LLM provider: ${provider}`);
  }
}

let cachedModel: LanguageModel | null = null;

export function getChatModel(): LanguageModel {
  if (!cachedModel) {
    cachedModel = buildModel();
  }
  return cachedModel;
}

export { streamText };
