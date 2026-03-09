
'use server';

import { GoogleGenerativeAI } from "@google/generative-ai";
import db from "@/lib/db";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || "");

export async function generateContextualImage(assignmentId: string) {
    const session = await auth();
    if (!session?.user) throw new Error("Unauthorized");

    // Get connection
    const history = await db.chatMessage.findMany({
        where: { assignmentId },
        orderBy: { createdAt: 'desc' },
        take: 3
    });

    const contextMessages = history.reverse().map(m => `${m.role}: ${m.content}`).join("\n");

    // 1. Generate Image Prompt using Gemini 1.5 Flash
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent([
        "You are a visual learning assistant. Based on the conversation, create a specific, detailed prompt to visualize the core concept being discussed. Output ONLY the prompt string. If no clear concept, output 'A generic learning abstract background'.",
        `Context:\n${contextMessages}\n\nGenerate Visual Prompt:`
    ]);
    const imagePrompt = result.response.text();

    // 2. Generate Image
    return await generateImageFromPrompt(assignmentId, imagePrompt, "Contextual Auto-Gen");
}

export async function checkAndGenerateVisual(assignmentId: string) {
    const session = await auth();
    if (!session?.user) return { success: false };

    // Get context
    const history = await db.chatMessage.findMany({
        where: { assignmentId },
        orderBy: { createdAt: 'desc' },
        take: 4
    });

    const context = history.reverse().map(m => `${m.role}: ${m.content}`).join("\n");

    // Decision Step: Gemini 1.5 Flash (with fallback)
    let decision = "NO";
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const result = await model.generateContent([
            "You are a visual learning analyzer. Determine if the last explanation needs a visual diagram to be understood better. If YES, output a specific prompt. If NO (for simple text/greetings), output 'NO'. Focus on complex concepts.",
            `Context: ${context}`
        ]);
        decision = result.response.text();
    } catch (e) {
        console.error("Gemini Flash failed, trying Pro:", e);
        try {
            // Fallback to Pro if Flash unavailable
            const model = genAI.getGenerativeModel({ model: "gemini-pro" });
            const result = await model.generateContent([
                "Does this need a diagram? YES (prompt) or NO.",
                `Context: ${context}`
            ]);
            decision = result.response.text();
        } catch (e2) {
            console.error("Gemini Pro also failed:", e2);
            return { success: false, reason: "API Error" };
        }
    }

    if (decision.includes("NO") && decision.length < 10) {
        return { success: false, reason: "Not needed" };
    }

    return await generateImageFromPrompt(assignmentId, decision, "Smart Auto-Gen");
}

// Shared helper for Imagen 3 Generation (via REST)
export async function generateImageFromPrompt(assignmentId: string, prompt: string, source: string = "AI") {
    try {
        const apiKey = process.env.GOOGLE_API_KEY;
        const url = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-001:predict?key=${apiKey}`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                instances: [{ prompt: `Educational diagram: ${prompt}` }],
                parameters: {
                    sampleCount: 1,
                    aspectRatio: "1:1"
                }
            })
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(`Imagen API Error: ${errText}`);
        }

        const data = await response.json();
        const base64Image = data.predictions?.[0]?.bytesBase64Encoded;

        if (!base64Image) throw new Error("No image returned from Imagen");

        const imageUrl = `data:image/png;base64,${base64Image}`;

        // Save to Chat History
        await db.chatMessage.create({
            data: {
                assignmentId,
                role: 'assistant',
                content: imageUrl,
                type: 'image'
            } as any
        });

        revalidatePath(`/dashboard/chat/${assignmentId}`);
        return { success: true, url: imageUrl };

    } catch (error) {
        console.error("Gemini Image generation failed:", error);
        return { success: false, message: "Failed to generate image." };
    }
}
