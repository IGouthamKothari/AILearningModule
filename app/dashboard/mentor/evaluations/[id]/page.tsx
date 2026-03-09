
import { auth } from "@/auth";
import db from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import { generateMentorBriefing } from "@/lib/analytics";
import ReviewAction from "../../review-action";
import MentorQA from "@/components/MentorQA";
import Link from "next/link";

export default async function MentorEvaluationPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user || session.user.role !== 'MENTOR') redirect("/dashboard");

    const { id } = await params;

    const assignment = await db.assignment.findUnique({
        where: { id },
        include: {
            module: true,
            student: true,
            evaluation: true
        }
    });

    if (!assignment) notFound();

    // If completed, show the stored evaluation
    if (assignment.status === 'COMPLETED' && assignment.evaluation) {
        const details = JSON.parse(assignment.evaluation.details);
        return (
            <div className="min-h-screen bg-gray-950 text-white p-8">
                <div className="max-w-4xl mx-auto">
                    <header className="mb-8 border-b border-gray-800 pb-4">
                        <Link href="/dashboard/mentor" className="text-gray-500 hover:text-white mb-2 block">← Back to Dashboard</Link>
                        <h1 className="text-3xl font-bold text-green-400">Assignment Report</h1>
                        <p className="text-gray-400">
                            Student: <span className="text-white font-semibold">{assignment.student.name}</span> • Module: <span className="text-white font-semibold">{assignment.module.title}</span>
                        </p>
                    </header>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                        <div className="bg-gray-900 p-6 rounded-2xl border border-gray-800">
                            <h3 className="text-gray-500 text-sm uppercase mb-2">Final Score</h3>
                            <div className="text-5xl font-bold text-white">{assignment.evaluation.score}%</div>
                        </div>
                        <div className="bg-gray-900 p-6 rounded-2xl border border-gray-800">
                            <h3 className="text-gray-500 text-sm uppercase mb-2">Strengths</h3>
                            <ul className="list-disc list-inside text-gray-300 space-y-1">
                                {details.strengths?.map((s: string, i: number) => <li key={i}>{s}</li>)}
                            </ul>
                        </div>
                    </div>

                    <div className="bg-gray-900 p-6 rounded-2xl border border-gray-800">
                        <h3 className="text-gray-500 text-sm uppercase mb-4">Detailed Breakdown</h3>
                        <div className="space-y-4">
                            {Object.entries(details.concept_scores || {}).map(([concept, score]: [string, any]) => (
                                <div key={concept} className="flex justify-between items-center bg-black/20 p-3 rounded-lg">
                                    <span className="text-gray-300">{concept}</span>
                                    <span className={`font-bold ${score >= 80 ? 'text-green-400' : 'text-yellow-400'}`}>{score}%</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // If Review Requested, Generate Briefing
    const history = await db.chatMessage.findMany({
        where: { assignmentId: id },
        orderBy: { createdAt: 'asc' }
    });

    const briefing = await generateMentorBriefing(history, assignment.module.concepts);

    return (
        <div className="min-h-screen bg-gray-950 text-white p-8">
            <div className="max-w-3xl mx-auto">
                <header className="mb-8 border-b border-gray-800 pb-4">
                    <Link href="/dashboard/mentor" className="text-gray-500 hover:text-white mb-2 block">← Back to Dashboard</Link>
                    <h1 className="text-3xl font-bold text-yellow-400">Review Request</h1>
                    <p className="text-gray-400">
                        Student: <span className="text-white font-semibold">{assignment.student.name}</span> • Module: <span className="text-white font-semibold">{assignment.module.title}</span>
                    </p>
                </header>

                <div className="bg-blue-900/10 border border-blue-900/30 p-6 rounded-2xl mb-8">
                    <h3 className="text-blue-400 font-bold mb-4 flex items-center gap-2">
                        <span>🤖</span> AI Mentor Briefing
                    </h3>

                    {briefing ? (
                        <div className="space-y-6">
                            <div>
                                <h4 className="text-xs uppercase text-gray-500 font-semibold mb-1">Understanding Summary</h4>
                                <p className="text-gray-200 leading-relaxed">{briefing.understanding_summary}</p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <h4 className="text-xs uppercase text-gray-500 font-semibold mb-1">Engagement</h4>
                                    <div className="text-white font-medium">{briefing.engagement}</div>
                                </div>
                                <div>
                                    <h4 className="text-xs uppercase text-gray-500 font-semibold mb-1">Recommendation</h4>
                                    <div className="text-white font-medium">{briefing.recommendation}</div>
                                </div>
                            </div>

                            <div>
                                <h4 className="text-xs uppercase text-gray-500 font-semibold mb-2">Observed Traits</h4>
                                <div className="flex flex-wrap gap-2">
                                    {briefing.traits?.map((trait: string, i: number) => (
                                        <span key={i} className="bg-gray-800 text-gray-300 text-xs px-2 py-1 rounded-full border border-gray-700">
                                            {trait}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <p className="text-red-400">Unable to generate briefing. Please try refreshing.</p>
                    )}
                </div>

                {/* Mentor Q&A Section */}
                <div className="mb-8">
                    <MentorQA assignmentId={id} />
                </div>

                <div className="bg-gray-900 p-8 rounded-2xl border border-gray-800 text-center">
                    <h3 className="text-xl font-bold text-white mb-2">Make a Decision</h3>
                    <p className="text-gray-400 mb-6 max-w-md mx-auto">
                        Based on the briefing above, decide whether the student has mastered the material or needs to review specific concepts.
                    </p>

                    <div className="flex justify-center">
                        <ReviewAction assignmentId={id} status={assignment.status} />
                    </div>
                </div>
            </div>
        </div>
    );
}
