
import { auth } from "@/auth";
import db from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";

export const dynamic = 'force-dynamic';

export default async function MentorDashboardPage() {
    const session = await auth();
    // Ideally check role === "MENTOR"
    if (!session?.user) redirect("/login");

    // Fetch all assignments (in a real app, scope to mentor's created modules)
    const assignments = await db.assignment.findMany({
        include: {
            module: true,
            student: true,
            evaluation: true
        },
        orderBy: { updatedAt: 'desc' }
    });

    return (
        <div className="min-h-screen bg-gray-950 text-white p-8">
            <Link href="/dashboard" className="text-sm text-gray-400 hover:text-white mb-4 inline-block">← Back to Dashboard</Link>
            <header className="mb-8 border-b border-gray-800 pb-4 flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-white">Student Activity Monitor</h1>
                    <p className="text-gray-400">Review all student progress across your modules.</p>
                </div>
                <Link href="/dashboard/mentor/create" className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition">
                    + Create Module
                </Link>
            </header>

            <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-sm text-gray-400">
                    <thead className="bg-gray-800 text-gray-200 uppercase tracking-wider text-xs font-semibold">
                        <tr>
                            <th className="p-4">Student</th>
                            <th className="p-4">Module</th>
                            <th className="p-4">Status</th>
                            <th className="p-4">Score</th>
                            <th className="p-4 text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                        {assignments.map((assignment) => (
                            <tr key={assignment.id} className="hover:bg-gray-800/50 transition">
                                <td className="p-4 font-medium text-white">
                                    <Link href={`/dashboard/profile?studentId=${assignment.studentId}`} className="hover:text-blue-400 hover:underline">
                                        {assignment.student.name || assignment.student.email}
                                    </Link>
                                </td>
                                <td className="p-4">{assignment.module.title}</td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${assignment.status === 'COMPLETED' ? 'bg-green-900/50 text-green-400' :
                                        assignment.status === 'IN_PROGRESS' ? 'bg-blue-900/50 text-blue-400' :
                                            assignment.status === 'REVIEW_REQUESTED' ? 'bg-yellow-900/50 text-yellow-400' :
                                                'bg-gray-700 text-gray-300'
                                        }`}>
                                        {assignment.status === 'REVIEW_REQUESTED' ? 'Review Needed' : assignment.status}
                                    </span>
                                </td>
                                <td className="p-4">
                                    {assignment.evaluation ? (
                                        <span className={
                                            (assignment.evaluation.score || 0) >= 80 ? "text-green-400 font-bold" :
                                                (assignment.evaluation.score || 0) >= 60 ? "text-yellow-400 font-bold" :
                                                    "text-red-400 font-bold"
                                        }>
                                            {assignment.evaluation.score}%
                                        </span>
                                    ) : (
                                        <span className="text-gray-600">-</span>
                                    )}
                                </td>
                                <td className="p-4 text-right flex justify-end gap-2 items-center">
                                    {assignment.evaluation ? (
                                        <Link href={`/dashboard/mentor/evaluations/${assignment.id}`} className="text-blue-400 hover:text-blue-300 transition text-xs font-semibold px-3 py-1 bg-blue-900/20 rounded-lg border border-blue-900/50">
                                            View Report →
                                        </Link>
                                    ) : assignment.status === 'REVIEW_REQUESTED' ? (
                                        <Link
                                            href={`/dashboard/mentor/evaluations/${assignment.id}`}
                                            className="text-yellow-400 hover:text-yellow-300 transition text-xs font-semibold px-3 py-1 bg-yellow-900/20 rounded-lg border border-yellow-800 animate-pulse"
                                        >
                                            📋 Review & Decide →
                                        </Link>
                                    ) : assignment.status === 'IN_PROGRESS' ? (
                                        <Link
                                            href={`/dashboard/mentor/evaluations/${assignment.id}`}
                                            className="text-gray-400 hover:text-gray-300 transition text-xs font-semibold px-3 py-1 bg-gray-800/20 rounded-lg border border-gray-700"
                                        >
                                            View Progress →
                                        </Link>
                                    ) : (
                                        <span className="text-gray-600 italic text-xs">No actions</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {assignments.length === 0 && (
                            <tr>
                                <td colSpan={5} className="p-8 text-center text-gray-500">
                                    No student activity found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
