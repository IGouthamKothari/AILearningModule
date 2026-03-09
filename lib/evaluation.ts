import OpenAI from "openai";
import db from "@/lib/db";

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export async function evaluateAssignment(assignmentId: string) {
    const assignment = await db.assignment.findUnique({
        where: { id: assignmentId },
        include: { module: true, student: true }
    });

    if (!assignment) throw new Error("Assignment not found");

    const history = await db.chatMessage.findMany({
        where: { assignmentId },
        orderBy: { createdAt: 'asc' }
    });

    if (history.length < 5) {
        return { skipping: true, reason: "Not enough conversation history" };
    }

    const evaluationPrompt = `
You are an expert educational evaluator.
Your goal is to perform a *continuous assessment* of the student based on their interaction history.
Do NOT just grade their correct answers. Analyze their *learning process*.

Module: "${assignment.module.title}"
Concepts: ${assignment.module.concepts}

Analyze the conversation for:
1. **Questions Asked**: Are they asking deep, insightful questions or just surface-level ones?
2. **Language & Understanding**: 
   - Do they use domain terminology correctly?
   - Does their language sound confident or confused?
   - Are they parroting back answers or synthesizing new thoughts?
3. **progression**: Did their understanding improve over the course of the session?

Provide a structured evaluation in JSON format:
{
  "score": number (0-100), // Overall mastery
  "confidence": number (0-1),
  "details": {
    "concept_scores": { [concept]: number (0-10) },
    "strengths": [string],
    "weaknesses": [string],
    "feedback": string,
    
    // continuous evaluation metrics
    "question_quality": number (0-10), // Depth of inquiry
    "engagement_score": number (0-10), // Active participation
    "communication_style": string, // e.g., "Hesitant but curious", "Confident and precise"
    "learning_trajectory": string // e.g., "Started confused but grasped the core concept by the end"
  }
}
`;

    const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
            { role: "system", content: evaluationPrompt },
            ...history.map((msg) => ({
                role: msg.role === 'user' ? 'user' : 'assistant',
                content: msg.content,
            }) as any), // Cast to satisfy TS if needed, or map properly
        ],
        response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error("No evaluation generated");

    const result = JSON.parse(content);

    // Save evaluation report
    await db.evaluationReport.upsert({
        where: { assignmentId },
        create: {
            assignmentId,
            score: result.score,
            details: JSON.stringify(result.details),
            confidence: result.confidence
        },
        update: {
            score: result.score,
            details: JSON.stringify(result.details),
            confidence: result.confidence,
            createdAt: new Date() // Updates timestamp
        }
    });

    // --- Auto-update Student Profile ---
    try {
        const profile = await db.studentProfile.findUnique({
            where: { userId: assignment.studentId }
        });

        let traits: any = {};
        if (profile?.traits) {
            traits = JSON.parse(profile.traits);
        }

        // Merge strengths (unique)
        const newStrengths = result.details.strengths || [];
        const currentStrengths = traits.strengths || [];
        traits.strengths = Array.from(new Set([...currentStrengths, ...newStrengths])).slice(0, 10); // Keep top 10

        // Merge weaknesses (unique)
        const newWeaknesses = result.details.weaknesses || [];
        const currentWeaknesses = traits.weaknesses || [];
        traits.weaknesses = Array.from(new Set([...currentWeaknesses, ...newWeaknesses])).slice(0, 10);

        // Update communication style if available
        if (result.details.communication_style) {
            traits.communicationStyle = result.details.communication_style;
        }

        await db.studentProfile.upsert({
            where: { userId: assignment.studentId },
            create: {
                userId: assignment.studentId,
                traits: JSON.stringify(traits)
            },
            update: {
                traits: JSON.stringify(traits)
            }
        });
    } catch (e) {
        console.error("Failed to update student profile:", e);
    }

    return result;
}
