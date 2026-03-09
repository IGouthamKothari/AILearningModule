
'use server';

import OpenAI from "openai";
import db from "@/lib/db";
import { revalidatePath } from "next/cache";

// Use OpenAI for grading (Gemini API has access issues)
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

export async function gradeAssignment(assignmentId: string) {
    console.log(`Starting grading for ${assignmentId}...`);

    // 1. Fetch Context
    const assignment = await db.assignment.findUnique({
        where: { id: assignmentId },
        include: {
            module: true,
            chatHistory: {
                orderBy: { createdAt: 'asc' }
            }
        }
    });

    if (!assignment) throw new Error("Assignment not found");

    // 2. Prepare Context for AI
    const historyText = assignment.chatHistory.map(m => `${m.role.toUpperCase()}: ${m.content}`).join("\n");
    const concepts = assignment.module.concepts; // JSON string of concepts

    const prompt = `
    You are an expert strict academic grader.
    Target Concepts: ${concepts}

    Student's Chat Session:
    ${historyText}

    Task:
    Evaluate the student's understanding based strictly on the chat history.
    
    Output strictly valid JSON (no markdown) with this structure:
    {
        "score": number (0-100),
        "confidence": number (0.0-1.0),
        "details": {
            "concept_scores": { "ConceptName": score, ... },
            "strengths": ["string", ...],
            "weaknesses": ["string", ...],
            "feedback": "Overall summary for the student"
        }
    }
    `;

    try {
        // Use OpenAI GPT-4o with JSON mode
        console.log('📡 Calling OpenAI API for grading...');

        const response = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
                { role: "system", content: "You are an expert academic grader. Always respond with valid JSON." },
                { role: "user", content: prompt }
            ],
            response_format: { type: "json_object" },
            temperature: 0.3
        });

        console.log('✅ OpenAI API call successful');

        const text = response.choices[0]?.message?.content || "{}";
        console.log('📝 Response text length:', text.length);

        const data = JSON.parse(text);
        console.log('✅ JSON parsing successful. Score:', data.score);

        // 3. Save to DB
        // Check if exists first
        console.log('💾 Checking for existing evaluation...');
        const existing = await db.evaluationReport.findUnique({
            where: { assignmentId }
        });

        if (existing) {
            console.log('📝 Updating existing evaluation...');
            await db.evaluationReport.update({
                where: { assignmentId },
                data: {
                    score: data.score,
                    confidence: data.confidence,
                    details: JSON.stringify(data.details)
                }
            });
            console.log('✅ Evaluation updated');
        } else {
            console.log('📝 Creating new evaluation...');
            await db.evaluationReport.create({
                data: {
                    assignmentId,
                    score: data.score,
                    confidence: data.confidence,
                    details: JSON.stringify(data.details)
                }
            });
            console.log('✅ Evaluation created');
        }

        console.log(`✅ Grading complete: Score ${data.score}`);
        revalidatePath(`/dashboard/mentor/evaluations/${assignmentId}`);
        revalidatePath('/dashboard');
        revalidatePath('/dashboard/profile');
        return { success: true, score: data.score };

    } catch (e: any) {
        console.error("💥 Grading Failed at:", e.stack || e);
        console.error("Error details:", {
            message: e.message,
            name: e.name,
            code: e.code
        });
        return { success: false, error: e.message || "Failed to grade" };
    }
}
