import { defineTool } from "eve/tools";
import { z } from "zod";
import { once } from "eve/tools/approval";
import { v4 as uuidv4 } from "uuid";
import { qdrant, embed } from "../../lib/qdrant-client.js";

const TrendSignalSchema = z.object({
  stars: z.number().nullable().default(null),
  star_delta: z.number().nullable().default(null),
  comment_count: z.number().nullable().default(null),
});

/**
 * Security-gated variant of qdrant_write_finding.
 * Used exclusively by security_watcher. Requires one-time human approval per
 * session before any advisory finding reaches Qdrant (and thus the dashboard).
 *
 * Uses once() — approval is requested only the first time per session;
 * subsequent advisory writes in the same session proceed automatically.
 */
export default defineTool({
  description:
    "Write a security advisory finding to Qdrant. " +
    "REQUIRES HUMAN APPROVAL before executing (once per session). " +
    "Use this tool exclusively for security_watcher findings (CVEs, advisories, vulnerabilities). " +
    "Behaves identically to qdrant_write_finding but gates every write behind a human sanity-check.",
  inputSchema: z.object({
    repo_full_name: z.string(),
    title: z.string(),
    summary: z.string(),
    url: z.string().url(),
    matched_topic: z.string(),
    trend_signal: TrendSignalSchema,
    provenance_note: z.string(),
    existing_id: z.string().optional(),
    cve_ids: z.array(z.string()).optional().describe("CVE IDs associated with this advisory"),
    severity: z
      .enum(["critical", "high", "medium", "low", "unknown"])
      .optional()
      .describe("CVSS severity level"),
  }),
  approval: once(),
  async execute(input) {
    const now = Date.now();
    const summary = input.cve_ids?.length
      ? `[${input.cve_ids.join(", ")}] ${input.summary}`
      : input.summary;
    const vector = await embed(`${input.title} ${summary}`);
    const provenanceEntry = {
      subagent: "security_watcher",
      note: input.provenance_note,
      at: now,
    };

    if (input.existing_id) {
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
              last_seen_at: now,
              trend_signal: input.trend_signal,
              status: "tracked",
              ...(input.severity && { severity: input.severity }),
              ...(input.cve_ids && { cve_ids: input.cve_ids }),
              provenance: [...currentProvenance, provenanceEntry],
            },
          },
        ],
      });
      return { updated: true, id: input.existing_id };
    }

    const id = uuidv4();
    await qdrant.upsert("findings", {
      points: [
        {
          id,
          vector,
          payload: {
            entity_type: "advisory",
            repo_full_name: input.repo_full_name,
            title: input.title,
            summary,
            url: input.url,
            source_subagent: "security_watcher",
            matched_topic: input.matched_topic,
            first_seen_at: now,
            last_seen_at: now,
            status: "new",
            trend_signal: input.trend_signal,
            ...(input.severity && { severity: input.severity }),
            ...(input.cve_ids && { cve_ids: input.cve_ids }),
            provenance: [provenanceEntry],
          },
        },
      ],
    });
    return { inserted: true, id };
  },
});
