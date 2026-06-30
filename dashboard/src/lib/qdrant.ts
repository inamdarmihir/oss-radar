import { QdrantClient } from "@qdrant/js-client-rest";

const url = process.env.QDRANT_URL ?? "http://localhost:6333";
const apiKey = process.env.QDRANT_API_KEY;

export const qdrant = new QdrantClient({
  url,
  checkCompatibility: false,
  ...(apiKey ? { apiKey } : {}),
});

// ── Payload shapes ────────────────────────────────────────────────────────────

export interface TrendSignal {
  stars: number | null;
  star_delta: number | null;
  comment_count: number | null;
}

export interface ProvenanceEntry {
  subagent: string;
  note: string;
  at: number;
}

export interface Finding {
  id: string;
  entity_type: "repo" | "issue" | "release" | "advisory";
  repo_full_name: string;
  title: string;
  summary: string;
  url: string;
  source_subagent: "trending_scout" | "issue_analyst" | "release_watcher" | "security_watcher";
  matched_topic: string;
  first_seen_at: number;
  last_seen_at: number;
  status: "new" | "tracked" | "superseded";
  trend_signal: TrendSignal;
  provenance: ProvenanceEntry[];
  // advisory-only optional fields
  severity?: "critical" | "high" | "medium" | "low" | "unknown";
  cve_ids?: string[];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Fetch all "new" findings from Qdrant, sorted by first_seen_at descending.
 */
export async function fetchNewFindings(): Promise<Finding[]> {
  const result = await qdrant.scroll("findings", {
    filter: { must: [{ key: "status", match: { value: "new" } }] },
    limit: 200,
    with_payload: true,
    with_vector: false,
  });

  return (result.points ?? [])
    .map((point) => ({
      id: String(point.id),
      ...(point.payload as Omit<Finding, "id">),
    }))
    .sort((a, b) => b.first_seen_at - a.first_seen_at);
}

/**
 * Group findings by matched_topic; within each group sort by first_seen_at desc.
 */
export function groupByTopic(findings: Finding[]): Record<string, Finding[]> {
  const groups: Record<string, Finding[]> = {};
  for (const finding of findings) {
    const topic = finding.matched_topic ?? "Uncategorized";
    (groups[topic] ??= []).push(finding);
  }
  // Sort within each group
  for (const key of Object.keys(groups)) {
    groups[key]!.sort((a, b) => b.first_seen_at - a.first_seen_at);
  }
  return groups;
}
