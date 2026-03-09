
import { auth } from "@/auth";
import db from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { ScoreChart, ConceptBar } from "@/components/evaluation/score-chart";
import { RecommendationCard } from "@/components/evaluation/recommendation-card";
import Link from "next/link";

async function getModuleProgress(userId: string, moduleId: string) {
    const assignment = await db.assignment.findFirst({
        where: {
            studentId: userId,
            moduleId: moduleId
        },
        include: {
            module: true,
            evaluation: true
        }
    });

    return assignment;
}

export default async function ModuleProgressPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) redirect("/login");

    const { id } = await params;
    const assignment = await getModuleProgress(session.user.id || "", id);

    if (!assignment) notFound();

    const evalData = assignment.evaluation
        ? JSON.parse(assignment.evaluation.details)
        : null;

    // Simulate AI recommendations based on weaknesses (in a real app, generate these via LLM)
    const recommendations = (evalData?.weaknesses || []).map((w: string, i: number) => ({
        title: `Improve: ${w}`,
        description: `Deep dive into ${w} to strengthen your understanding. Try reviewing the core concepts again.`,
        type: i % 2 === 0 ? "article" : "video"
    }));

    return (
        <div className="min-h-screen bg-gray-950 text-white p-8">
            <header className="mb-8 border-b border-gray-800 pb-4">
                <Link href="/dashboard" className="text-sm text-gray-500 hover:text-white mb-2 block">← Back to Dashboard</Link>
                <h1 className="text-3xl font-bold text-white">{assignment.module.title}</h1>
                <p className="text-gray-400">Your Progress Report</p>
            </header>

            {!assignment.evaluation ? (
                <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 text-center">
                    <h3 className="text-xl font-bold text-gray-300 mb-2">In Progress...</h3>
                    <p className="text-gray-500 mb-6">Complete the assignment to unlock your personalized progress report and recommendations.</p>
                    <Link href={`/dashboard/chat/${assignment.id}`} className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-medium transition">
                        Continue Assignment
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left: Score & Concepts */}
                    <div className="space-y-6">
                        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 flex flex-col items-center">
                            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-6">Your Score</h3>
                            <ScoreChart score={assignment.evaluation.score || 0} size="lg" />
                            <div className="mt-4 text-center">
                                <p className="text-gray-400 text-sm">Great effort! Keep pushing.</p>
                            </div>
                        </div>

                        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
                            <h3 className="text-lg font-bold mb-4 text-white">Concept Mastery</h3>
                            <div className="space-y-4">
                                {Object.entries(evalData.concept_scores || {}).map(([concept, score]: [string, any]) => (
                                    <ConceptBar key={concept} label={concept} score={Number(score)} />
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Right: Recommendations & Feedback */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8">
                            <h3 className="text-lg font-bold mb-6 text-white flex items-center gap-2">
                                🎯 Recommended Next Steps
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {recommendations.length > 0 ? recommendations.map((rec: any, i: number) => (
                                    <RecommendationCard key={i} {...rec} />
                                )) : (
                                    <p className="text-gray-500 col-span-2">You're doing great! No specific recommendations at this time.</p>
                                )}
                            </div>
                        </div>

                        <div className="bg-blue-900/10 border border-blue-800/30 rounded-2xl p-6">
                            <h3 className="text-lg font-bold text-blue-400 mb-3">Keep Going! 🚀</h3>
                            <p className="text-gray-300 leading-relaxed">
                                {evalData.feedback}
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
