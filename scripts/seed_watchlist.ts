/**
 * Seed a few starter topics into the Qdrant watchlist collection.
 * Run after init_qdrant.ts.
 *
 *   npx tsx scripts/seed_watchlist.ts
 */

import { qdrant, embed } from "../lib/qdrant-client.js";
import { v4 as uuidv4 } from "uuid";

interface Topic {
  topic_name: string;
  description: string;
}

const TOPICS: Topic[] = [
  {
    topic_name: "AI agent frameworks",
    description:
      "Open-source frameworks for building autonomous AI agents: tool use, memory, planning, multi-agent coordination, LLM orchestration. Examples: LangChain, CrewAI, AutoGen, LlamaIndex, Haystack, smolagents.",
  },
  {
    topic_name: "TypeScript runtimes and bundlers",
    description:
      "Fast JavaScript and TypeScript runtimes, bundlers, and build tools. Examples: Bun, Deno, esbuild, Vite, Rollup, SWC, Biome.",
  },
  {
    topic_name: "Vector databases and semantic search",
    description:
      "Databases and libraries optimized for vector embeddings, similarity search, and RAG pipelines. Examples: Qdrant, Weaviate, Pinecone, Chroma, pgvector, FAISS, Milvus.",
  },
];

async function seedTopic(topic: Topic): Promise<void> {
  const vector = await embed(topic.description);
  const id = uuidv4();
  const now = Date.now();

  await qdrant.upsert("watchlist", {
    points: [
      {
        id,
        vector,
        payload: {
          topic_name: topic.topic_name,
          description: topic.description,
          active: true,
          created_at: now,
          last_scanned_at: null,
        },
      },
    ],
  });

  console.log(`  ✓ "${topic.topic_name}" (id: ${id})`);
}

async function main(): Promise<void> {
  console.log("Seeding watchlist topics...");
  for (const topic of TOPICS) {
    await seedTopic(topic);
  }
  console.log("Done. Run `eve dev` to start the agent.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
