import db from "@/lib/db";
import OpenAI from "openai";

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

// Helper to map concepts to high-level categories
function mapToCategory(concept: string): string {
    const c = concept.toLowerCase();
    if (c.includes('basic') || c.includes('syntax') || c.includes('intro') || c.includes('core')) return 'Fundamentals';
    if (c.includes('table') || c.includes('schema') || c.includes('key') || c.includes('ddl') || c.includes('type') || c.includes('structure')) return 'Structure';
    if (c.includes('query') || c.includes('select') || c.includes('dml') || c.includes('filter') || c.includes('where') || c.includes('join') || c.includes('union') || c.includes('operation')) return 'Operations';
    if (c.includes('optimization') || c.includes('index') || c.includes('performance') || c.includes('speed') || c.includes('efficient')) return 'Performance';
    if (c.includes('security') || c.includes('design') || c.includes('practice') || c.includes('pattern') || c.includes('strategy')) return 'Strategy';
    return 'Fundamentals'; // Default
}

export async function getStudentStats(userId: string) {
    const assignments = await db.assignment.findMany({
        where: {
            studentId: userId,
            status: { in: ["COMPLETED", "REVIEW_REQUESTED"] }
        },
        include: {
            evaluation: true,
            module: true
        }
    });

    const completedAssignments = assignments.filter((a: any) => a.status === 'COMPLETED' && a.evaluation);
    const pendingReviews = assignments.filter((a: any) => a.status === 'REVIEW_REQUESTED').length;

    // Define fixed categories
    const categories = ['Fundamentals', 'Structure', 'Operations', 'Performance', 'Strategy'];
    const categoryScores: Record<string, { total: number, count: number }> = {};
    categories.forEach(cat => categoryScores[cat] = { total: 0, count: 0 });

    if (completedAssignments.length === 0 && pendingReviews === 0) {
        return {
            totalAssignments: 0,
            pendingReviews: 0,
            averageScore: 0,
            topConcepts: [],
            areasForImprovement: [],
            skillRadarData: categories.map(cat => ({ category: cat, score: 50 })), // Default mid-line
            modules: []
        };
    }

    let totalScore = 0;
    const individualConceptScores: Record<string, { total: number, count: number }> = {};

    completedAssignments.forEach(a => {
        if (!a.evaluation) return;
        const details = JSON.parse(a.evaluation.details);

        totalScore += a.evaluation.score || 0;

        // Aggregate scores into categories and track individual concepts
        Object.entries(details.concept_scores || {}).forEach(([concept, score]: [string, any]) => {
            const cat = mapToCategory(concept);
            const numScore = Number(score);

            // Category aggregation
            categoryScores[cat].total += numScore;
            categoryScores[cat].count += 1;

            // Individual concept tracking (for top/bottom lists)
            if (!individualConceptScores[concept]) individualConceptScores[concept] = { total: 0, count: 0 };
            individualConceptScores[concept].total += numScore;
            individualConceptScores[concept].count += 1;
        });
    });

    const averageScore = completedAssignments.length > 0 ? Math.round(totalScore / completedAssignments.length) : 0;

    // Process individual concepts for lists
    const processedConcepts = Object.entries(individualConceptScores).map(([name, data]) => ({
        name,
        score: Math.round((data.total / data.count) * 10) / 10
    })).sort((a, b) => b.score - a.score);

    // Prepare Skill Radar Data
    const skillRadarData = categories.map(cat => {
        const data = categoryScores[cat];
        return {
            category: cat,
            score: data.count > 0 ? Math.round(data.total / data.count) : 50 // Default 50 if no modules touched this area
        };
    });

    return {
        totalAssignments: completedAssignments.length,
        pendingReviews,
        averageScore,
        topConcepts: processedConcepts.slice(0, 3),
        areasForImprovement: processedConcepts.reverse().slice(0, 3),
        skillRadarData,
        modules: assignments.map(a => ({
            id: a.id,
            moduleId: a.module.id,
            title: a.module.title,
            score: a.evaluation?.score,
            status: a.status,
            date: a.evaluation?.createdAt || a.updatedAt
        }))
    };
}

export async function generateLearningInsights(stats: any) {
    if (!stats) return "Ready to start your journey? Pick a module below!";

    if (stats.totalAssignments === 0) {
        return "Welcome! 🚀 Your AI Coach is ready. \n1. Pick a module below to start. \n2. Chat to learn concepts. \n3. Ask for visuals if stuck! \n\nLet's get your mastery score up from 0%!";
    }

    const prompt = `
    Analyze this student's performance data:
    Average Score: ${stats.averageScore}
    Strongest Concepts: ${stats.topConcepts.map((c: any) => c.name).join(", ")}
    Weakest Concepts: ${stats.areasForImprovement.map((c: any) => c.name).join(", ")}
    
    Provide 3 concise, motivating tips for this student to improve. Focus on their weak areas but celebrate their strengths.
    Format as a simple bulleted list.
    `;

    try {
        const response = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [{ role: "system", content: prompt }],
        });
        return response.choices[0]?.message?.content;
    } catch (e) {
        console.error(e);
        return "Unable to generate insights at this moment.";
    }
}

export async function generateMentorBriefing(history: any[], concepts: string) {
    const historyText = history.map(h => `${h.role}: ${h.content}`).join("\n");
    const prompt = `
    Analyze this student's chat history for a learning module on: ${concepts}
    
    Student Chat History:
    ${historyText.substring(0, 5000)} // Truncate to avoid token limits

    Provide a professional briefing for the mentor. DO NOT quote the chat directly.
    Focus on:
    1. Student's Engagement Level (High/Medium/Low)
    2. conceptual Understanding (Summary of what they grasped vs missed)
    3. Learning Traits (e.g., curious, rushes through, asks good questions)
    4. Recommendation (Approve or Request Redo with specific reason)

    Format as JSON:
    {
        "engagement": "string",
        "understanding_summary": "string",
        "traits": ["string", "string"],
        "recommendation": "string"
    }
    `;

    try {
        const response = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [{ role: "system", content: "You are an expert pedagogical analyst." }, { role: "user", content: prompt }],
            response_format: { type: "json_object" }
        });
        return JSON.parse(response.choices[0]?.message?.content || "{}");
    } catch (e) {
        console.error(e);
        return null;
    }
}

export async function getMentorStats(mentorId: string) {
    const modules = await db.module.findMany({
        where: { creatorId: mentorId },
        include: { assignments: { include: { evaluation: true } } }
    });

    if (modules.length === 0) return null;

    let totalStudents = new Set();
    let pendingReviews = 0;
    let totalScoreSum = 0;
    let totalEvaluated = 0;

    modules.forEach(m => {
        m.assignments.forEach(a => {
            totalStudents.add(a.studentId);
            if (a.status === 'REVIEW_REQUESTED') pendingReviews++;
            if (a.evaluation?.score) {
                totalScoreSum += a.evaluation.score;
                totalEvaluated++;
            }
        });
    });

    return {
        modulesCreated: modules.length,
        totalStudents: totalStudents.size,
        pendingReviews,
        averageClassScore: totalEvaluated > 0 ? Math.round(totalScoreSum / totalEvaluated) : 0,
        recentModules: modules.slice(0, 3)
    };
}
