
import { auth } from "@/auth";
import { getStudentStats, generateLearningInsights } from "@/lib/analytics";
import { ScoreChart, ConceptBar } from "@/components/evaluation/score-chart";
import { getAssignmentDeadlineStatus } from "@/lib/deadlines";
import { redirect } from "next/navigation";
import db from "@/lib/db";
import Link from "next/link";

export const dynamic = 'force-dynamic'; // Prevent caching to show real-time status

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ studentId?: string }> }) {
    const session = await auth();
    if (!session?.user) redirect("/login");

    const { studentId } = await searchParams;
    const isMentor = session.user.role === 'MENTOR';

    // If Mentor is viewing a specific student
    if (isMentor && studentId) {
        const stats = await getStudentStats(studentId);
        const insights = await generateLearningInsights(stats);

        // Return the Student View structure but maybe with a "Viewing Student: Name" header
        // Reuse the student view logic below, but we need to bypass the "isMentor" return block

        // Let's refactor slightly to allow falling through to student view
    } else if (isMentor) {
        // Show Mentor Stats (Your Class Overview)
        const { getMentorStats } = await import('@/lib/analytics');
        const mentorStats = await getMentorStats(session.user.id || "");

        return (
            <div className="min-h-screen bg-gray-950 text-white p-8">
                <header className="mb-8 border-b border-gray-800 pb-4">
                    <Link href="/dashboard" className="text-sm text-gray-500 hover:text-white mb-2 block">← Back to Dashboard</Link>
                    <h1 className="text-3xl font-bold text-white">Mentor Profile</h1>
                    <p className="text-gray-400">Classroom overview and performance metrics.</p>
                </header>

                {!mentorStats ? (
                    <div className="text-center py-12 bg-gray-900 rounded-2xl border border-gray-800">
                        <p className="text-gray-400">No data available yet. Create your first module!</p>
                        <Link href="/dashboard/mentor/create" className="text-blue-400 underline mt-2 block">Create Module</Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                        <div className="bg-gray-900 p-6 rounded-2xl border border-gray-800">
                            <h3 className="text-gray-500 text-sm uppercase">Modules Created</h3>
                            <div className="text-3xl font-bold text-white mt-1">{mentorStats.modulesCreated}</div>
                        </div>
                        <div className="bg-gray-900 p-6 rounded-2xl border border-gray-800">
                            <h3 className="text-gray-500 text-sm uppercase">Total Students</h3>
                            <div className="text-3xl font-bold text-blue-400 mt-1">{mentorStats.totalStudents}</div>
                        </div>
                        <div className="bg-gray-900 p-6 rounded-2xl border border-gray-800">
                            <h3 className="text-gray-500 text-sm uppercase">Pending Reviews</h3>
                            <div className={`text-3xl font-bold mt-1 ${mentorStats.pendingReviews > 0 ? 'text-yellow-400 animate-pulse' : 'text-gray-400'}`}>
                                {mentorStats.pendingReviews}
                            </div>
                        </div>
                        <div className="bg-gray-900 p-6 rounded-2xl border border-gray-800">
                            <h3 className="text-gray-500 text-sm uppercase">Avg. Class Score</h3>
                            <div className="text-3xl font-bold text-green-400 mt-1">{mentorStats.averageClassScore}%</div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // --- STUDENT VIEW ---
    const targetStudentId = studentId || session.user.id || "";
    const stats = await getStudentStats(targetStudentId);
    const insights = await generateLearningInsights(stats);

    // Fetch assignments with module data for deadline calculation
    const assignments = await db.assignment.findMany({
        where: { studentId: targetStudentId },
        include: { module: true },
        orderBy: { updatedAt: 'desc' }
    });

    return (
        <div className="min-h-screen bg-gray-950 text-white p-8">
            <header className="mb-8 border-b border-gray-800 pb-4">
                <Link href="/dashboard" className="text-sm text-gray-500 hover:text-white mb-2 block">← Back to Dashboard</Link>
                <h1 className="text-3xl font-bold text-white">
                    {studentId ? "Student Learning Profile" : "Your Learning Profile"}
                </h1>
                <p className="text-gray-400">
                    {studentId ? "Viewing student progress and growth." : "Track your progress and growth."}
                </p>
            </header>

            {!stats ? (
                <div className="text-center py-12 bg-gray-900 rounded-2xl border border-gray-800">
                    <div className="text-4xl mb-4">🌱</div>
                    <h3 className="text-xl font-bold text-white mb-2">Start your journey!</h3>
                    <p className="text-gray-400">Complete your first module to see your stats here.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Left Col: Core Stats */}
                    <div className="space-y-6">
                        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 flex items-center justify-between">
                            <div>
                                <h3 className="text-gray-400 text-sm uppercase tracking-wider">Average Score</h3>
                                <div className="text-4xl font-bold text-white mt-1">{stats.averageScore}%</div>
                                <div className="text-sm text-gray-500 mt-1">{stats.totalAssignments} Modules Completed</div>
                            </div>
                            <ScoreChart score={stats.averageScore} size="lg" />
                        </div>

                        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
                            <h3 className="text-lg font-bold text-white mb-4">Concept Mastery</h3>
                            <div className="space-y-4">
                                {stats.topConcepts.map((c: any) => (
                                    <ConceptBar key={c.name} label={c.name} score={c.score} />
                                ))}
                                <div className="border-t border-gray-800 my-2"></div>
                                {stats.areasForImprovement.map((c: any) => (
                                    <ConceptBar key={c.name} label={c.name} score={c.score} />
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Right Col: Insights & History */}
                    <div className="space-y-6">
                        <div className="bg-gradient-to-br from-blue-900/40 to-purple-900/40 border border-blue-800/30 rounded-2xl p-6 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-10 text-6xl">🤖</div>
                            <h3 className="text-lg font-bold text-blue-300 mb-3">AI Coach Insights</h3>
                            <div className="text-gray-200 text-sm leading-relaxed prose prose-invert">
                                {insights}
                            </div>
                        </div>

                        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
                            <h3 className="text-lg font-bold text-white mb-4">Recent Modules</h3>
                            <div className="space-y-3">
                                {stats.modules.map((m: any) => {
                                    // Find the assignment for this module to get deadline info
                                    const assignment = assignments.find(a => a.moduleId === m.moduleId);
                                    const deadlineInfo = assignment && m.status === 'IN_PROGRESS'
                                        ? getAssignmentDeadlineStatus(assignment)
                                        : null;

                                    return (
                                        <div key={m.id} className="flex justify-between items-center p-3 hover:bg-gray-800 rounded-lg transition group">
                                            <div className="flex-1">
                                                <a href={`/dashboard/chat/${m.id}`} className="font-medium text-white group-hover:text-blue-400 transition block">
                                                    {m.title}
                                                </a>
                                                <div className="text-xs text-gray-500 flex items-center gap-2">
                                                    <span>{new Date(m.date).toLocaleDateString()}</span>
                                                    {deadlineInfo && (
                                                        <span className={`font-semibold ${deadlineInfo.status === 'OVERDUE' ? 'text-red-400' :
                                                            deadlineInfo.status === 'DUE_SOON' ? 'text-orange-400' :
                                                                'text-green-400'
                                                            }`}>
                                                            • {deadlineInfo.label}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-4">
                                                {isMentor && (m.status === 'REVIEW_REQUESTED' || m.status === 'IN_PROGRESS') ? (
                                                    <a href={`/dashboard/mentor/evaluations/${m.id}`} className="px-3 py-1 text-xs font-semibold text-yellow-500 bg-yellow-900/20 border border-yellow-800 rounded hover:bg-yellow-900/40 transition">
                                                        Review Report ↗
                                                    </a>
                                                ) : (
                                                    <div className={`text-sm font-bold ${m.score !== undefined && m.score !== null ? (
                                                        m.score >= 80 ? 'text-green-400' : m.score >= 60 ? 'text-yellow-400' : 'text-red-400'
                                                    ) : (
                                                        m.status === 'REVIEW_REQUESTED' ? 'text-yellow-400 animate-pulse' : 'text-blue-400'
                                                    )
                                                        }`}>
                                                        {m.score !== undefined && m.score !== null ? `${m.score}%` : (
                                                            m.status === 'REVIEW_REQUESTED' ? 'Pending Review' : 'In Progress'
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
