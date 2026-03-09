
'use server';

import OpenAI from "openai";
import db from "@/lib/db";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { generateSystemPrompt, getOptimizedHistory } from "@/lib/context-manager";

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export async function sendMessage(assignmentId: string, message: string) {
    const session = await auth();
    if (!session?.user) throw new Error("Unauthorized");

    // Verify assignment belongs to student
    const assignment = await db.assignment.findUnique({
        where: { id: assignmentId },
        include: { module: true, student: { include: { profile: true } } }
    });

    if (!assignment || assignment.studentId !== session.user.id) {
        throw new Error("Assignment not found or unauthorized");
    }

    // Save student message
    await db.chatMessage.create({
        data: {
            assignmentId,
            role: 'user',
            content: message
        }
    });

    // Fetch history for context
    const history = await db.chatMessage.findMany({
        where: { assignmentId },
        orderBy: { createdAt: 'asc' }
    });

    // Format concepts for the prompt
    let conceptsList = "";
    try {
        conceptsList = JSON.parse(assignment.module.concepts).join(", ");
    } catch (e) {
        conceptsList = assignment.module.concepts;
    }

    // Parse Student Profile
    let studentProfile = null;
    if (assignment.student.profile?.traits) {
        try {
            studentProfile = JSON.parse(assignment.student.profile.traits);
        } catch (e) {
            console.error("Failed to parse student profile traits");
        }
    }

    // Generate Dynamic System Prompt
    let systemInstruction = generateSystemPrompt(
        assignment.module.title,
        assignment.module.description,
        conceptsList,
        assignment.module.promptConfig,
        studentProfile
    );

    if (assignment.mentorFeedback) {
        systemInstruction += `\n\nCRITICAL MENTOR FEEDBACK (ACTION REQUIRED): The student has been asked to REDO this module. Feedback: "${assignment.mentorFeedback}".\nAdjust your teaching to focus specifically on addressing this feedback. verify their understanding of these specific points before moving on.`;
    }

    // Get Optimized History (Context Windowing)
    const contextMessages = getOptimizedHistory(history);

    // Prepare messages for OpenAI
    const apiMessages: any[] = [
        { role: "system", content: systemInstruction },
        ...contextMessages
    ];

    // Define Tools
    const tools: any[] = [
        {
            type: "function",
            function: {
                name: "generate_visual_aid",
                description: "Generate an educational image or diagram to explain a complex concept. Use this ONLY when a visual representation would significantly help the student understand. Do not use for simple text answers.",
                parameters: {
                    type: "object",
                    properties: {
                        prompt: {
                            type: "string",
                            description: "A detailed description of the educational diagram to generate."
                        }
                    },
                    required: ["prompt"]
                }
            }
        }
    ];

    try {
        const response = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: apiMessages,
            temperature: assignment.module.promptConfig ? 0.7 : 0.5,
            tools: tools,
            tool_choice: "auto" // Let AI decide
        });

        const responseMessage = response.choices[0].message;

        let finalContent = responseMessage.content || "";

        // Check for Tool Calls
        if (responseMessage.tool_calls) {
            for (const toolCall of responseMessage.tool_calls as any[]) {
                if (toolCall.function?.name === "generate_visual_aid") {
                    const args = JSON.parse(toolCall.function.arguments);
                    console.log("🎨 AI Decided to Auto-Generate Visual:", args.prompt);

                    // Execute Generation
                    // We import dynamically to avoid circular dep issues if any, but regular import is fine here
                    const { generateImageFromPrompt } = await import("./image");
                    await generateImageFromPrompt(assignmentId, args.prompt);

                    if (!finalContent) {
                        finalContent = "I've created a visual diagram to help explain this concept better.";
                    }
                }
            }
        }

        if (!finalContent) finalContent = "I've generated a visual for you.";

        // Save AI Response
        await db.chatMessage.create({
            data: {
                assignmentId,
                role: 'assistant',
                content: finalContent
            }
        });

        revalidatePath(`/dashboard/chat/${assignmentId}`);
        return { message: finalContent };
    } catch (error) {
        console.error(error);
        return { message: "Error communicating with AI mentor." };
    }
}

import { evaluateAssignment } from "@/lib/evaluation";

// ... existing code ...

export async function evaluateSession(assignmentId: string) {
    const session = await auth();
    if (!session?.user) throw new Error("Unauthorized");

    // Security check to ensure assignment belongs to user
    const assignment = await db.assignment.findUnique({
        where: { id: assignmentId },
    });

    if (!assignment || assignment.studentId !== session.user.id) {
        throw new Error("Unauthorized");
    }

    const result = await evaluateAssignment(assignmentId);
    revalidatePath(`/dashboard/chat/${assignmentId}`);
    return result;
}

export async function getChatHistory(assignmentId: string) {
    const session = await auth();
    if (!session?.user) throw new Error("Unauthorized");

    return await db.chatMessage.findMany({
        where: { assignmentId },
        orderBy: { createdAt: 'asc' }
    });
}
