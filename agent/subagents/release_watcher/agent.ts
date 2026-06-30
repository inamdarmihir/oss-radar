import { defineAgent } from "eve";

export default defineAgent({
  model: "anthropic/claude-sonnet-4.6",
  description:
    "Checks already-tracked repositories for new releases and changelogs. " +
    "Use only for repos already present in the findings collection. " +
    "Do not use for discovering new repositories — that is trending_scout's job.",
});
