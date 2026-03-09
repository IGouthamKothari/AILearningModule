'use server';

import OpenAI from "openai";

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export async function autofillModule(title: string) {
    if (!title) return null;

    try {
        const response = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
                {
                    role: "system",
                    content: "You are an expert curriculum designer. Generate module details based on the title provided."
                },
                {
                    role: "user",
                    content: `Generate a JSON object for a learning module titled: "${title}".
                    
                    Format:
                    {
                        "description": "A concise, engaging description (max 2 sentences).",
                        "concepts": ["Concept 1", "Concept 2", "Concept 3", "Concept 4"],
                        "promptConfig": {
                            "systemParams": "You are a specialized tutor for ${title}...",
                            "strictness": "moderate",
                            "initialMessage": "Hello! Ready to learn about ${title}?"
                        }
                    }
                    `
                }
            ],
            response_format: { type: "json_object" }
        });

        const content = JSON.parse(response.choices[0]?.message?.content || "{}");
        return content;
    } catch (error) {
        console.error("Autofill Error:", error);
        return null;
    }
}
