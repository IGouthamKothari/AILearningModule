
'use client';

import { useActionState } from 'react';
import { registerUser } from '@/app/actions/register';

export default function RegisterPage() {
    const [state, dispatch, isPending] = useActionState(registerUser, undefined);

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-900 text-white">
            <div className="w-full max-w-md rounded-lg bg-gray-800 p-8 shadow-lg">
                <h2 className="mb-6 text-2xl font-bold text-center text-blue-400">Create Account</h2>

                <form action={dispatch} className="space-y-4">
                    {state?.message && <p className="text-red-500 text-sm text-center">{state.message}</p>}

                    <div>
                        <label className="block text-sm font-medium text-gray-400">Full Name</label>
                        <input name="name" className="mt-1 w-full rounded border border-gray-600 bg-gray-700 px-3 py-2 text-white" required />
                        {state?.errors?.name && <p className="text-red-500 text-xs">{state.errors.name}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-400">Email</label>
                        <input name="email" type="email" className="mt-1 w-full rounded border border-gray-600 bg-gray-700 px-3 py-2 text-white" required />
                        {state?.errors?.email && <p className="text-red-500 text-xs">{state.errors.email}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-400">Password</label>
                        <input name="password" type="password" className="mt-1 w-full rounded border border-gray-600 bg-gray-700 px-3 py-2 text-white" required />
                        {state?.errors?.password && <p className="text-red-500 text-xs">{state.errors.password}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-400">Role</label>
                        <select name="role" className="mt-1 w-full rounded border border-gray-600 bg-gray-700 px-3 py-2 text-white">
                            <option value="STUDENT">Student</option>
                            <option value="MENTOR">Mentor</option>
                        </select>
                    </div>

                    <button type="submit" className="w-full rounded bg-green-600 px-4 py-2 font-bold text-white hover:bg-green-700">
                        Register
                    </button>
                </form>
            </div>
        </div>
    );
}
