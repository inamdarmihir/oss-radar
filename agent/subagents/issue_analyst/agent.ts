import { defineAgent } from "eve";

export default defineAgent({
  model: "anthropic/claude-sonnet-4.6",
  description:
    "Searches open issues across already-tracked repositories for " +
    "emerging pain points, repeated complaints, and unmet feature " +
    "requests. Use for finding problems people are hitting, not for " +
    "discovering new repositories.",
});
