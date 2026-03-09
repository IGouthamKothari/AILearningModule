'use client';

import { useState } from 'react';
import { askAboutStudent } from '@/app/actions/mentor-qa';

export default function MentorQA({ assignmentId }: { assignmentId: string }) {
    const [question, setQuestion] = useState('');
    const [answer, setAnswer] = useState('');
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState<Array<{ q: string; a: string }>>([]);

    const handleAsk = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!question.trim() || loading) return;

        setLoading(true);
        setAnswer('');

        try {
            const result = await askAboutStudent(assignmentId, question);

            if (result.success && result.answer) {
                setAnswer(result.answer);
                setHistory(prev => [...prev, { q: question, a: result.answer }]);
                setQuestion('');
            } else {
                setAnswer('❌ Failed to get answer. Please try again.');
            }
        } catch (error) {
            setAnswer('❌ Error occurred. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
                <span className="text-2xl">💬</span>
                <h3 className="text-lg font-bold text-white">Ask AI About This Student</h3>
            </div>

            <p className="text-gray-400 text-sm mb-4">
                Ask specific questions about the student's understanding without viewing their chat history.
            </p>

            {/* Question History */}
            {history.length > 0 && (
                <div className="mb-4 space-y-3 max-h-60 overflow-y-auto custom-scrollbar">
                    {history.map((item, idx) => (
                        <div key={idx} className="bg-gray-800/50 rounded-lg p-3 border border-gray-700">
                            <div className="text-blue-400 text-sm font-semibold mb-1">Q: {item.q}</div>
                            <div className="text-gray-300 text-sm">{item.a}</div>
                        </div>
                    ))}
                </div>
            )}

            {/* Current Answer */}
            {answer && (
                <div className="mb-4 bg-green-900/20 border border-green-800 rounded-lg p-4">
                    <div className="text-green-400 text-xs font-semibold mb-2">AI Analysis:</div>
                    <div className="text-gray-200 text-sm leading-relaxed">{answer}</div>
                </div>
            )}

            {/* Question Form */}
            <form onSubmit={handleAsk} className="flex gap-2">
                <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="e.g., Did the student understand SQL joins?"
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white text-sm focus:border-blue-500 focus:outline-none"
                    disabled={loading}
                />
                <button
                    type="submit"
                    disabled={loading || !question.trim()}
                    className={`px-4 py-2 rounded-lg font-semibold text-sm transition ${loading || !question.trim()
                            ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                            : 'bg-blue-600 hover:bg-blue-500 text-white'
                        }`}
                >
                    {loading ? '...' : 'Ask AI'}
                </button>
            </form>

            <div className="mt-3 text-xs text-gray-500">
                💡 Example questions: "Did they grasp recursion?", "What concepts need review?", "How was their problem-solving?"
            </div>
        </div>
    );
}
