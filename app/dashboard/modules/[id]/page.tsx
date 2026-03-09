
import { auth } from '@/auth';
import ReviewAction from '../../mentor/review-action';
import db from '@/lib/db';
import { notFound } from 'next/navigation';
import AssignModuleForm from './assign-form';
import Link from 'next/link';

export default async function ModuleDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return <div>Please log in.</div>;

    const { id } = await params;

    const module = await db.module.findUnique({
        where: { id },
        include: {
            creator: true,
            assignments: {
                include: { student: true, evaluation: true }
            }
        },
    });

    if (!module) notFound();

    const isMentor = session.user.role === 'MENTOR';

    let assignmentId = null;
    if (!isMentor) {
        const assignment = await db.assignment.findFirst({
            where: {
                studentId: session.user.id,
                moduleId: id,
            },
        });
        assignmentId = assignment?.id;
    }

    return (
        <div className="min-h-screen bg-gray-900 text-white p-8">
            <div className="max-w-4xl mx-auto">
                <header className="mb-8 border-b border-gray-700 pb-6">
                    <Link href="/dashboard" className="text-gray-500 hover:text-white mb-4 inline-block">← Back to Dashboard</Link>
                    <h1 className="text-4xl font-bold text-blue-400 mb-2">{module.title}</h1>
                    <p className="text-gray-400 text-lg">{module.description}</p>
                    <div className="mt-4 flex items-center text-sm text-gray-500">
                        <span className="bg-gray-800 px-3 py-1 rounded-full border border-gray-700">Created by {module.creator.name}</span>
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-8">
                        <section className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                            <h2 className="text-2xl font-semibold mb-4 text-white">Key Concepts</h2>
                            <ul className="space-y-2">
                                {JSON.parse(module.concepts).map((concept: string, i: number) => (
                                    <li key={i} className="flex items-center text-gray-300">
                                        <span className="w-2 h-2 bg-blue-500 rounded-full mr-3"></span>
                                        {concept}
                                    </li>
                                ))}
                            </ul>
                        </section>

                        {!isMentor && (
                            <div className="bg-blue-900/20 border border-blue-800 rounded-lg p-6 text-center">
                                <h3 className="text-xl font-bold text-blue-400 mb-2">Ready to Start?</h3>
                                <p className="text-gray-300 mb-4">Launch the AI Tutor to begin mastering this module.</p>
                                {assignmentId ? (
                                    <Link
                                        href={`/dashboard/chat/${assignmentId}`}
                                        className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-full font-bold transition inline-block"
                                    >
                                        Start Learning Session
                                    </Link>
                                ) : (
                                    <p className="text-red-400 text-sm">You haven't been assigned this module yet.</p>
                                )}
                            </div>
                        )}
                    </div>

                    {isMentor && (
                        <aside className="space-y-6">
                            <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                                <h3 className="text-lg font-bold mb-4 text-white">Assign to Student</h3>
                                <AssignModuleForm moduleId={module.id} />
                            </div>

                            <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                                <h3 className="text-lg font-bold mb-4 text-white">
                                    Enrolled Students ({module.assignments.length})
                                </h3>
                                {module.assignments.length === 0 ? (
                                    <p className="text-gray-500 text-sm">No students assigned yet.</p>
                                ) : (
                                    <ul className="space-y-3">
                                        {module.assignments.map((assignment: any) => (
                                            <li key={assignment.id} className="flex justify-between items-center text-sm border-b border-gray-700 pb-2 last:border-0">
                                                <div>
                                                    <div className="font-medium text-gray-200">{assignment.student.name || assignment.student.email}</div>
                                                    <div className={`text-xs ${assignment.status === 'COMPLETED' ? 'text-green-400' :
                                                        assignment.status === 'REVIEW_REQUESTED' ? 'text-yellow-400' :
                                                            'text-blue-400'
                                                        }`}>
                                                        {assignment.status.replace('_', ' ')}
                                                    </div>
                                                </div>
                                                {assignment.status === 'REVIEW_REQUESTED' ? (
                                                    <Link href={`/dashboard/mentor/evaluations/${assignment.id}`} className="text-xs font-semibold text-yellow-500 hover:text-yellow-400 transition">
                                                        Review ↗
                                                    </Link>
                                                ) : (
                                                    assignment.evaluation?.score ? (
                                                        <span className="font-bold text-white bg-gray-700 px-2 py-1 rounded">
                                                            {assignment.evaluation.score}%
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs text-blue-400">
                                                            {assignment.status.replace('_', ' ')}
                                                        </span>
                                                    )
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </aside>
                    )}
                </div>
            </div>
        </div>
    );
}
