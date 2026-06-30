/**
 * Idempotent Qdrant collection setup script.
 *
 * Collections:
 *   watchlist  — one point per user-defined watch topic (1536-dim cosine)
 *   findings   — one point per repo/issue/release/advisory surfaced by a subagent
 *
 * Run with:
 *   node --import tsx/esm scripts/init_qdrant.ts
 * or via ts-node / bun.
 */

import { qdrant } from "../lib/qdrant-client.js";

async function createCollectionIfMissing(
  name: string,
  size: number,
): Promise<void> {
  const { collections } = await qdrant.getCollections();
  if (collections.some((c) => c.name === name)) {
    console.log(`Collection "${name}" already exists — skipping.`);
    return;
  }

  console.log(`Creating collection "${name}"...`);
  await qdrant.createCollection(name, {
    vectors: { size, distance: "Cosine" },
  });

  // Add payload indexes for frequent filter fields
  if (name === "findings") {
    await qdrant.createPayloadIndex(name, {
      field_name: "repo_full_name",
      field_schema: "keyword",
    });
    await qdrant.createPayloadIndex(name, {
      field_name: "entity_type",
      field_schema: "keyword",
    });
    await qdrant.createPayloadIndex(name, {
      field_name: "status",
      field_schema: "keyword",
    });
    await qdrant.createPayloadIndex(name, {
      field_name: "matched_topic",
      field_schema: "keyword",
    });
    await qdrant.createPayloadIndex(name, {
      field_name: "first_seen_at",
      field_schema: "integer",
    });
    await qdrant.createPayloadIndex(name, {
      field_name: "last_seen_at",
      field_schema: "integer",
    });
  }

  if (name === "watchlist") {
    await qdrant.createPayloadIndex(name, {
      field_name: "active",
      field_schema: "bool",
    });
    await qdrant.createPayloadIndex(name, {
      field_name: "topic_name",
      field_schema: "keyword",
    });
  }

  console.log(`Collection "${name}" created with payload indexes.`);
}

async function main(): Promise<void> {
  // Both collections use text-embedding-3-small: 1536 dimensions, cosine similarity
  await createCollectionIfMissing("watchlist", 1536);
  await createCollectionIfMissing("findings", 1536);
  console.log("Qdrant initialization complete.");
}

main().catch((err) => {
  console.error("Failed to initialize Qdrant:", err);
  process.exit(1);
});
