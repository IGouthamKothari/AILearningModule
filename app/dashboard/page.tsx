import { auth } from '@/auth';
import db from '@/lib/db';
import Link from 'next/link';
import { getAssignmentDeadlineStatus } from '@/lib/deadlines';
import DeleteModuleButton from '@/components/DeleteModuleButton';

export const dynamic = 'force-dynamic'; // Prevent caching to show real-time status

export default async function DashboardPage() {
    const session = await auth();
    const user = session?.user;

    if (!user) return <div className="p-8 text-white">Please log in.</div>;

    const isMentor = user.role === 'MENTOR';

    // Fetch modules based on role
    let myModules: any[] = [];
    let availableModules: any[] = [];

    if (isMentor) {
        myModules = await db.module.findMany({
            where: { creatorId: user.id },
            orderBy: { createdAt: 'desc' },
        });
    } else {
        // Student View
        const assignments = await db.assignment.findMany({
            where: { studentId: user.id },
            include: { module: true, evaluation: true },
            orderBy: { updatedAt: 'desc' },
        });
        myModules = assignments.map((a: any) => ({
            ...a.module,
            assignmentId: a.id,
            status: a.status,
            score: a.evaluation?.score,
            startedAt: a.startedAt
        }));

        const allModules = await db.module.findMany({
            orderBy: { createdAt: 'desc' },
        });

        const assignedModuleIds = new Set(myModules.map(m => m.id));
        availableModules = allModules.filter(m => !assignedModuleIds.has(m.id));
    }

    // Server Action for Start Module
    async function handleStartModule(formData: FormData) {
        'use server';
        const moduleId = formData.get('moduleId') as string;
        const { startModule } = await import('@/app/actions/assignments');
        await startModule(moduleId);
    }

    // Fetch AI Stats for Students
    let studentStats = null;
    let aiInsights = null;
    if (!isMentor && user.id) {
        const { getStudentStats, generateLearningInsights } = await import('@/lib/analytics');
        studentStats = await getStudentStats(user.id);
        if (studentStats) {
            aiInsights = await generateLearningInsights(studentStats);
        }
    }

    return (
        <div className="min-h-screen bg-transparent text-white p-6">
            <header className="flex justify-between items-center mb-8 border-b border-white/10 pb-4 glass-header rounded-xl px-6 py-4">
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
                        {isMentor ? 'Mentor Dashboard' : 'Student Dashboard'}
                    </h1>
                    <p className="text-gray-400">Welcome back, {user.name}</p>
                </div>
                <div className="flex gap-3">
                    {isMentor ? (
                        <>
                            <Link href="/dashboard/mentor" className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition font-semibold text-sm flex items-center gap-2">
                                📊 Student Activity
                            </Link>
                            <Link href="/dashboard/mentor/create" className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition font-semibold text-sm flex items-center gap-2">
                                + Create Module
                            </Link>
                        </>
                    ) : (
                        <Link href="/dashboard/profile" className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition font-semibold text-sm">
                            My Profile
                        </Link>
                    )}
                </div>
            </header>

            <main className="space-y-12">

                {/* AI Insights Section (Student Only) */}
                {!isMentor && studentStats && (
                    <section className="animate-in slide-in-from-top duration-500">
                        <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                            ✨ Smart AI Insights
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Score Card */}
                            <div className="glass-panel p-6 rounded-2xl">
                                <h3 className="text-gray-400 text-sm font-semibold uppercase">Average Mastery</h3>
                                <div className="text-5xl font-bold text-white mt-2">
                                    {studentStats.averageScore}%
                                </div>
                                <div className="mt-4 h-2 bg-gray-800 rounded-full overflow-hidden">
                                    <div className="h-full bg-gradient-to-r from-blue-500 to-green-500" style={{ width: `${studentStats.averageScore}%` }} />
                                </div>
                                {studentStats.pendingReviews > 0 && (
                                    <div className="mt-4 pt-4 border-t border-white/10 text-xs text-yellow-400 font-semibold flex items-center gap-2">
                                        ⏳ {studentStats.pendingReviews} Pending Review{studentStats.pendingReviews > 1 ? 's' : ''}
                                    </div>
                                )}
                            </div>

                            {/* AI Coach */}
                            <div className="glass-panel p-6 rounded-2xl md:col-span-2 relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-4 opacity-10 text-6xl">🤖</div>
                                <h3 className="text-blue-300 text-sm font-bold uppercase mb-2">AI Coach Recommendations</h3>
                                <div className="prose prose-invert text-sm text-gray-300 whitespace-pre-line">
                                    {aiInsights || "Keep completing modules to get personalized advice!"}
                                </div>
                            </div>
                        </div>

                        {/* Advanced AI Analytics Visuals */}
                        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="glass-panel p-6 rounded-2xl">
                                <h4 className="text-white font-bold mb-4 flex items-center gap-2">
                                    📈 Performance Trend
                                </h4>
                                <div className="h-64">
                                    {(() => {
                                        const trendData = studentStats.modules
                                            .filter((m: any) => m.score !== null)
                                            .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime())
                                            .map((m: any) => ({ module: m.title, score: m.score }));

                                        const ScoreTrendChart = require('@/components/charts/ScoreTrendChart').default;
                                        return <ScoreTrendChart data={trendData} />;
                                    })()}
                                </div>
                            </div>

                            <div className="glass-panel p-6 rounded-2xl">
                                <h4 className="text-white font-bold mb-4 flex items-center gap-2">
                                    🕸️ Skill Knowledge Graph
                                </h4>
                                <div className="h-64">
                                    {(() => {
                                        const ConceptRadarChart = require('@/components/charts/ConceptRadarChart').default;
                                        return <ConceptRadarChart data={studentStats.skillRadarData} />;
                                    })()}
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                {/* Section: Upcoming Deadlines (Students Only) */}
                {!isMentor && myModules.length > 0 && (() => {
                    const modulesWithDeadlines = myModules
                        .filter((m: any) => m.status === 'IN_PROGRESS')
                        .map((m: any) => {
                            const mockAssignment: any = { startedAt: m.startedAt, module: m };
                            const deadlineInfo = getAssignmentDeadlineStatus(mockAssignment);
                            return { ...m, deadlineInfo };
                        })
                        .filter((m: any) => m.deadlineInfo !== null)
                        .sort((a: any, b: any) => {
                            const priority: any = { 'OVERDUE': 0, 'DUE_SOON': 1, 'ON_TRACK': 2 };
                            return priority[a.deadlineInfo.status] - priority[b.deadlineInfo.status];
                        });

                    if (modulesWithDeadlines.length === 0) return null;

                    return (
                        <section className="mb-12">
                            <h2 className="text-2xl font-semibold text-white mb-6 flex items-center gap-2">
                                ⏰ Upcoming Deadlines
                                <span className="text-sm font-normal text-gray-400">(Prioritize Your Learning)</span>
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {modulesWithDeadlines.map((module: any) => (
                                    <div
                                        key={module.id}
                                        className={`glass-panel rounded-xl p-5 border-2 transition-all hover:scale-[1.02] ${module.deadlineInfo.status === 'OVERDUE'
                                            ? 'border-red-500/60 bg-red-900/10'
                                            : module.deadlineInfo.status === 'DUE_SOON'
                                                ? 'border-orange-500/60 bg-orange-900/10'
                                                : 'border-green-500/30 bg-green-900/5'
                                            }`}
                                    >
                                        <div className="flex items-start justify-between mb-3">
                                            <h3 className="text-lg font-bold text-white flex-1 line-clamp-1">
                                                {module.title}
                                            </h3>
                                            <span className={`text-2xl ${module.deadlineInfo.status === 'OVERDUE' ? 'animate-pulse' : ''
                                                }`}>
                                                {module.deadlineInfo.status === 'OVERDUE' ? '🔴' :
                                                    module.deadlineInfo.status === 'DUE_SOON' ? '🟠' : '🟢'}
                                            </span>
                                        </div>

                                        <div className={`text-sm font-bold mb-3 ${module.deadlineInfo.status === 'OVERDUE' ? 'text-red-400' :
                                            module.deadlineInfo.status === 'DUE_SOON' ? 'text-orange-400' :
                                                'text-green-400'
                                            }`}>
                                            {module.deadlineInfo.label}
                                        </div>

                                        <p className="text-gray-400 text-xs mb-4 line-clamp-2">
                                            {module.description}
                                        </p>

                                        <Link
                                            href={`/dashboard/chat/${module.assignmentId}`}
                                            className={`block w-full text-center py-2 rounded-lg font-semibold text-sm transition ${module.deadlineInfo.status === 'OVERDUE'
                                                ? 'bg-red-600 hover:bg-red-500 text-white'
                                                : module.deadlineInfo.status === 'DUE_SOON'
                                                    ? 'bg-orange-600 hover:bg-orange-500 text-white'
                                                    : 'bg-green-600 hover:bg-green-500 text-white'
                                                }`}
                                        >
                                            {module.deadlineInfo.status === 'OVERDUE' ? '⚡ Resume Now' : 'Continue Learning'}
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        </section>
                    );
                })()}

                {/* Section 1: My Modules */}
                {/* ... existing module list ... */}
                <section>
                    {/* ... keep logic ... */}
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-semibold text-white">
                            {isMentor ? "Your Created Modules" : "Active Modules"}
                        </h2>
                        {/* ... */}
                    </div>
                    {/* ... reused existing map ... */}
                    {myModules.length === 0 ? (
                        <div className="text-center py-12 bg-white/5 rounded-2xl border border-white/10 border-dashed">
                            <p className="text-gray-400 mb-4">{isMentor ? "You haven't created any modules yet." : "You haven't started any modules yet."}</p>
                            {isMentor && (
                                <Link href="/dashboard/mentor/create" className="text-blue-400 hover:underline">Get started by creating one.</Link>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {myModules.map((module: any) => {
                                // Calculate deadline status if student
                                let deadlineInfo = null;
                                if (!isMentor && module.status === 'IN_PROGRESS') {
                                    // Construct partial assignment object for the helper
                                    const mockAssignment: any = {
                                        startedAt: module.startedAt,
                                        module: module
                                    };
                                    deadlineInfo = getAssignmentDeadlineStatus(mockAssignment);
                                }

                                return (
                                    <div key={module.id} className={`glass-panel rounded-2xl p-6 hover:border-blue-500/50 transition shadow-lg flex flex-col justify-between group relative overflow-hidden ${deadlineInfo?.status === 'OVERDUE' ? 'border-red-500/50 bg-red-900/10' : ''}`}>
                                        <div>
                                            <div className="flex justify-between items-start mb-2">
                                                <h3 className="text-xl font-bold text-white mb-2 group-hover:text-blue-400 transition">{module.title}</h3>
                                                {!isMentor && (
                                                    <div className="flex flex-col items-end gap-1">
                                                        <span className={`text-xs px-2 py-1 rounded-full ${module.status === 'COMPLETED' ? 'bg-green-900/40 text-green-300' :
                                                            module.status === 'REVIEW_REQUESTED' ? 'bg-yellow-900/40 text-yellow-300' :
                                                                'bg-blue-900/40 text-blue-300'
                                                            }`}>
                                                            {module.status === 'REVIEW_REQUESTED' ? 'Pending Review' : module.status}
                                                        </span>
                                                        {deadlineInfo?.status === 'OVERDUE' && (
                                                            <span className="text-[10px] font-bold uppercase tracking-wider text-red-400 bg-red-900/20 px-2 py-0.5 rounded border border-red-800 animate-pulse">
                                                                {deadlineInfo.label}
                                                            </span>
                                                        )}
                                                        {deadlineInfo?.status === 'DUE_SOON' && (
                                                            <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400 bg-orange-900/20 px-2 py-0.5 rounded border border-orange-800">
                                                                {deadlineInfo.label}
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                            <p className="text-gray-400 text-sm mb-4 line-clamp-3">{module.description}</p>
                                        </div>

                                        <div className="mt-4 pt-4 border-t border-white/10 flex justify-between items-center">
                                            {/* ... actions ... */}
                                            {isMentor ? (
                                                <>
                                                    <div className="flex gap-2">
                                                        <Link href={`/dashboard/mentor/modules/${module.id}/edit`} className="text-gray-300 hover:text-white text-xs bg-white/10 hover:bg-white/20 px-3 py-1 rounded transition">
                                                            Edit
                                                        </Link>
                                                        <DeleteModuleButton moduleId={module.id} moduleName={module.title} />
                                                    </div>
                                                    <Link href={`/dashboard/modules/${module.id}`} className="text-blue-400 text-xs hover:text-blue-300 font-medium">
                                                        Details →
                                                    </Link>
                                                </>
                                            ) : (
                                                <>
                                                    {module.score !== undefined && (
                                                        <span className="text-sm font-bold text-gray-300">Score: {module.score}%</span>
                                                    )}
                                                    <Link
                                                        href={module.status === 'COMPLETED' ? `/dashboard/modules/${module.id}/progress` : `/dashboard/chat/${module.assignmentId}`}
                                                        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-bold transition shadow-lg shadow-blue-900/20"
                                                    >
                                                        {module.status === 'COMPLETED' ? 'View Report' : 'Continue Learning'}
                                                    </Link>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </section>

                {/* Section 2: Explore Modules (Students Only) */}
                {!isMentor && (
                    <section>
                        {/* ... existing explore logic ... */}
                        <h2 className="text-xl font-semibold text-white mb-6">Explore New Modules</h2>
                        {availableModules.length === 0 ? (
                            <p className="text-gray-500 italic">No new modules available at the moment.</p>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {availableModules.map((module: any) => (
                                    <div key={module.id} className="glass-panel rounded-2xl p-6 hover:bg-white/5 transition flex flex-col justify-between">
                                        <div>
                                            <h3 className="text-lg font-bold text-white mb-2">{module.title}</h3>
                                            <p className="text-gray-400 text-sm mb-4 line-clamp-2">{module.description}</p>
                                            <div className="flex gap-2 flex-wrap">
                                                {JSON.parse(module.concepts).slice(0, 3).map((c: string) => (
                                                    <span key={c} className="text-xs bg-white/10 text-gray-300 px-2 py-1 rounded border border-white/5">{c}</span>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="mt-6">
                                            <form action={handleStartModule}>
                                                <input type="hidden" name="moduleId" value={module.id} />
                                                <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 rounded-xl transition shadow-lg shadow-indigo-900/20">
                                                    Start Learning
                                                </button>
                                            </form>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                )}
            </main>
        </div>
    );
}
