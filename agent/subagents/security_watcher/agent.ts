import { defineAgent } from "eve";

export default defineAgent({
  model: "anthropic/claude-sonnet-4.6",
  description:
    "Scans tracked repositories for published security advisories, CVEs, and " +
    "vulnerability disclosures. Runs weekly, not daily. Use for security risk " +
    "awareness across the tracked repo portfolio. All findings require human " +
    "approval before reaching the dashboard.",
  // Uses the github_security connection (code_security toolset) rather than
  // the main github connection — intentionally narrower scope.
});
