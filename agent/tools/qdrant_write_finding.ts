import { defineTool } from "eve/tools";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import { qdrant, embed } from "../../lib/qdrant-client.js";

const TrendSignalSchema = z.object({
  stars: z.number().nullable().default(null),
  star_delta: z.number().nullable().default(null),
  comment_count: z.number().nullable().default(null),
});

export default defineTool({
  description:
    "Write a new finding to Qdrant or update an existing one. " +
    "When existing_id is provided (from qdrant_dedup_check), this UPDATES the existing point: " +
    "refreshes last_seen_at and trend_signal, and APPENDS to provenance (never overwrites it). " +
    "When existing_id is absent, a new point is inserted with status 'new'. " +
    "Always call qdrant_dedup_check first and pass its existing_id here when duplicate: true.",
  inputSchema: z.object({
    entity_type: z.enum(["repo", "issue", "release", "advisory"]),
    repo_full_name: z.string().describe("GitHub full repo name, e.g. 'vercel/next.js'"),
    title: z.string(),
    summary: z.string(),
    url: z.string().url(),
    source_subagent: z.enum([
      "trending_scout",
      "issue_analyst",
      "release_watcher",
      "security_watcher",
    ]),
    matched_topic: z.string().describe("Which watchlist topic this finding matched"),
    trend_signal: TrendSignalSchema,
    provenance_note: z.string().describe("Short note explaining why this subagent is reporting this finding"),
    existing_id: z
      .string()
      .optional()
      .describe("Point ID from qdrant_dedup_check when duplicate: true. Triggers update mode."),
  }),
  async execute(input) {
    const now = Date.now();
    const vector = await embed(`${input.title} ${input.summary}`);
    const provenanceEntry = {
      subagent: input.source_subagent,
      note: input.provenance_note,
      at: now,
    };

    if (input.existing_id) {
      // UPDATE: fetch existing point to append provenance, then overwrite
      const existing = await qdrant.retrieve("findings", {
        ids: [input.existing_id],
        with_payload: true,
        with_vector: false,
      });

      const currentPayload = existing[0]?.payload ?? {};
      const currentProvenance = Array.isArray(currentPayload.provenance)
        ? currentPayload.provenance
        : [];

      await qdrant.upsert("findings", {
        points: [
          {
            id: input.existing_id,
            vector,
            payload: {
              ...currentPayload,
              // Refresh mutable fields
              last_seen_at: now,
              trend_signal: input.trend_signal,
              status: "tracked",
              // Append provenance — never overwrite
              provenance: [...currentProvenance, provenanceEntry],
            },
          },
        ],
      });

      return { updated: true, id: input.existing_id };
    }

    // INSERT: new finding
    const id = uuidv4();
    await qdrant.upsert("findings", {
      points: [
        {
          id,
          vector,
          payload: {
            entity_type: input.entity_type,
            repo_full_name: input.repo_full_name,
            title: input.title,
            summary: input.summary,
            url: input.url,
            source_subagent: input.source_subagent,
            matched_topic: input.matched_topic,
            first_seen_at: now,
            last_seen_at: now,
            status: "new",
            trend_signal: input.trend_signal,
            provenance: [provenanceEntry],
          },
        },
      ],
    });

    return { inserted: true, id };
  },
});
