import type { Finding } from "@/lib/qdrant";

// Fetch grouped findings from our own digest API.
// Rendered as a static page; revalidated after each scan via the hook.
async function getDigest(): Promise<Record<string, Finding[]>> {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

  const res = await fetch(`${baseUrl}/api/digest`, {
    next: { revalidate: 86400 },
  });

  if (!res.ok) return {};
  return res.json() as Promise<Record<string, Finding[]>>;
}

function EntityBadge({ type }: { type: Finding["entity_type"] }) {
  const colours: Record<Finding["entity_type"], string> = {
    repo: "bg-blue-100 text-blue-800",
    issue: "bg-yellow-100 text-yellow-800",
    release: "bg-green-100 text-green-800",
    advisory: "bg-red-100 text-red-800",
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${colours[type]}`}>
      {type}
    </span>
  );
}

function TrendPill({ stars }: { stars: number | null }) {
  if (stars === null) return null;
  return (
    <span className="text-xs text-zinc-500">
      ★ {stars.toLocaleString()}
    </span>
  );
}

function FindingCard({ finding }: { finding: Finding }) {
  const date = new Date(finding.first_seen_at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

  return (
    <article className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md dark:border-zinc-700 dark:bg-zinc-900">
      <div className="mb-2 flex items-center gap-2">
        <EntityBadge type={finding.entity_type} />
        <TrendPill stars={finding.trend_signal?.stars ?? null} />
        <span className="ml-auto text-xs text-zinc-400">{date}</span>
      </div>

      <h3 className="mb-1 text-sm font-semibold leading-snug text-zinc-900 dark:text-zinc-100">
        <a
          href={finding.url}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline"
        >
          {finding.title}
        </a>
      </h3>

      <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{finding.summary}</p>

      {finding.entity_type === "advisory" && finding.cve_ids && finding.cve_ids.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {finding.cve_ids.map((cve) => (
            <span
              key={cve}
              className="rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-mono text-red-700 dark:bg-red-950 dark:text-red-300"
            >
              {cve}
            </span>
          ))}
        </div>
      )}

      <div className="mt-2 text-[11px] text-zinc-400">
        via {finding.source_subagent.replace("_", " ")} · {finding.repo_full_name}
      </div>
    </article>
  );
}

function TopicSection({ topic, findings }: { topic: string; findings: Finding[] }) {
  return (
    <section className="mb-10">
      <h2 className="mb-4 text-lg font-semibold text-zinc-800 dark:text-zinc-200">
        {topic}
        <span className="ml-2 text-sm font-normal text-zinc-400">{findings.length} finding{findings.length !== 1 ? "s" : ""}</span>
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {findings.map((f) => (
          <FindingCard key={f.id} finding={f} />
        ))}
      </div>
    </section>
  );
}

export default async function HomePage() {
  const digest = await getDigest();
  const topics = Object.keys(digest);
  const totalFindings = topics.reduce((n, t) => n + (digest[t]?.length ?? 0), 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 border-b border-zinc-200 pb-6 dark:border-zinc-700">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          OSS Radar
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Daily GitHub intelligence across your watch topics.{" "}
          {totalFindings > 0
            ? `${totalFindings} new finding${totalFindings !== 1 ? "s" : ""} across ${topics.length} topic${topics.length !== 1 ? "s" : ""}.`
            : "No new findings yet — run a scan to populate the digest."}
        </p>
      </div>

      {/* Digest */}
      {topics.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-300 p-12 text-center text-zinc-400 dark:border-zinc-600">
          <p className="text-sm">No findings to display.</p>
          <p className="mt-1 text-xs">Add topics to the watchlist and trigger a scan.</p>
        </div>
      ) : (
        topics.map((topic) => (
          <TopicSection key={topic} topic={topic} findings={digest[topic]!} />
        ))
      )}
    </main>
  );
}
