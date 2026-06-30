import { defineTool } from "eve/tools";
import { z } from "zod";
import { qdrant, embed } from "../../lib/qdrant-client.js";

export default defineTool({
  description:
    "Check whether a candidate finding (repo or issue) has already been reported within " +
    "the lookback window. Call this before qdrant_write_finding for every candidate. " +
    "Returns { duplicate: true, existing_id } when a match is found, { duplicate: false } otherwise.",
  inputSchema: z.object({
    repo_full_name: z.string().describe("GitHub full repo name, e.g. 'vercel/next.js'"),
    title: z.string().describe("Candidate finding title"),
    summary: z.string().describe("Candidate finding summary"),
    lookback_days: z.number().default(7).describe("How far back to check for duplicates (days)"),
  }),
  async execute(input) {
    const cutoff = Date.now() - input.lookback_days * 86_400_000;
    const vector = await embed(`${input.title} ${input.summary}`);

    const hits = await qdrant.search("findings", {
      vector,
      filter: {
        must: [
          { key: "repo_full_name", match: { value: input.repo_full_name } },
          { key: "first_seen_at", range: { gte: cutoff } },
        ],
      },
      limit: 1,
      score_threshold: 0.9,
      with_payload: false,
    });

    if (hits.length > 0) {
      return { duplicate: true, existing_id: String(hits[0].id) };
    }
    return { duplicate: false };
  },
});
