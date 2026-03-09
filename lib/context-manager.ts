
import { Message } from "postcss"; // Just for type if needed, or use any
// We'll define our own types for clarity
type ChatMessage = {
    role: "user" | "assistant" | "system";
    content: string;
};

interface StudentProfile {
    learningStyle?: string;
    strengths?: string[];
    weaknesses?: string[];
    motivation?: string;
}

export function generateSystemPrompt(
    moduleTitle: string,
    moduleDescription: string,
    concepts: string,
    promptConfig: string,
    studentProfile: StudentProfile | null
): string {
    let profileContext = "";

    if (studentProfile) {
        profileContext = `
STUDENT PROFILE (Adapt your teaching based on this):
- Learning Style: ${studentProfile.learningStyle || "General"}
- Strengths: ${studentProfile.strengths?.join(", ") || "None recorded yet"}
- Areas to Improve: ${studentProfile.weaknesses?.join(", ") || "None recorded yet"}
- Motivation: ${studentProfile.motivation || "High"}

INSTRUCTION: 
- If the student struggles with a concept listed in "Areas to Improve", be extra patient and provide concrete examples.
- Leverage their "Strengths" to explain new concepts (e.g., if they are good at logic, use logical analogies).
`;
    }

    return `
You are an adaptive AI learning mentor.
Module: "${moduleTitle}"
Description: ${moduleDescription}
Concepts: ${concepts}

Mentor Config: ${promptConfig}

${profileContext}

GOAL: Guide the student through the concepts. Assess understanding continuously.
`;
}

export function getOptimizedHistory(
    allMessages: any[], // Type from DB
    maxMessages: number = 10
): ChatMessage[] {
    // 1. Always keep the last N messages
    const recentMessages = allMessages.slice(-maxMessages).map(msg => ({
        role: msg.role as "user" | "assistant",
        content: msg.content
    }));

    // Future enhancement: If allMessages.length > maxMessages, 
    // we could insert a "Summary of previous conversation" message here.

    return recentMessages;
}
