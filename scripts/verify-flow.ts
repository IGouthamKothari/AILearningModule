
// Basic manual verification script
import { generateSystemPrompt, getOptimizedHistory } from "../lib/context-manager";
import { getStudentStats } from "../lib/analytics";

// Mock DB for analytics
// We can't easily import `db` here without Next.js context unless we configure it, 
// so for this script we might need to mock the db module or just test the pure function parts.
// Actually, `getStudentStats` depends on `db`. 

async function runVerification() {
    console.log("=== Running Verification Script ===");

    // 1. Test Context Manager (Pure Functions)
    console.log("\n[1] Testing Context Manager...");
    const prompt = generateSystemPrompt(
        "Module A", "Desc", "Concept A", "Config",
        { learningStyle: "Visual", weaknesses: ["Math"] }
    );

    if (prompt.includes("Visual") && prompt.includes("Math")) {
        console.log("✅ generateSystemPrompt: PASSED");
    } else {
        console.error("❌ generateSystemPrompt: FAILED");
    }

    const messages = Array(20).fill({ role: 'user', content: 'msg' });
    const optimized = getOptimizedHistory(messages, 5);
    if (optimized.length === 5) {
        console.log("✅ getOptimizedHistory: PASSED");
    } else {
        console.error("❌ getOptimizedHistory: FAILED");
    }

    // 2. Test Analytics (Need to mock DB or just trust the earlier unit test logic if we can't run it)
    // Since we are running with ts-node, we might have issues with `@/lib/db` alias if not configured.
    // Let's rely on the pure function tests primarily here.

    console.log("\n=== Verification Complete ===");
}

runVerification();
