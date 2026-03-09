'use server';

import { auth } from "@/auth";
import db from "@/lib/db";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || "");

// Cache for chat summaries to avoid re-summarizing
const summaryCache = new Map<string, string>();

async function getChatSummary(assignmentId: string, moduleTitle: string, concepts: string) {
    // Check cache first
    if (summaryCache.has(assignmentId)) {
        return summaryCache.get(assignmentId)!;
    }

    // Get chat history
    const chatHistory = await db.chatMessage.findMany({
        where: {
            assignmentId,
            type: 'text' // Only text, not images
        },
        orderBy: { createdAt: 'asc' },
        select: {
            role: true,
            content: true
        }
    });

    if (chatHistory.length === 0) {
        return "No conversation yet.";
    }

    // Build condensed context (last 20 messages or 4000 chars, whichever is smaller)
    const recentMessages = chatHistory.slice(-20);
    const chatText = recentMessages
        .map(msg => `${msg.role}: ${msg.content}`)
        .join('\n')
        .substring(0, 4000);

    // Generate intelligent summary
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const summaryPrompt = `Analyze this student learning session and create a concise summary focusing on:
1. Key concepts discussed
2. Student's understanding level for each concept
3. Questions asked and answers given
4. Any misconceptions or struggles
5. Overall engagement pattern

Module: ${moduleTitle}
Expected Concepts: ${concepts}

Chat:
${chatText}

Provide a structured summary in 200 words or less.`;

    try {
        const result = await model.generateContent(summaryPrompt);
        const summary = result.response.text();

        // Cache the summary
        summaryCache.set(assignmentId, summary);

        return summary;
    } catch (error) {
        console.error('Error generating summary:', error);
        return chatText; // Fallback to raw text if summarization fails
    }
}

export async function askAboutStudent(assignmentId: string, question: string) {
    const session = await auth();
    if (!session?.user || session.user.role !== 'MENTOR') {
        throw new Error("Unauthorized");
    }

    // Get assignment info
    const assignment = await db.assignment.findUnique({
        where: { id: assignmentId },
        include: {
            module: {
                select: {
                    title: true,
                    concepts: true
                }
            }
        }
    });

    if (!assignment) throw new Error("Assignment not found");

    // Get smart summary instead of full chat
    const summary = await getChatSummary(
        assignmentId,
        assignment.module.title,
        assignment.module.concepts
    );

    // Use AI to answer mentor's question based on summary
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `You are an educational analyst helping a mentor understand student progress.

Module: ${assignment.module.title}
Concepts: ${assignment.module.concepts}

Learning Session Summary:
${summary}

Mentor's Question: "${question}"

Provide a concise, professional answer (under 150 words) based on the summary. Focus on:
- Specific evidence from the session
- Clear assessment of understanding
- Actionable insights

If the summary doesn't contain enough information to answer, say so clearly.`;

    try {
        const result = await model.generateContent(prompt);
        const answer = result.response.text();

        return { success: true, answer };
    } catch (error) {
        console.error('Error asking about student:', error);
        return { success: false, error: 'Failed to analyze student progress' };
    }
}
