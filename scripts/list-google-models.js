
const https = require('https');
require('dotenv').config({ path: '.env' });

const apiKey = process.env.GOOGLE_API_KEY;

if (!apiKey) {
    console.error("No GOOGLE_API_KEY found in .env");
    process.exit(1);
}

const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

https.get(url, (res) => {
    let data = '';

    res.on('data', (chunk) => {
        data += chunk;
    });

    res.on('end', () => {
        try {
            const json = JSON.parse(data);
            if (json.error) {
                console.error("API Error:", json.error.message);
            } else if (json.models) {
                console.log("✅ Available 'Flash' Models:");
                json.models.forEach(m => {
                    if (m.name.includes("flash") && m.supportedGenerationMethods.includes("generateContent")) {
                        console.log(`- ${m.name}`);
                    }
                });
            } else {
                console.log("Response:", json);
            }
        } catch (e) {
            console.error("Parse Error:", e);
            console.log("Raw Data:", data);
        }
    });

}).on('error', (err) => {
    console.error("Network Error:", err.message);
});
