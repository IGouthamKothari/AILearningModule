
import { auth } from "@/auth";
import db from "@/lib/db";
import { redirect } from "next/navigation";
import ReviewAction from "../mentor/review-action";

export default async function StudentsPage() {
    const session = await auth();
    if (!session?.user) redirect("/login");
    if (session.user.role !== 'MENTOR') redirect("/dashboard");

    // Fetch all assignments with user data
    // In a real app, filtering by mentor's content would happen here
    const assignments = await db.assignment.findMany({
        include: {
            student: true,
            module: true,
            evaluation: true
        },
        orderBy: { updatedAt: 'desc' }
    });

    // Group by Student
    const studentsMap = new Map();

    assignments.forEach(a => {
        if (!studentsMap.has(a.studentId)) {
            studentsMap.set(a.studentId, {
                user: a.student,
                assignments: [],
                avgScore: 0
            });
        }
        const entry = studentsMap.get(a.studentId);
        entry.assignments.push(a);
    });

    const students = Array.from(studentsMap.values()).map(entry => {
        const scoredAssignments = entry.assignments.filter((a: any) => a.evaluation?.score);
        const totalScore = scoredAssignments.reduce((sum: number, a: any) => sum + (a.evaluation?.score || 0), 0);
        entry.avgScore = scoredAssignments.length ? Math.round(totalScore / scoredAssignments.length) : 0;
        return entry;
    });

    return (
        <div className="space-y-6">
            <div className="bg-white/5 p-6 rounded-2xl border border-white/10 backdrop-blur-sm">
                <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-emerald-500">
                    Student Directory
                </h1>
                <p className="text-gray-400 mt-1">
                    Tracking {students.length} active students across your modules.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {students.map(({ user, assignments, avgScore }) => (
                    <div key={user.id} className="bg-gray-900/50 border border-white/10 rounded-2xl p-6 hover:bg-gray-800/50 transition">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-xl font-bold text-white">
                                {user.name?.[0] || 'S'}
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-white">{user.name}</h3>
                                <p className="text-sm text-gray-500">{user.email}</p>
                            </div>
                            <div className="ml-auto text-right">
                                <div className={`text-2xl font-bold ${avgScore >= 80 ? 'text-green-400' :
                                    avgScore >= 60 ? 'text-yellow-400' : 'text-gray-500'
                                    }`}>
                                    {avgScore > 0 ? `${avgScore}%` : '-'}
                                </div>
                                <div className="text-xs text-gray-500">Avg. Score</div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-widest border-b border-white/5 pb-1">enrolled modules</h4>
                            {assignments.map((a: any) => (
                                <div key={a.id} className="flex justify-between items-center bg-black/20 p-2 rounded-lg">
                                    <a href={`/dashboard/chat/${a.id}`} className="text-sm text-gray-300 truncate max-w-[50%] hover:text-blue-400 transition block">
                                        {a.module.title}
                                    </a>
                                    <div className="flex items-center gap-2">
                                        {a.status === 'REVIEW_REQUESTED' ? (
                                            <a href={`/dashboard/mentor/evaluations/${a.id}`} className="text-xs font-semibold text-yellow-500 hover:text-yellow-400 transition bg-yellow-900/20 px-2 py-1 rounded border border-yellow-900/50">
                                                Review Report ↗
                                            </a>
                                        ) : (
                                            <>
                                                <span className={`text-[10px] px-2 py-0.5 rounded-full ${a.status === 'COMPLETED' ? 'bg-green-900/30 text-green-400' : 'bg-blue-900/30 text-blue-400'
                                                    }`}>
                                                    {a.status}
                                                </span>
                                                {a.evaluation && (
                                                    <a href={`/dashboard/mentor/evaluations/${a.id}`} className="text-xs text-gray-500 hover:text-white transition">
                                                        Report ↗
                                                    </a>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}

                {students.length === 0 && (
                    <div className="col-span-full py-20 text-center border-2 border-dashed border-white/10 rounded-3xl bg-white/5">
                        <p className="text-gray-400 text-lg">No students found.</p>
                        <p className="text-sm text-gray-500 mt-2">Wait for students to enroll in assignments.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
