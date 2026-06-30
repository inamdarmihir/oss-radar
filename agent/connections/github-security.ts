import { defineMcpClientConnection } from "eve/connections";

// Scoped narrowly to the code_security toolset only.
// This connection is used exclusively by security_watcher to access
// GitHub's security advisory APIs without granting broader repo/issue
// scope to the security subagent.
//
// NOTE: Confirm the exact toolset URL path against GitHub's remote MCP
// server documentation — the path-based scoping syntax for code_security
// may differ from what is shown here.
export default defineMcpClientConnection({
  url: "https://api.githubcopilot.com/mcp/x/code_security/readonly",
  description:
    "GitHub code security advisories. Read-only, scoped to security data only. " +
    "Use exclusively for fetching CVEs, security advisories, and vulnerability data " +
    "for tracked repositories. Do not use for general repo or issue search.",
  auth: {
    getToken: async () => ({ token: process.env.GITHUB_SECURITY_MCP_TOKEN! }),
  },
});
