import { fetchNewFindings, groupByTopic } from "@/lib/qdrant";

// Revalidate at most once per day via ISR; the on_schedule_complete hook
// calls /api/revalidate after each scan to bust this cache immediately.
export const revalidate = 86400;

export async function GET() {
  try {
    const findings = await fetchNewFindings();
    const grouped = groupByTopic(findings);
    return Response.json(grouped);
  } catch (err) {
    console.error("[/api/digest] Failed to fetch findings:", err);
    return Response.json({ error: "Failed to fetch digest" }, { status: 500 });
  }
}
