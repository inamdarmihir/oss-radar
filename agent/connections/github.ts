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
