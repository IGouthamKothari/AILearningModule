'use client';

import { useState } from 'react';
import { updateAssignmentStatus, requestRedo } from '@/app/actions/assignments';
import { useConfirm } from '@/components/ConfirmDialog';
import { useRouter } from 'next/navigation';

export default function ReviewAction({ assignmentId, status }: { assignmentId: string, status: string }) {
    const [isRedoing, setIsRedoing] = useState(false);
    const [feedback, setFeedback] = useState('');
    const [loading, setLoading] = useState(false);
    const confirm = useConfirm();
    const router = useRouter();

    async function handleApprove() {
        const confirmed = await confirm({
            title: 'Approve & Auto-Grade?',
            message: 'This will mark the assignment as complete and automatically generate an evaluation report using AI. The student will receive their grade and feedback.',
            confirmText: 'Approve & Grade',
            cancelText: 'Cancel',
            variant: 'info'
        });

        if (!confirmed) return;

        setLoading(true);
        await updateAssignmentStatus(assignmentId, 'COMPLETED');
        router.refresh(); // Refresh to show updated status
    }

    async function handleRedoSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!feedback.trim()) return;

        setLoading(true);
        await requestRedo(assignmentId, feedback);
        router.refresh(); // Refresh to show updated status
    }

    if (isRedoing) {
        return (
            <div className="flex flex-col gap-2 min-w-[200px]">
                <textarea
                    className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-xs text-white focus:border-blue-500 outline-none"
                    placeholder="Enter feedback for redo..."
                    rows={2}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    disabled={loading}
                    autoFocus
                />
                <div className="flex gap-2 justify-end">
                    <button
                        onClick={() => setIsRedoing(false)}
                        disabled={loading}
                        className="text-xs text-gray-400 hover:text-white"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleRedoSubmit}
                        disabled={loading || !feedback.trim()}
                        className="bg-yellow-600 hover:bg-yellow-500 text-white text-xs px-3 py-1 rounded"
                    >
                        {loading ? 'Sending...' : 'Send Redo Request'}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex gap-2 justify-end">
            <button
                onClick={() => setIsRedoing(true)}
                disabled={loading}
                className="px-3 py-1 text-xs font-semibold text-yellow-500 bg-yellow-900/20 border border-yellow-800 rounded hover:bg-yellow-900/40 transition"
            >
                ↩ Request Redo
            </button>
            <button
                onClick={handleApprove}
                disabled={loading}
                className={`transition text-xs font-semibold px-3 py-1 rounded border ${status === 'REVIEW_REQUESTED'
                    ? 'bg-green-600 hover:bg-green-500 text-white border-green-500 shadow-lg shadow-green-900/20'
                    : 'text-green-400 hover:text-green-300 bg-green-900/20 border-green-900/50'
                    }`}
            >
                {loading ? '...' : (status === 'REVIEW_REQUESTED' ? '★ Approve & Auto-Grade' : '✓ Mark Complete')}
            </button>
        </div>
    );
}
