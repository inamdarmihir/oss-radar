<div align="center">

# 🛰️ OSS Radar

**Daily GitHub intelligence, powered by AI agents.**

Autonomous multi-agent system that scans GitHub every day, surfaces trending repositories, emerging issue patterns, new releases, and security advisories — all matched to your custom watch topics using semantic search, deduplicated via Qdrant, and delivered to a live Next.js dashboard.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-24.x-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Eve Framework](https://img.shields.io/badge/Eve-0.17.x-black?logo=vercel&logoColor=white)](https://eve.dev)
[![Next.js](https://img.shields.io/badge/Next.js-16.x-black?logo=next.js&logoColor=white)](https://nextjs.org)
[![Qdrant](https://img.shields.io/badge/Qdrant-1.18.x-DC143C?logo=qdrant&logoColor=white)](https://qdrant.tech)
[![Model](https://img.shields.io/badge/Model-Claude%20Sonnet%204.6-orange?logo=anthropic&logoColor=white)](https://anthropic.com)
[![Deploy on Vercel](https://img.shields.io/badge/Deploy%20on-Vercel-black?logo=vercel&logoColor=white)](https://vercel.com)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Compatibility Matrix](#compatibility-matrix)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Configuration](#configuration)
- [Environment Variables](#environment-variables)
- [Usage](#usage)
- [Subagents](#subagents)
- [Qdrant Collections](#qdrant-collections)
- [Dashboard](#dashboard)
- [API Reference](#api-reference)
- [Docker](#docker)
- [Testing](#testing)
- [CI/CD](#cicd)
- [Security](#security)
- [Performance](#performance)
- [Roadmap](#roadmap)
- [Changelog](#changelog)
- [Contributing](#contributing)
- [FAQ](#faq)
- [Troubleshooting](#troubleshooting)
- [License](#license)
- [Acknowledgements](#acknowledgements)
- [Maintainers](#maintainers)

---

## Overview

OSS Radar is a **production-grade, multi-agent AI system** built on [Eve](https://eve.dev), Vercel's filesystem-first agent framework. It runs a daily cron scan of GitHub, surfaces signals that matter to your team, and renders them in a clean Next.js digest — no manual curation required.

### Why OSS Radar?

Keeping up with the open-source ecosystem is a full-time job. Tools move fast: new repositories gain thousands of stars overnight, critical CVEs drop without warning, and emerging issue patterns reveal the health of projects you depend on — but only if you're watching.

OSS Radar automates exactly this. You define **watch topics** in plain language (e.g. _"AI agent frameworks"_ or _"vector databases"_). Four specialized subagents handle everything else: discovery, issue synthesis, release monitoring, and security scanning — all with built-in deduplication and semantic relevance filtering so your digest stays signal-rich and noise-free.

---

## Key Features

| Feature | Description |
|---|---|
| 🤖 **Multi-agent orchestration** | One orchestrator coordinates four purpose-built subagents in parallel |
| 🔍 **Semantic topic matching** | Qdrant cosine similarity (threshold 0.75) filters keyword-missing-but-relevant repos |
| 🔁 **Intelligent deduplication** | Vector-based dedup prevents repeated findings; 20% star-growth rule re-surfaces momentum |
| 📢 **Daily digest dashboard** | Next.js 16 dashboard, ISR-cached, with instant revalidation after each scan |
| 🔒 **Security approval gate** | All CVE/advisory findings require one-time human approval per session before publishing |
| 📅 **Cron scheduling** | Runs daily at 13:00 UTC; security scan runs weekly on Sundays |
| 🧠 **Append-only provenance** | Every finding carries a full audit trail of which subagent wrote what, and when |
| ⚙️ **Zero-lock-in storage** | Qdrant collections are fully self-hosted or cloud; swap embedding models freely |
| 🏗️ **Type-safe throughout** | TypeScript 7, strict Zod schemas on every tool input and collection payload |
| 🚀 **Vercel-native deployment** | One-command deploy; agent and dashboard co-exist in a monorepo |

---

## Architecture

```mermaid
graph TD
    subgraph Schedule ["⏰ Daily Cron (13:00 UTC)"]
        S[daily_scan.ts]
    end

    subgraph Orchestrator ["🤖 OSS Radar Agent"]
        O[agent.ts + instructions.md]
    end

    subgraph Subagents ["🔬 Subagents"]
        TS[trending_scout]
        IA[issue_analyst]
        RW[release_watcher]
        SW[security_watcher]
    end

    subgraph Tools ["🛠️ Qdrant Tools"]
        WM[qdrant_watchlist_match]
        DC[qdrant_dedup_check]
        WF[qdrant_write_finding]
        WA[qdrant_write_advisory]
    end

    subgraph Storage ["💾 Qdrant"]
        WL[(watchlist)]
        FN[(findings)]
    end

    subgraph GitHub ["🐙 GitHub MCP"]
        GH[repos / issues / releases]
        GS[code_security advisories]
    end

    subgraph Dashboard ["📊 Next.js Dashboard"]
        API[/api/digest]
        REV[/api/revalidate]
        UI[page.tsx]
    end

    S --> O
    O --> TS & IA & RW
    O -->|Sundays only| SW

    TS & IA & RW --> WM --> WL
    TS & IA & RW --> DC --> FN
    TS & IA & RW --> WF --> FN

    SW --> WA -->|approval gate| FN

    TS & RW --> GH
    IA --> GH
    SW --> GS

    O -->|on_schedule_complete hook| REV
    REV --> UI
    API --> FN
    UI --> API
```

### Scan Flow

```mermaid
sequenceDiagram
    participant Cron as ⏰ Cron
    participant Orch as 🤖 Orchestrator
    participant QW as 💾 Watchlist
    participant Scout as trending_scout
    participant Analyst as issue_analyst
    participant Releaser as release_watcher
    participant Security as security_watcher
    participant QF as 💾 Findings
    participant Dash as 📊 Dashboard

    Cron->>Orch: trigger daily_scan
    Orch->>QW: scroll active topics
    QW-->>Orch: [topic_1, topic_2, ...]

    par For each active topic (parallel)
        Orch->>Scout: topic + cutoff_timestamp
        Scout->>QW: watchlist_match(repo_text)
        Scout->>QF: dedup_check(repo)
        Scout->>QF: write_finding(repo)

        Orch->>Analyst: topic + tracked_repos
        Analyst->>QF: write_finding(issue pattern)

        Orch->>Releaser: topic + tracked_repos
        Releaser->>QF: write_finding(release)
    end

    opt Sunday only
        Orch->>Security: tracked_repos
        Security->>Security: request human approval
        Security->>QF: write_advisory(CVE)
    end

    Orch->>QW: update last_scanned_at
    Orch->>Dash: POST /api/revalidate
    Dash-->>Dash: revalidatePath("/")
```

---

## Tech Stack

| Layer | Technology | Version | Role |
|---|---|---|---|
| **Agent Runtime** | [Eve](https://eve.dev) | `^0.17.1` | Filesystem-first agent framework |
| **AI Model** | Claude Sonnet 4.6 | — | Orchestrator + all subagents |
| **AI SDK** | Vercel AI SDK | `^7.0.0` | Streaming, embeddings, tool-use |
| **AI Provider** | `@ai-sdk/openai` | `^4.0.4` | OpenAI embeddings |
| **Vector DB** | Qdrant | `^1.18.0` | Semantic search, dedup, watchlist |
| **Embeddings** | text-embedding-3-small | — | 1536-dim cosine vectors |
| **GitHub Access** | GitHub MCP Server | — | Repo/issue/release/security search |
| **Dashboard** | Next.js | `16.2.9` | ISR-cached digest UI |
| **UI Library** | React | `19.2.4` | Server components |
| **Styling** | Tailwind CSS | `^4` | Utility-first CSS |
| **Runtime** | Node.js | `24.x` | ESM-native |
| **Language** | TypeScript | `7.0.1-rc` | Strict type safety |
| **Schema** | Zod | `4.4.3` | Tool input validation |
| **Deployment** | Vercel | — | Agent + dashboard hosting |

---

## Compatibility Matrix

| OSS Radar | Node.js | TypeScript | Eve | Next.js | Qdrant Client |
|---|---|---|---|---|---|
| `0.0.x` (current) | 24.x | 7.0.x | 0.17.x | 16.x | 1.18.x |

> **Note:** Node.js 24 is required for native ESM support and the `--import` flag used in scripts.

---

## Project Structure

```
oss-radar/
├── agent/                          # Eve agent backend
│   ├── agent.ts                    # Orchestrator definition (model, description)
│   ├── instructions.md             # Orchestrator system prompt
│   ├── channels/
│   │   └── eve.ts                  # Channel auth config (Vercel OIDC + local dev)
│   ├── connections/
│   │   ├── github.ts               # GitHub MCP: repos, issues, releases (read-only)
│   │   └── github-security.ts      # GitHub MCP: code_security only (security_watcher)
│   ├── tools/
│   │   ├── qdrant_dedup_check.ts   # Vector dedup against findings collection
│   │   ├── qdrant_watchlist_match.ts # Semantic relevance check against watchlist
│   │   ├── qdrant_write_finding.ts # Insert/update findings (insert or update mode)
│   │   └── qdrant_write_advisory.ts # Security findings with once() approval gate
│   ├── subagents/
│   │   ├── trending_scout/         # Discovers new/trending repos
│   │   ├── issue_analyst/          # Synthesizes issue patterns across tracked repos
│   │   ├── release_watcher/        # Monitors known repos for new releases
│   │   └── security_watcher/       # CVE and advisory scanning (weekly, gated)
│   ├── hooks/
│   │   └── on_schedule_complete.ts # POST /api/revalidate after each scan
│   └── schedules/
│       └── daily_scan.ts           # Cron: 0 13 * * * (13:00 UTC daily)
│
├── dashboard/                      # Next.js 16 digest dashboard
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx            # Server component: renders digest grouped by topic
│   │   │   ├── layout.tsx          # Root layout
│   │   │   └── api/
│   │   │       ├── digest/route.ts    # GET: fetch+group findings from Qdrant
│   │   │       └── revalidate/route.ts # POST: bust ISR cache after scan
│   │   └── lib/
│   │       └── qdrant.ts           # Qdrant client + Finding types + helpers
│   └── package.json
│
├── lib/
│   └── qdrant-client.ts            # Shared Qdrant client + embed() helper
│
├── scripts/
│   ├── init_qdrant.ts              # Create watchlist + findings collections (idempotent)
│   └── seed_watchlist.ts           # Seed starter watch topics
│
├── package.json
├── tsconfig.json
└── .vercelignore
```

---

## Installation

### Prerequisites

- **Node.js** `>= 24.0.0`
- **npm** `>= 10.0.0`
- A running **Qdrant** instance ([cloud](https://cloud.qdrant.io) or [self-hosted](#docker))
- **OpenAI API key** (for `text-embedding-3-small`)
- **GitHub token** with `read:org` and `repo` scopes (for GitHub MCP)

### Clone and install

```bash
git clone https://github.com/inamdarmihir/oss-radar.git
cd oss-radar
npm install
```

### Install dashboard dependencies

```bash
cd dashboard
npm install
cd ..
```

---

## Quick Start

```bash
# 1. Copy and configure environment variables
cp .env.example .env
# Edit .env — see Environment Variables section below

# 2. Initialize Qdrant collections
node --import tsx/esm scripts/init_qdrant.ts

# 3. Seed starter watch topics
npx tsx scripts/seed_watchlist.ts

# 4. Start the agent in development mode
npm run dev

# 5. In another terminal, start the dashboard
cd dashboard && npm run dev
# Dashboard: http://localhost:3000
# Eve TUI:   http://localhost:4000 (default)
```

To trigger a scan immediately without waiting for cron:

```
# In the Eve TUI or REPL, send the agent a message:
Run the daily OSS Radar scan.
```

---

## Configuration

### Watch Topics

Watch topics are stored in the Qdrant `watchlist` collection. Each topic has:

| Field | Type | Description |
|---|---|---|
| `topic_name` | `string` | Human-readable label (e.g. `"AI agent frameworks"`) |
| `description` | `string` | Full prose description — this is what gets embedded for semantic matching |
| `active` | `boolean` | `false` disables scanning without deleting the topic |
| `created_at` | `number` | Unix ms timestamp |
| `last_scanned_at` | `number \| null` | Set by orchestrator after each scan; `null` defaults to 7-day lookback |

Add new topics by extending `scripts/seed_watchlist.ts` and re-running it, or by upserting directly into Qdrant.

### Scan Schedule

The default cron is `0 13 * * *` (13:00 UTC daily). To change it, edit `agent/schedules/daily_scan.ts`:

```typescript
export default defineSchedule({
  cron: "0 9 * * *",  // 09:00 UTC instead
  markdown: `...`,
});
```

### Semantic Relevance Threshold

The relevance score threshold (default `0.75`) is set in `agent/tools/qdrant_watchlist_match.ts`:

```typescript
const MATCH_THRESHOLD = 0.75;
```

Lower values increase recall (more findings, more noise). Higher values increase precision (fewer findings, more signal). Start at `0.75` and tune from real data.

### Deduplication Window

The default lookback for deduplication is **7 days** (configurable per call via `lookback_days`). Security advisories use **30 days**.

---

## Environment Variables

Create a `.env` file in the root directory:

```bash
# GitHub MCP Tokens
GITHUB_MCP_TOKEN=          # Read access: repos, issues, pull_requests
GITHUB_SECURITY_MCP_TOKEN= # Read access: code_security advisories only

# Qdrant
QDRANT_URL=                # e.g. https://xyz.us-east-1-0.aws.cloud.qdrant.io:6333
QDRANT_API_KEY=            # Leave empty for unauthenticated local Qdrant

# OpenAI (for text-embedding-3-small)
OPENAI_API_KEY=

# Embedding model (optional — defaults to text-embedding-3-small)
EMBEDDING_MODEL=text-embedding-3-small

# Dashboard → Agent revalidation shared secret
RADAR_REVALIDATE_SECRET=   # Any strong random string, e.g. openssl rand -hex 32

# Dashboard base URL (used by agent hook to call /api/revalidate)
DASHBOARD_URL=             # e.g. https://oss-radar-dashboard.vercel.app

# Dashboard (Next.js) — optional override for self-reference
NEXT_PUBLIC_APP_URL=       # Same as DASHBOARD_URL if deployed
```

| Variable | Required | Default | Description |
|---|---|---|---|
| `GITHUB_MCP_TOKEN` | ✅ | — | GitHub token for repo/issue/release search |
| `GITHUB_SECURITY_MCP_TOKEN` | ✅ | — | GitHub token for security advisory access |
| `QDRANT_URL` | ✅ | `http://localhost:6333` | Qdrant instance URL |
| `QDRANT_API_KEY` | ⚠️ | — | Required for Qdrant Cloud; omit for local |
| `OPENAI_API_KEY` | ✅ | — | Used by `text-embedding-3-small` |
| `EMBEDDING_MODEL` | ➖ | `text-embedding-3-small` | Override embedding model |
| `RADAR_REVALIDATE_SECRET` | ✅ | — | Shared secret for post-scan ISR revalidation |
| `DASHBOARD_URL` | ✅ | — | Full URL of the deployed dashboard |
| `NEXT_PUBLIC_APP_URL` | ➖ | `VERCEL_URL` fallback | Dashboard self-reference for digest fetch |

---

## Usage

### Triggering a Manual Scan

```bash
# Via Eve CLI / TUI
eve dev
# Then in the chat interface:
# > Run the daily OSS Radar scan.
```

### Adding a Watch Topic (script)

Edit `scripts/seed_watchlist.ts` and add an entry to the `TOPICS` array:

```typescript
{
  topic_name: "Rust async runtimes",
  description:
    "Asynchronous runtime libraries for Rust: task scheduling, I/O, " +
    "timers, and concurrency primitives. Examples: Tokio, async-std, " +
    "smol, monoio.",
},
```

Then run:

```bash
npx tsx scripts/seed_watchlist.ts
```

### Deactivating a Watch Topic

Set `active: false` on the Qdrant point. The orchestrator skips topics with `active: false` on the next scan, and historical findings are preserved.

### Viewing the Digest

Navigate to your deployed dashboard (or `http://localhost:3000` in dev). Findings are grouped by `matched_topic` and sorted by `first_seen_at` descending.

---

## Subagents

Each subagent is an autonomous AI agent with a focused scope. The orchestrator delegates to them based on their `description` field in `agent.ts`.

### `trending_scout`

Discovers new or recently active GitHub repositories matching an active watch topic.

**Inputs:** `topic_name`, `topic_description`, `cutoff_timestamp`  
**Output:** Findings with `entity_type: "repo"`  
**Runs:** Daily, once per active topic  
**Search strategy:** `pushed:>CUTOFF_DATE sort:stars-desc` (top 20–30 results) + `created:>CUTOFF_DATE sort:stars-desc` for brand-new repos

**Key discipline:** Rejects candidates below 0.75 cosine similarity. Skips duplicates unless star count grew >20% since last seen.

---

### `issue_analyst`

Synthesizes emerging issue patterns across already-tracked repositories.

**Inputs:** `topic_name`, `repos` (list of tracked `repo_full_name`), `cutoff_timestamp`  
**Output:** Findings with `entity_type: "issue"` (synthesized patterns, not individual issues)  
**Runs:** Daily, against repos already in `findings`

**Key discipline:** Reports _patterns_ (minimum 2–3 issues pointing at the same root problem), not individual issue links.

> Example output: _"5 issues this week about OOM crashes under concurrent load in `org/repo`"_

---

### `release_watcher`

Monitors known repositories for new releases and notable version bumps.

**Inputs:** `topic_name`, `repos`, `cutoff_timestamp`  
**Output:** Findings with `entity_type: "release"`  
**Runs:** Daily, against repos already in `findings`

**Priority signals:**
- Major version bumps → always report
- Breaking changes or security fixes → always report
- Patch-only releases → skip unless nothing else is notable
- Pre-releases / RCs → skip unless in RC for >30 days

---

### `security_watcher`

Scans tracked repositories for CVEs, security advisories, and vulnerability disclosures.

**Inputs:** `repos`, `cutoff_timestamp`  
**Output:** Findings with `entity_type: "advisory"` (CVE IDs, severity, patch status)  
**Runs:** Weekly on Sundays  
**Approval gate:** All writes require one-time human approval per session via `once()` from `eve/tools/approval`

**Severity thresholds:**

| Severity | Action |
|---|---|
| Critical / High | Always report |
| Medium + public exploit | Report |
| Medium, no exploit, patch available | Skip (unless widely-used package) |
| Low | Skip |

---

## Qdrant Collections

### `watchlist`

Stores one point per user-defined watch topic. Human-edited, machine-read.

```typescript
{
  vector: embed(topic.description),  // 1536-dim, text-embedding-3-small
  payload: {
    topic_name: string,         // e.g. "AI agent frameworks"
    description: string,        // Full prose — source of truth for semantic matching
    active: boolean,            // false = skip on next scan
    created_at: number,         // Unix ms
    last_scanned_at: number | null, // Updated by orchestrator after each scan
  }
}
```

**Payload indexes:** `active` (bool), `topic_name` (keyword)

---

### `findings`

Stores one point per repo, issue, release, or advisory surfaced by a subagent.

```typescript
{
  vector: embed(`${title} ${summary}`), // 1536-dim
  payload: {
    entity_type: "repo" | "issue" | "release" | "advisory",
    repo_full_name: string,       // e.g. "vercel/next.js"
    title: string,
    summary: string,
    url: string,
    source_subagent: "trending_scout" | "issue_analyst" | "release_watcher" | "security_watcher",
    matched_topic: string,        // Which watchlist topic matched
    first_seen_at: number,        // Unix ms — immutable
    last_seen_at: number,         // Unix ms — updated on dedup hits
    status: "new" | "tracked" | "superseded",
    trend_signal: {
      stars: number | null,
      star_delta: number | null,
      comment_count: number | null,
    },
    provenance: Array<{           // Append-only audit trail
      subagent: string,
      note: string,
      at: number,
    }>,
    // Advisory-only fields:
    severity?: "critical" | "high" | "medium" | "low" | "unknown",
    cve_ids?: string[],
  }
}
```

**Payload indexes:** `repo_full_name`, `entity_type`, `status`, `matched_topic`, `first_seen_at`, `last_seen_at` (all keyword or integer)

> **Design note:** `provenance` is **append-only**. When two subagents report on the same repo, neither overwrites the other — both entries coexist in the array. This preserves disagreement between agents and gives full audit lineage for every finding.

---

## Dashboard

The Next.js dashboard is a server-rendered digest that reflects the latest scan.

### Features

- Grouped by `matched_topic`
- Sorted by `first_seen_at` descending within each topic
- Color-coded entity badges: `repo` (blue), `issue` (yellow), `release` (green), `advisory` (red)
- CVE IDs rendered as monospace tags on advisory cards
- Star count trend pill on repo/release cards
- Dark mode support via Tailwind
- ISR with 24h revalidation window + instant bust via `/api/revalidate`

### Dashboard Development

```bash
cd dashboard
npm run dev        # http://localhost:3000
npm run build      # Production build
npm run lint       # ESLint
```

---

## API Reference

### `GET /api/digest`

Returns all `status: "new"` findings from Qdrant, grouped by `matched_topic` and sorted by `first_seen_at` descending.

**Response:**
```json
{
  "AI agent frameworks": [
    {
      "id": "uuid",
      "entity_type": "repo",
      "repo_full_name": "org/repo-name",
      "title": "repo-name",
      "summary": "...",
      "url": "https://github.com/org/repo-name",
      "source_subagent": "trending_scout",
      "matched_topic": "AI agent frameworks",
      "first_seen_at": 1720000000000,
      "last_seen_at": 1720000000000,
      "status": "new",
      "trend_signal": { "stars": 1200, "star_delta": null, "comment_count": null },
      "provenance": [{ "subagent": "trending_scout", "note": "...", "at": 1720000000000 }]
    }
  ]
}
```

**Cache:** ISR, `revalidate: 86400`. Busted immediately after each scan.

---

### `POST /api/revalidate`

Called by the `on_schedule_complete` hook after a successful scan. Busts the ISR cache so the dashboard reflects new findings within seconds.

**Headers:**
```
x-radar-secret: <RADAR_REVALIDATE_SECRET>
Content-Type: application/json
```

**Response:** `200 ok` or `401 unauthorized`

---

## Docker

### Qdrant (self-hosted)

```bash
docker run -d \
  --name qdrant \
  -p 6333:6333 \
  -v $(pwd)/qdrant_storage:/qdrant/storage \
  qdrant/qdrant:latest
```

### Docker Compose

```yaml
version: "3.9"

services:
  qdrant:
    image: qdrant/qdrant:latest
    ports:
      - "6333:6333"
    volumes:
      - qdrant_data:/qdrant/storage
    restart: unless-stopped

  dashboard:
    build:
      context: ./dashboard
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      - QDRANT_URL=http://qdrant:6333
      - NEXT_PUBLIC_APP_URL=http://localhost:3000
      - RADAR_REVALIDATE_SECRET=${RADAR_REVALIDATE_SECRET}
    depends_on:
      - qdrant
    restart: unless-stopped

volumes:
  qdrant_data:
```

> **Note:** The Eve agent backend is designed for Vercel deployment. For self-hosted setups, refer to the [Eve documentation](https://eve.dev/docs) for alternative deployment targets.

---

## Testing

### Type Checking

```bash
# Root (agent)
npm run typecheck

# Dashboard
cd dashboard && npx tsc --noEmit
```

### Manual Scan Test

```bash
# 1. Start agent in dev mode
npm run dev

# 2. In the Eve TUI, trigger the scan:
#    > Run the daily OSS Radar scan.

# 3. Verify findings were written to Qdrant:
curl http://localhost:6333/collections/findings/points/scroll \
  -H 'Content-Type: application/json' \
  -d '{"limit": 5, "with_payload": true, "with_vector": false}'
```

### Deduplication Test

Run the scan twice in quick succession. The second run should produce `updated: true` responses from `qdrant_write_finding` (not `inserted: true`), and the Qdrant point count should not grow.

### Acceptance Checklist

Before shipping a change, verify:

- [ ] `eve info` shows all 4 subagents, 2 GitHub connections, 1 schedule, and all 4 tools
- [ ] A manual scan produces findings with non-empty `provenance` arrays
- [ ] Re-running the scan immediately does **not** increase the point count in `findings`
- [ ] A semantically-relevant repo with different keywords than the topic still matches (score ≥ 0.75)
- [ ] Dashboard reflects a completed scan within seconds (not waiting 24h for ISR)
- [ ] `security_watcher` findings require approval before appearing in `findings`
- [ ] Deactivating a watchlist topic stops new findings without deleting historical ones

---

## CI/CD

OSS Radar is designed for Vercel's monorepo deployment model.

### Vercel Deployment

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy agent + dashboard
vercel --prod
```

The agent (`/`) and dashboard (`/dashboard`) are deployed as separate Vercel projects from the same monorepo. Set all [environment variables](#environment-variables) in Vercel project settings.

### Recommended GitHub Actions Workflow

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "24"
          cache: "npm"
      - run: npm ci
      - run: npm run typecheck

  typecheck-dashboard:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: dashboard
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "24"
          cache: "npm"
          cache-dependency-path: dashboard/package-lock.json
      - run: npm ci
      - run: npx tsc --noEmit
```

---

## Security

### Threat Model

| Concern | Mitigation |
|---|---|
| Malicious findings in digest | Security advisory writes are gated by `once()` human approval per session |
| GitHub token leak | Tokens are env-only; never logged or returned in tool responses |
| Qdrant unauthorized access | `QDRANT_API_KEY` required for cloud; Qdrant should not be publicly exposed |
| Dashboard cache poisoning | `/api/revalidate` validates `x-radar-secret` before busting cache |
| Prompt injection via repo data | Subagents operate on structured tool outputs, not raw HTML; Eve sandboxes tool execution |

### Best Practices

- Rotate `RADAR_REVALIDATE_SECRET` and GitHub tokens regularly
- Scope GitHub MCP tokens to minimum required permissions (read-only)
- Use a separate `GITHUB_SECURITY_MCP_TOKEN` with only `code_security` scope for `security_watcher`
- Never expose Qdrant directly to the internet; use VPC/private networking in production
- Review security advisory findings before approving them through the `once()` gate

---

## Performance

### Embedding Latency

| Operation | Model | Typical Latency |
|---|---|---|
| Single embed (watchlist match) | `text-embedding-3-small` | ~100–200 ms |
| Qdrant vector search | cosine, 1536-dim | <20 ms (local) |
| Qdrant dedup check | filtered + threshold=0.9 | <20 ms (local) |

### Scan Duration

Full daily scan time depends on topic count and GitHub API response time. Typical benchmarks:

| Topics | Approximate Scan Duration |
|---|---|
| 1–3 | 2–5 minutes |
| 5–10 | 5–15 minutes |
| 10+ | 15–30 minutes (parallel dispatch helps) |

Subagents for different topics are dispatched in parallel; subagents within a topic (scout, analyst, releaser) are dispatched concurrently by the orchestrator.

### Scalability Notes

- **Horizontal scaling:** Each scan is stateless; multiple Vercel function instances can run scans for different topics simultaneously
- **Qdrant:** Collections scale to hundreds of millions of vectors; no OSS Radar-specific bottleneck expected below 1M findings
- **Dedup threshold:** At very high finding volumes, lower `score_threshold` in `qdrant_dedup_check` to `0.85` to reduce false-negatives

---

## Roadmap

| Status | Feature |
|---|---|
| ✅ | `trending_scout` — repo discovery |
| ✅ | `issue_analyst` — pattern synthesis |
| ✅ | `release_watcher` — release monitoring |
| ✅ | `security_watcher` — CVE/advisory scanning with approval gate |
| ✅ | Daily cron schedule |
| ✅ | Next.js digest dashboard |
| ✅ | ISR + instant revalidation hook |
| ✅ | Append-only provenance tracking |
| 🔲 | Watchlist management UI (add/deactivate topics from dashboard) |
| 🔲 | Email / Slack digest notifications |
| 🔲 | Finding status UI (mark as reviewed, suppress) |
| 🔲 | Per-topic RSS feeds |
| 🔲 | Support for GitLab and npm ecosystem scanning |
| 🔲 | Custom embedding model support (e.g. Cohere, local models) |
| 🔲 | Multi-user watchlists with per-user topic isolation |
| 🔲 | Trend sparklines and star-growth charts in dashboard |

---

## Changelog

### v0.0.0 — Initial Release

**Features:**
- Multi-agent orchestration with Eve framework
- `trending_scout`, `issue_analyst`, `release_watcher`, `security_watcher` subagents
- Qdrant `watchlist` and `findings` collections with semantic deduplication
- `qdrant_write_advisory` with `once()` approval gate for security findings
- Daily cron at 13:00 UTC; security scan weekly on Sundays
- Next.js 16 dashboard with ISR and post-scan revalidation hook
- `scripts/init_qdrant.ts` — idempotent collection setup
- `scripts/seed_watchlist.ts` — starter topic seed

---

## Contributing

Contributions are welcome! Please read the following before submitting a PR.

### Getting Started

```bash
# Fork the repo, then:
git clone https://github.com/<your-fork>/oss-radar.git
cd oss-radar
npm install
cd dashboard && npm install && cd ..
```

### Contribution Guidelines

1. **One concern per PR.** Bug fixes, new features, and refactors should be separate PRs.
2. **Type-check before pushing.** Run `npm run typecheck` from root and `npx tsc --noEmit` from `dashboard/`.
3. **Follow existing patterns.** New tools should use `defineTool` + Zod schemas. New subagents should have both `agent.ts` and `instructions.md`.
4. **Instructions matter.** Subagent behavior is driven by `instructions.md` — treat it like production code.
5. **Don't lower quality gates.** The 0.75 semantic threshold and 0.9 dedup threshold exist for signal quality. If you tune them, explain why in your PR.

### Code Style

- **TypeScript strict mode** — no `any`, no untyped function parameters
- **ESM throughout** — `"type": "module"` in `package.json`; use `.js` extensions in imports
- **Zod for all tool inputs** — never trust raw LLM-generated arguments
- **No comments that restate the code** — comments should explain _why_, not _what_
- **Consistent naming** — snake_case for tool and file names; camelCase for TypeScript identifiers

### Submitting a PR

```bash
git checkout -b feature/my-feature
# Make changes
npm run typecheck
git commit -m "feat: describe what and why"
git push origin feature/my-feature
# Open PR on GitHub
```

---

## FAQ

<details>
<summary><strong>Why does security_watcher only run on Sundays?</strong></summary>

Security advisories have a different time-sensitivity profile than trending repos or releases. A daily scan would generate noise for teams that review findings weekly. Sundays allow security findings to be reviewed before the Monday work week. You can change the day-of-week check in `agent/schedules/daily_scan.ts`.

</details>

<details>
<summary><strong>What happens if a subagent fails mid-scan?</strong></summary>

The orchestrator catches per-topic errors and continues processing remaining topics. A failure summary is logged at the end of the scan. Topics that failed will retain their previous `last_scanned_at` and will be fully retried on the next daily run.

</details>

<details>
<summary><strong>Can I use a different embedding model?</strong></summary>

Yes. Set `EMBEDDING_MODEL` to any model supported by `@ai-sdk/openai` (e.g. `text-embedding-3-large`). If you change the model, you must re-initialize your Qdrant collections with the correct vector dimension (3072 for `text-embedding-3-large`) and re-embed all existing watchlist topics.

</details>

<details>
<summary><strong>How do I add a topic without running the seed script?</strong></summary>

Use the Qdrant REST API directly:

```bash
curl -X PUT http://localhost:6333/collections/watchlist/points \
  -H 'Content-Type: application/json' \
  -d '{
    "points": [{
      "id": "your-uuid-here",
      "vector": [/* 1536 floats — embed your description first */],
      "payload": {
        "topic_name": "My Topic",
        "description": "Full description for semantic matching...",
        "active": true,
        "created_at": 1720000000000,
        "last_scanned_at": null
      }
    }]
  }'
```

</details>

<details>
<summary><strong>The dashboard shows "No findings to display" after a scan. What's wrong?</strong></summary>

Check these in order:
1. The scan actually completed — look for `[on_schedule_complete] Dashboard revalidated successfully` in agent logs
2. `DASHBOARD_URL` and `RADAR_REVALIDATE_SECRET` are set correctly
3. Findings exist in Qdrant with `status: "new"` — query `GET /collections/findings/points/scroll`
4. The dashboard's `QDRANT_URL` is reachable from the deployment environment

</details>

<details>
<summary><strong>How do I suppress a finding I don't want to see again?</strong></summary>

Update the finding's `status` field from `"new"` to `"tracked"` or `"superseded"` in Qdrant. The dashboard only fetches points with `status: "new"`. A full suppression UI is on the [roadmap](#roadmap).

</details>

---

## Troubleshooting

### `embed()` fails with authentication error

```
Error: 401 Unauthorized — OpenAI API key invalid
```

Ensure `OPENAI_API_KEY` is set in your `.env` file and that the key has access to the Embeddings API.

---

### Qdrant collection not found

```
Error: Collection "findings" not found
```

Run the initialization script:

```bash
node --import tsx/esm scripts/init_qdrant.ts
```

---

### No findings after scan (check similarity scores)

If the orchestrator logs show `matched: false` for most candidates, your watch topic descriptions may be too narrow. Try:
1. Making descriptions more verbose and example-rich (see `seed_watchlist.ts` for good examples)
2. Temporarily lowering `MATCH_THRESHOLD` in `qdrant_watchlist_match.ts` to `0.65` to diagnose

---

### `eve dev` — agent not discovering tools or subagents

Eve uses filesystem conventions. Verify:
- All `agent.ts` files use `defineAgent()` (not `export const`)
- All `tools/*.ts` files use `defineTool()` as the default export
- `package.json` has `"type": "module"` and the `"imports"` field correctly maps `#*` to `./agent/*`

Run `eve info` to see what Eve has discovered.

---

### Dashboard not revalidating after scan

Check agent logs for:
```
[on_schedule_complete] Missing DASHBOARD_URL or RADAR_REVALIDATE_SECRET — skipping revalidate
```

Ensure both variables are set in the agent's Vercel environment. Also verify the `x-radar-secret` header matches `RADAR_REVALIDATE_SECRET` exactly (no trailing whitespace).

---

## License

[MIT](LICENSE) © 2025 OSS Radar Contributors

---

## Acknowledgements

OSS Radar is built on the shoulders of excellent open-source and commercial projects:

- **[Eve](https://eve.dev)** — Vercel's filesystem-first agent framework that makes multi-agent orchestration feel natural
- **[Qdrant](https://qdrant.tech)** — High-performance vector database powering semantic dedup and watchlist matching
- **[Vercel AI SDK](https://sdk.vercel.ai)** — Unified interface for LLM streaming, tool-use, and embeddings
- **[Anthropic Claude](https://anthropic.com)** — Powers all agents with excellent tool-use and instruction-following
- **[Next.js](https://nextjs.org)** — The dashboard framework; ISR makes a daily-updating digest feel instant
- **[GitHub MCP Server](https://github.com/github/github-mcp-server)** — Official GitHub data access for agents

---

## Maintainers

| Name | GitHub | Role |
|---|---|---|
| Mihir Inamdar | [@inamdarmihir](https://github.com/inamdarmihir) | Creator & Maintainer |

**Issues & PRs:** [github.com/inamdarmihir/oss-radar/issues](https://github.com/inamdarmihir/oss-radar/issues)

---

<div align="center">

Built with ❤️ using [Eve](https://eve.dev), [Qdrant](https://qdrant.tech), and [Next.js](https://nextjs.org)

</div>
