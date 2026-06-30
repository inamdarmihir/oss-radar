import { qdrant } from "../lib/qdrant-client.js";
async function main() {
    const collections = await qdrant.getCollections();
    const existingNames = collections.collections.map((c) => c.name);
    if (!existingNames.includes("watchlist")) {
        console.log("Creating watchlist collection...");
        await qdrant.createCollection("watchlist", {
            vectors: {
                size: 1536,
                distance: "Cosine",
            },
        });
        console.log("Watchlist collection created.");
    }
    else {
        console.log("Watchlist collection already exists.");
    }
    if (!existingNames.includes("findings")) {
        console.log("Creating findings collection...");
        await qdrant.createCollection("findings", {
            vectors: {
                size: 1536,
                distance: "Cosine",
            },
        });
        console.log("Findings collection created.");
    }
    else {
        console.log("Findings collection already exists.");
    }
}
main().catch(console.error);
