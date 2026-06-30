import { defineAgent } from "eve";

export default defineAgent({
  model: "anthropic/claude-sonnet-4.6",
  description:
    "Searches GitHub for new or recently updated repositories matching " +
    "a watch topic. Use for discovering repositories not yet tracked. " +
    "Do not use for checking on already-tracked repos — that's release_watcher.",
});
