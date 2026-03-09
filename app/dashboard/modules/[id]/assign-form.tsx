
'use client';

import { useActionState } from 'react';
import { assignModule } from '@/app/actions/assignments';
import { useEffect, useRef } from 'react';

export default function AssignModuleForm({ moduleId }: { moduleId: string }) {
    const [state, dispatch, isPending] = useActionState(assignModule, undefined);
    const formRef = useRef<HTMLFormElement>(null);

    useEffect(() => {
        if (state?.success && formRef.current) {
            formRef.current.reset();
        }
    }, [state?.success]);

    return (
        <form ref={formRef} action={dispatch} className="space-y-4">
            <input type="hidden" name="moduleId" value={moduleId} />

            <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Student Email</label>
                <input
                    name="studentEmail"
                    type="email"
                    required
                    placeholder="student@example.com"
                    className="w-full rounded bg-gray-900 border border-gray-600 px-3 py-2 text-white text-sm focus:border-blue-500 focus:outline-none"
                />
            </div>

            {state?.message && (
                <p className={`text-xs ${state.success ? 'text-green-400' : 'text-red-400'}`}>
                    {state.message}
                </p>
            )}

            <button type="submit" className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 rounded text-sm font-medium transition">
                Assign Module
            </button>
        </form>
    );
}
