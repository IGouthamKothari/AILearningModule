
import { auth } from "@/auth";
import db from "@/lib/db";
import { notFound } from "next/navigation";
import ChatInterface from "./chat-interface";
import Link from "next/link";

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) return <div>Please log in.</div>;

    const { id } = await params;

    const assignment = await db.assignment.findUnique({
        where: { id },
        include: { module: true, student: true }
    });

    if (session.user.role === 'MENTOR') {
        const { redirect } = await import("next/navigation");
        redirect(`/dashboard/mentor/evaluations/${id}`);
    }

    if (!assignment || assignment.studentId !== session.user.id) {
        notFound();
    }

    const history = await db.chatMessage.findMany({
        where: { assignmentId: id },
        orderBy: { createdAt: 'asc' }
    });

    return (
        <div className="min-h-screen bg-gray-950 text-white flex flex-col">
            <header className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-900/50 backdrop-blur-md sticky top-0 z-10">
                <div>
                    <Link href="/dashboard" className="text-sm text-gray-500 hover:text-white transition">← Dashboard</Link>
                    <h1 className="text-xl font-bold text-blue-400 mt-1">{assignment.module.title}</h1>
                </div>
                <div className="text-right flex items-center gap-4">
                    {assignment.status === 'IN_PROGRESS' && (
                        <form action={async () => {
                            'use server';
                            const { requestAssignmentReview } = await import('@/app/actions/assignments');
                            await requestAssignmentReview(id);
                        }}>
                            <button type="submit" className="px-3 py-1 bg-green-600 hover:bg-green-500 text-white text-xs font-bold rounded-lg transition shadow-lg shadow-green-900/20">
                                ✅ Finish & Request Review
                            </button>
                        </form>
                    )}
                    {assignment.status === 'REVIEW_REQUESTED' && (
                        <span className="px-3 py-1 bg-yellow-900/50 text-yellow-500 text-xs font-bold rounded-lg border border-yellow-700">
                            ⏳ Review Pending
                        </span>
                    )}
                    {assignment.status === 'COMPLETED' && (
                        <span className="px-3 py-1 bg-green-900/50 text-green-400 text-xs font-bold rounded-lg border border-green-700">
                            🏆 Completed
                        </span>
                    )}

                    <div>
                        <span className="text-xs text-gray-500 block uppercase tracking-wider font-semibold">Tutor Session</span>
                        <span className="text-sm text-green-400 font-medium">{session.user.name}</span>
                    </div>
                </div>
            </header>

            <main className="flex-1 overflow-hidden relative">
                <ChatInterface
                    assignmentId={id}
                    initialHistory={JSON.parse(JSON.stringify(history))}
                />
            </main>
        </div>
    );
}
