import { QdrantClient } from "@qdrant/js-client-rest";
import { embed as aiEmbed } from "ai";
import { openai } from "@ai-sdk/openai";

// Ensure environment variables are loaded if using local run
const url = process.env.QDRANT_URL || "http://localhost:6333";
const apiKey = process.env.QDRANT_API_KEY;

export const qdrant = new QdrantClient({
  url,
  checkCompatibility: false,
  ...(apiKey ? { apiKey } : {}),
});

const embeddingModel = process.env.EMBEDDING_MODEL || "text-embedding-3-small";

export async function embed(text: string): Promise<number[]> {
  const result = await aiEmbed({
    model: openai.embedding(embeddingModel),
    value: text,
  });
  
  return result.embedding;
}
