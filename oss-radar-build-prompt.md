# Build Prompt: OSS Radar

Paste this whole document into Claude Code, Cursor, or another coding agent as the project brief. It's written as a single sequential spec — work through the phases in order, and read the bundled framework docs before writing code in each phase, per the notes inline.

---

## 0. What you're building

**OSS Radar**: a daily-scanning agent that watches GitHub for new repositories and emerging issue patterns matching a set of user-defined topics, deduplicates findings against what's already been reported, and syncs results to a Next.js dashboard.

Stack:
- **Agent backend**: [Eve](https://github.com/vercel/eve), Vercel's filesystem-first agent framework
- **GitHub access**: GitHub's official MCP server, connected read-only
- **Memory / dedup / semantic matching**: Qdrant
- **Dashboard**: Next.js, deployed alongside the agent on Vercel

Before writing any Eve code, scaffold the project and read its installed docs — they're the actual source of truth, not this prompt's paraphrase of them:

```bash
npx eve@latest init oss-radar
cd oss-radar
cat node_modules/eve/docs/README.md
```

Read `node_modules/eve/docs/reference/project-layout.md`, `docs/connections.mdx`, `docs/subagents.md`, `docs/agent-config.md`, and `docs/reference/typescript-api.md` before Phase 2. Confirm the exact `defineSchedule`, `defineMcpClientConnection`, and `defineTool` signatures against the installed version — APIs may have shifted since this prompt was written.

---

## 1. Project layout

```
oss-radar/
├── agent/
│   ├── agent.ts
│   ├── instructions.md
│   ├── connections/
│   │   └── github.ts
│   ├── tools/
│   │   ├── qdrant_dedup_check.ts
│   │   ├── qdrant_write_finding.ts
│   │   └── qdrant_watchlist_match.ts
│   ├── subagents/
│   │   ├── trending_scout/
│   │   │   ├── agent.ts
│   │   │   └── instructions.md
│   │   ├── issue_analyst/
│   │   │   ├── agent.ts
│   │   │   └── instructions.md
│   │   ├── release_watcher/
│   │   │   ├── agent.ts
│   │   │   └── instructions.md
│   │   └── security_watcher/
│   │       ├── agent.ts
│   │       └── instructions.md
│   ├── hooks/
│   │   └── on_schedule_complete.ts
│   └── schedules/
│       └── daily_scan.ts
├── dashboard/
│   ├── app/
│   │   ├── api/
│   │   │   ├── digest/route.ts
│   │   │   └── revalidate/route.ts
│   │   ├── page.tsx
│   │   └── layout.tsx
│   └── lib/
│       └── qdrant.ts
├── lib/
│   └── qdrant-client.ts        # shared between agent/ and dashboard/
├── package.json
└── .env.example
```

---

## 2. Qdrant collections

Define and document these two collections (write a setup script, `scripts/init_qdrant.ts`, that creates them idempotently):

### `watchlist`
One point per topic the user is tracking. Human-edited, machine-read.

```ts
{
  vector: embed(topic_description),  // 1536-dim, text-embedding-3-small or equivalent
  payload: {
    topic_name: string,
    description: string,
    active: boolean,
    created_at: number,           // unix timestamp
    last_scanned_at: number | null,
  }
}
```

### `findings`
One point per repo, issue, release, or advisory surfaced by a subagent.

```ts
{
  vector: embed(`${title} ${summary}`),
  payload: {
    entity_type: "repo" | "issue" | "release" | "advisory",
    repo_full_name: string,
    title: string,
    summary: string,
    url: string,
    source_subagent: "trending_scout" | "issue_analyst" | "release_watcher" | "security_watcher",
    matched_topic: string,         // which watchlist entry matched
    first_seen_at: number,
    last_seen_at: number,
    status: "new" | "tracked" | "superseded",
    trend_signal: {
      stars: number | null,
      star_delta: number | null,
      comment_count: number | null,
    },
    provenance: Array<{ subagent: string, note: string, at: number }>,
  }
}
```

`provenance` is an append-only array, not a single field — this is what lets two subagents disagree about the same repo without one silently overwriting the other (see Phase 4).

---

## 3. GitHub connection

```ts
// agent/connections/github.ts
import { defineMcpClientConnection } from "eve/connections";

export default defineMcpClientConnection({
  url: "https://api.githubcopilot.com/mcp/x/repos,issues,pull_requests/readonly",
  description:
    "GitHub repository, issue, and pull request search. Read-only. " +
    "Use for discovering repos, searching issues, and reading release info.",
  auth: {
    getToken: async () => ({ token: process.env.GITHUB_MCP_TOKEN! }),
  },
});
```

Add a second connection scoped to `code_security` only if you're implementing `security_watcher` (Phase 4) — keep it separate from the main connection so the security toolset's broader scope requirement doesn't apply to the other three subagents. Confirm the exact toolset URL paths against GitHub's remote MCP server docs before wiring this up; the path-based toolset scoping syntax may differ from what's shown here.

---

## 4. Subagents

Each subagent gets its own directory with `agent.ts` (required, must declare `description` — the parent reads this to decide when to delegate) and `instructions.md`.

### `trending_scout`

```ts
// agent/subagents/trending_scout/agent.ts
import { defineAgent } from "eve";

export default defineAgent({
  model: "claude-sonnet-4-6",
  description:
    "Searches GitHub for new or recently updated repositories matching " +
    "a watch topic. Use for discovering repositories not yet tracked. " +
    "Do not use for checking on already-tracked repos — that's release_watcher.",
});
```

`agent/subagents/trending_scout/instructions.md`:
```
You search GitHub for repositories matching the given topic, scoped to
repos created or pushed since the provided cutoff timestamp. For each
candidate:

1. Call qdrant_watchlist_match to confirm semantic relevance to an
   active watch topic — do not rely on keyword overlap alone.
2. Call qdrant_dedup_check before reporting. Skip anything already
   seen in the last 7 days unless its trend signal has changed
   significantly (state that threshold: >20% star growth).
3. Write surviving findings via qdrant_write_finding with
   entity_type "repo" and source_subagent "trending_scout".

Be conservative. A missed repo is recoverable next scan; a false
positive erodes trust in the digest.
```

### `issue_analyst`

```ts
export default defineAgent({
  model: "claude-sonnet-4-6",
  description:
    "Searches open issues across already-tracked repositories for " +
    "emerging pain points, repeated complaints, and unmet feature " +
    "requests. Use for finding problems people are hitting, not for " +
    "discovering new repositories.",
});
```

Its instructions should explicitly tell it to read multiple issues per repo and synthesize a pattern ("3 separate issues this week about memory leaks under load") rather than reporting single issues individually — a digest of 40 individual issue links is noise; a digest of 4 synthesized patterns is useful.

### `release_watcher`

Scoped only to repos already present in `findings` with `entity_type: "repo"` — it should never discover new repos, only check for new releases on known ones. State this constraint explicitly in its instructions, since without it the model may wander into doing `trending_scout`'s job.

### `security_watcher`

Lowest frequency, highest caution. Put every write this subagent makes behind an approval gate (see Phase 6) since it's the one most likely to need a human sanity-check before the finding reaches the dashboard. Its `agent.ts` should use a separate, narrower GitHub connection scoped only to `code_security`.

---

## 5. Shared tools

```ts
// agent/tools/qdrant_dedup_check.ts
import { defineTool } from "eve/tools";
import { z } from "zod";
import { qdrant } from "../../lib/qdrant-client";

export default defineTool({
  description:
    "Check whether a candidate finding (repo or issue) has already " +
    "been reported within the lookback window. Call this before " +
    "qdrant_write_finding for every candidate.",
  inputSchema: z.object({
    repo_full_name: z.string(),
    title: z.string(),
    summary: z.string(),
    lookback_days: z.number().default(7),
  }),
  async execute(input) {
    const cutoff = Date.now() - input.lookback_days * 86_400_000;
    const hits = await qdrant.search("findings", {
      vector: await embed(`${input.title} ${input.summary}`),
      filter: {
        must: [
          { key: "repo_full_name", match: { value: input.repo_full_name } },
          { key: "first_seen_at", range: { gte: cutoff } },
        ],
      },
      limit: 1,
      score_threshold: 0.9,
    });
    return hits.length > 0
      ? { duplicate: true, existing_id: hits[0].id }
      : { duplicate: false };
  },
});
```

```ts
// agent/tools/qdrant_write_finding.ts
// On a dedup hit, this should UPDATE the existing point's
// last_seen_at, trend_signal, and APPEND to provenance —
// never overwrite provenance, since that's what preserves
// disagreement between subagents instead of silently
// picking a winner.
```

Write `qdrant_watchlist_match` as a straightforward vector search against the `watchlist` collection, returning the best-matching topic and its similarity score; reject matches below a threshold (start at 0.75, tune from real false-positive/negative cases once you have data).

---

## 6. Schedule and hooks

```ts
// agent/schedules/daily_scan.ts
import { defineSchedule } from "eve/schedules";

export default defineSchedule({
  cron: "0 13 * * *",
  prompt: `
    Run the daily OSS Radar scan. Read all active topics from the
    watchlist. For each topic:
    1. Dispatch trending_scout with the topic and a cutoff of the
       topic's last_scanned_at (or 7 days ago if null).
    2. Dispatch issue_analyst against repos already tracked under
       this topic.
    3. Dispatch release_watcher against repos already tracked under
       this topic.
    4. Once weekly (check day-of-week), dispatch security_watcher.
    After all subagents complete, update each topic's
    last_scanned_at to now.
  `,
});
```

```ts
// agent/hooks/on_schedule_complete.ts
// Fires after daily_scan finishes. POST to the dashboard's
// /api/revalidate route so the digest reflects the new scan
// immediately rather than waiting out the ISR window.
```

Approval gates: wrap `security_watcher`'s write path with `once()` from `eve/tools/approval` so its findings require a one-time human approval per session rather than landing in the digest unreviewed — per Eve's own connections docs, this is the right pattern for any tool call that can surface sensitive data.

---

## 7. Next.js dashboard

```ts
// dashboard/app/api/digest/route.ts
import { qdrant } from "@/lib/qdrant";

export const revalidate = 86400;

export async function GET() {
  const findings = await qdrant.scroll("findings", {
    filter: { must: [{ key: "status", match: { value: "new" } }] },
    limit: 100,
    with_payload: true,
  });
  // Group by matched_topic, sort by first_seen_at desc within each group
  return Response.json(groupByTopic(findings));
}
```

```ts
// dashboard/app/api/revalidate/route.ts
import { revalidatePath } from "next/cache";

export async function POST(req: Request) {
  // Verify a shared secret header from the hook before revalidating
  if (req.headers.get("x-radar-secret") !== process.env.RADAR_REVALIDATE_SECRET) {
    return new Response("unauthorized", { status: 401 });
  }
  revalidatePath("/");
  return new Response("ok");
}
```

`dashboard/app/page.tsx`: server component, fetches `/api/digest`, renders one section per topic, one card per finding — repo name, why it surfaced (the `matched_topic` and similarity context), trend signal, link out. Keep this intentionally plain for v1: a static-feeling page that updates once a day is the correct fidelity for this product, not a real-time feed.

---

## 8. Environment variables

```
# .env.example
GITHUB_MCP_TOKEN=
GITHUB_SECURITY_MCP_TOKEN=
QDRANT_URL=
QDRANT_API_KEY=
EMBEDDING_MODEL=text-embedding-3-small
RADAR_REVALIDATE_SECRET=
```

---

## 9. Acceptance checklist

Before calling this done, verify:

- [ ] `eve info` shows all four subagents, the GitHub connection(s), the schedule, and all three tools discovered correctly
- [ ] Running the schedule manually (not waiting for cron) produces findings in Qdrant with non-empty `provenance`
- [ ] Re-running the schedule immediately after does **not** duplicate existing findings — `status` updates, point count doesn't grow for unchanged repos
- [ ] A repo whose title/description doesn't keyword-match a watch topic but is semantically related still gets matched by `qdrant_watchlist_match`
- [ ] The dashboard reflects a completed scan within seconds via the revalidate hook, not just within the 24h ISR window
- [ ] `security_watcher` findings require approval before appearing in `findings`
- [ ] Deleting/deactivating a watchlist topic stops new findings from being generated for it on the next scan, without deleting historical findings already surfaced

---

## What to build first if you're time-boxing this

If you're scoping a v1 rather than the full system: build `trending_scout` + the `findings`/`watchlist` collections + the dashboard read path first, with the schedule running manually rather than on cron. That's a demoable end-to-end loop in the smallest slice. Add `issue_analyst`, then `release_watcher`, then the schedule/hooks wiring, then `security_watcher` last — it's the lowest-value, highest-caution piece and shouldn't block the rest.
