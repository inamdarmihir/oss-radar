import { revalidatePath } from "next/cache";

/**
 * POST /api/revalidate
 * Called by the agent's on_schedule_complete hook after each daily scan.
 * Triggers on-demand ISR revalidation so the dashboard reflects new findings
 * within seconds of a scan completing rather than waiting up to 24 hours.
 *
 * Secured by a shared secret header (x-radar-secret).
 */
export async function POST(req: Request) {
  const secret = req.headers.get("x-radar-secret");
  if (!secret || secret !== process.env.RADAR_REVALIDATE_SECRET) {
    return new Response("Unauthorized", { status: 401 });
  }

  revalidatePath("/");
  return new Response("ok", { status: 200 });
}
