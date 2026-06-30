import { defineSchedule } from "eve/schedules";

export default defineSchedule({
  cron: "0 13 * * *", // 13:00 UTC daily
  markdown: `
Run the daily OSS Radar scan.

## Steps

1. Query the Qdrant **watchlist** collection for all points where \`active: true\`.
   For each active topic you receive (with fields: \`topic_name\`, \`description\`, \`last_scanned_at\`):

2. **trending_scout**: Dispatch the trending_scout subagent with:
   - The topic name and description
   - A cutoff timestamp: use \`last_scanned_at\` from the watchlist payload, or 7 days ago (Date.now() - 7 * 86400000) if \`last_scanned_at\` is null

3. **issue_analyst**: Dispatch the issue_analyst subagent with:
   - The topic name
   - The list of repo_full_names currently in the **findings** collection with \`entity_type: "repo"\` and \`matched_topic\` equal to this topic

4. **release_watcher**: Dispatch the release_watcher subagent with the same repo list as issue_analyst

5. **security_watcher** (weekly only): Check if today is Sunday (day-of-week === 0 in UTC).
   If yes, dispatch security_watcher with the same repo list.

6. After all subagents complete for a topic, update that topic's \`last_scanned_at\` in Qdrant
   to the current Unix timestamp (Date.now()).

## Notes

- Run topics in parallel when possible.
- Log a summary at the end: number of findings written, topics scanned, any errors per subagent.
- If a subagent fails on one topic, continue with the remaining topics rather than aborting the whole scan.
`,
});
