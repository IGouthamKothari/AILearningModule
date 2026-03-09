
const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config({ path: '.env' });

async function listModels() {
    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
    // Since SDK might not expose listModels directly easily without exploring docs, 
    // I'll try to just run a generation with a known stable model to verify auth first,
    // and print the error if it fails which might container suggestions.
    // Actually, checking docs, listModels usually via fetch REST or similar if SDK doesn't have it.
    // But let's try 'gemini-1.5-flash-001' which is often the strict ID.

    console.log("Checking model: gemini-1.5-flash-001");
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-001" });
        const result = await model.generateContent("Hello");
        console.log("✅ gemini-1.5-flash-001 works!");
        console.log(result.response.text());
    } catch (e) {
        console.error("❌ gemini-1.5-flash-001 failed:", e.message);
    }

    console.log("\nChecking model: gemini-pro");
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        const result = await model.generateContent("Hello");
        console.log("✅ gemini-pro works!");
    } catch (e) {
        console.error("❌ gemini-pro failed:", e.message);
    }
}

listModels();
