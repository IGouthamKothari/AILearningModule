
import OpenAI from "openai";

// Load env vars if needed, but in this environemnt they might be loaded automatically or we rely on process.env
// If this fails we might need 'dotenv'
// import 'dotenv/config'; 

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

async function testImageGen() {
    console.log("🎨 Testing DALL-E 3 Generation...");

    try {
        const prompt = "A clear, educational diagram of a Binary Search Tree with nodes and edges, flat design.";
        console.log(`Sending Prompt: "${prompt}"`);

        const response = await openai.images.generate({
            model: "dall-e-3",
            prompt: prompt,
            n: 1,
            size: "1024x1024"
        });
        const data = response.data ?? [];
        const url = data[0]?.url;

        if (url) {
            console.log("\n✅ SUCCESS! Image Generated.");
            console.log(`preview url: ${url}`);
        } else {
            console.error("❌ FAILED: No URL returned.");
        }

    } catch (e) { // Type check fix: e is unknown
        if (e instanceof Error) {
            console.error("❌ ERROR:", e.message);
        } else {
            console.error("❌ ERROR:", String(e));
        }
    }
}

testImageGen();
