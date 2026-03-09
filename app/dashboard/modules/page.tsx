
import { auth } from "@/auth";
import db from "@/lib/db";
import { redirect } from "next/navigation";
import Link from 'next/link';

export default async function ModulesPage() {
    const session = await auth();
    if (!session?.user) redirect("/login");

    const isMentor = session.user.role === 'MENTOR';

    // Fetch Modules
    const modules = await db.module.findMany({
        where: isMentor ? { creatorId: session.user.id } : {},
        include: { _count: { select: { assignments: true } } },
        orderBy: { createdAt: 'desc' }
    });

    // For students, check which modules are already started
    let startedModules = new Map<string, { id: string; status: string }>(); // moduleId -> {assignmentId, status}
    if (!isMentor) {
        const assignments = await db.assignment.findMany({
            where: { studentId: session.user.id },
            select: { moduleId: true, id: true, status: true }
        });
        assignments.forEach(a => startedModules.set(a.moduleId, { id: a.id, status: a.status }));
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center bg-white/5 p-6 rounded-2xl border border-white/10 backdrop-blur-sm">
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
                        {isMentor ? 'My Created Modules' : 'Available Modules'}
                    </h1>
                    <p className="text-gray-400 mt-1">
                        {isMentor ? 'Manage and edit your course content.' : 'Browse and start your learning journey.'}
                    </p>
                </div>
                {isMentor && (
                    <Link href="/dashboard/mentor/create" className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl font-semibold shadow-lg shadow-blue-900/20 transition-all hover:scale-105">
                        + Create New
                    </Link>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {modules.map((module) => {
                    const assignmentInfo = !isMentor ? startedModules.get(module.id) : null;

                    let actionButton;
                    if (isMentor) {
                        actionButton = (
                            <Link href={`/dashboard/modules/${module.id}`} className="text-blue-400 text-sm font-semibold hover:text-blue-300">
                                View Details →
                            </Link>
                        );
                    } else if (assignmentInfo) {
                        // Check status to show correct action
                        if (assignmentInfo.status === 'COMPLETED') {
                            actionButton = (
                                <Link href={`/dashboard/modules/${module.id}/progress`} className="text-sm font-bold text-white bg-green-600 hover:bg-green-500 px-4 py-2 rounded-lg transition-colors shadow-lg shadow-green-900/20">
                                    View Report →
                                </Link>
                            );
                        } else {
                            actionButton = (
                                <Link href={`/dashboard/chat/${assignmentInfo.id}`} className="text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg transition-colors shadow-lg shadow-blue-900/20">
                                    Continue →
                                </Link>
                            );
                        }
                    } else {
                        actionButton = (
                            <form action={async () => {
                                'use server';
                                const { startModule } = await import('@/app/actions/assignments');
                                const res = await startModule(module.id);
                                if (res.success) redirect(`/dashboard/chat/${res.assignmentId}`);
                            }}>
                                <button className="text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg transition-colors">
                                    Start Learning
                                </button>
                            </form>
                        );
                    }

                    return (
                        <div key={module.id} className="group relative bg-gray-900/50 hover:bg-gray-800/80 border border-white/10 hover:border-blue-500/50 rounded-2xl p-6 transition-all duration-300 hover:shadow-2xl hover:shadow-blue-900/10 flex flex-col">
                            <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                {isMentor && (
                                    <Link href={`/dashboard/mentor/modules/${module.id}/edit`} className="text-xs font-bold bg-white/10 hover:bg-white/20 px-3 py-1 rounded-full text-white">
                                        Edit ✏️
                                    </Link>
                                )}
                            </div>

                            <div className="mb-4">
                                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center text-2xl mb-4 border border-white/5">
                                    📚
                                </div>
                                <h3 className="text-xl font-bold text-white mb-2 line-clamp-1">{module.title}</h3>
                                <p className="text-gray-400 text-sm line-clamp-2 h-10">{module.description}</p>
                            </div>

                            <div className="mt-auto pt-4 border-t border-white/5 flex items-center justify-between">
                                <span className={`text-xs font-medium px-2 py-1 rounded-md border ${assignmentInfo?.status === 'COMPLETED'
                                        ? 'text-green-400 bg-green-950/50 border-green-800/30'
                                        : assignmentInfo
                                            ? 'text-blue-400 bg-blue-950/50 border-blue-800/30'
                                            : 'text-gray-500 bg-gray-950/50 border-white/5'
                                    }`}>
                                    {isMentor ? `${module._count.assignments} Students` : assignmentInfo?.status === 'COMPLETED' ? 'Completed ✓' : assignmentInfo ? 'In Progress' : 'AI Powered'}
                                </span>
                                {actionButton}
                            </div>
                        </div>
                    );
                })}

                {modules.length === 0 && (
                    <div className="col-span-full py-20 text-center border-2 border-dashed border-white/10 rounded-3xl bg-white/5">
                        <p className="text-gray-400 text-lg">No modules found.</p>
                        {isMentor && <p className="text-sm text-gray-500 mt-2">Create your first updated module above!</p>}
                    </div>
                )}
            </div>
        </div>
    );
}
