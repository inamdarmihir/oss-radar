import { defineAgent } from "eve";

export default defineAgent({
  model: "anthropic/claude-sonnet-4.6",
  description:
    "OSS Radar orchestrator. Coordinates daily GitHub scans across trending_scout, " +
    "issue_analyst, release_watcher, and security_watcher subagents. Reads active " +
    "topics from Qdrant watchlist, dispatches the right subagent per task, and " +
    "updates last_scanned_at after each scan completes.",
});
