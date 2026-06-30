import { defineTool } from "eve/tools";
import { z } from "zod";
import { qdrant, embed } from "../../lib/qdrant-client.js";

// Reject matches below this cosine similarity threshold.
// Start conservative; tune down once you have real false-negative data.
const MATCH_THRESHOLD = 0.75;

export default defineTool({
  description:
    "Check whether a candidate repo, issue, or text description is semantically relevant " +
    "to any active watch topic in the watchlist. Returns the best-matching topic and its " +
    "similarity score. Reject candidates with score < 0.75 — keyword overlap alone is not " +
    "sufficient; always run this check before writing a finding.",
  inputSchema: z.object({
    text: z
      .string()
      .describe("Text to match against watchlist topics — typically repo name + description, or issue title + body excerpt."),
  }),
  async execute(input) {
    const vector = await embed(input.text);

    const hits = await qdrant.search("watchlist", {
      vector,
      filter: {
        must: [{ key: "active", match: { value: true } }],
      },
      limit: 1,
      with_payload: true,
    });

    if (hits.length === 0 || hits[0].score < MATCH_THRESHOLD) {
      return {
        matched: false,
        score: hits[0]?.score ?? 0,
        threshold: MATCH_THRESHOLD,
      };
    }

    const payload = hits[0].payload ?? {};
    return {
      matched: true,
      topic_name: payload.topic_name as string,
      description: payload.description as string,
      score: hits[0].score,
      threshold: MATCH_THRESHOLD,
    };
  },
});
