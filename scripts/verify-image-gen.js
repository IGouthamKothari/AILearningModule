
const OpenAI = require("openai");

// Manually load .env if not present, but Next.js usually handles it. 
// For a standalone script, we might need to rely on the shell's env or use dotenv.
// Let's assume the user has the key in their environment or we can try to read it.
// Actually, `ts-node` didn't load .env automatically. 
// I'll try to use `dotenv` if installed, or just read it from the file manually if needed.
// But first, let's try assuming process.env is populated by the runner or default behavior.

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

async function run() {
    console.log("🎨 Generating Test Image (DALL-E 3)...");
    try {
        const response = await openai.images.generate({
            model: "dall-e-3",
            prompt: "A futuristic classroom with AI robots teaching students, digital art style.",
            n: 1,
            size: "1024x1024"
        });

        console.log("\n✅ SUCCESS!");
        console.log("Image URL:", response.data[0].url);
    } catch (e) {
        console.error("❌ Error:", e.message);
        if (e.message.includes("API key")) {
            console.error("💡 Hint: Make sure OPENAI_API_KEY is allowed for DALL-E.");
        }
    }
}

run();
