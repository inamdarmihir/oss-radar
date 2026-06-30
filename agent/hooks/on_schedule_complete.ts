import { defineHook } from "eve/hooks";

/**
 * Fires after a schedule session completes successfully.
 * POSTs to the dashboard /api/revalidate endpoint so the digest page
 * reflects the new scan immediately rather than waiting for the 24h ISR window.
 *
 * Identifies schedule sessions by ctx.channel.kind === "schedule".
 * Uses a shared secret header (RADAR_REVALIDATE_SECRET) to authenticate.
 */
export default defineHook({
  events: {
    "session.completed": async (_event, ctx) => {
      // Only revalidate after schedule-triggered sessions, not interactive chat
      if (ctx.channel.kind !== "schedule") {
        return;
      }

      const dashboardUrl = process.env.DASHBOARD_URL;
      const secret = process.env.RADAR_REVALIDATE_SECRET;

      if (!dashboardUrl || !secret) {
        console.warn(
          "[on_schedule_complete] Missing DASHBOARD_URL or RADAR_REVALIDATE_SECRET — skipping revalidate",
        );
        return;
      }

      try {
        const response = await fetch(`${dashboardUrl}/api/revalidate`, {
          method: "POST",
          headers: {
            "x-radar-secret": secret,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          console.error(
            `[on_schedule_complete] Revalidate POST failed: ${response.status} ${response.statusText}`,
          );
        } else {
          console.log("[on_schedule_complete] Dashboard revalidated successfully");
        }
      } catch (err) {
        // Don't throw — a failed revalidate should not surface as a session error.
        // The dashboard will pick up the new scan data within the ISR window anyway.
        console.error("[on_schedule_complete] Revalidate fetch failed:", err);
      }
    },
  },
});
