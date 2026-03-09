'use client';

import { createModule, updateModule } from "@/app/actions/modules";
import { autofillModule } from "@/app/actions/autofill";
import { useState } from "react";

interface ModuleData {
    id?: string;
    title: string;
    description: string;
    concepts: string; // JSON string or comma-separated? DB has JSON string. Form needs comma-separated.
    promptConfig: string;
    durationDays?: number | null;
    deadline?: Date | string | null;
}

interface CreateModuleFormProps {
    initialData?: ModuleData;
    isEdit?: boolean;
}

export default function CreateModuleForm({ initialData, isEdit = false }: CreateModuleFormProps) {
    const [title, setTitle] = useState(initialData?.title || "");
    const [loading, setLoading] = useState(false);
    const [autofilledData, setAutofilledData] = useState<any>(null);

    // Parse concepts from JSON string if coming from DB, or leave as is if new
    const initialConcepts = initialData?.concepts
        ? (initialData.concepts.startsWith('[') ? JSON.parse(initialData.concepts).join(", ") : initialData.concepts)
        : "";

    const handleAutofill = async () => {
        if (!title) return;
        setLoading(true);
        const data = await autofillModule(title);
        if (data) {
            setAutofilledData(data);
        }
        setLoading(false);
    };

    // If editing, we need to bind the moduleId to the update action
    const formAction = isEdit && initialData?.id
        ? updateModule.bind(null, initialData.id)
        : createModule;

    return (
        <form action={formAction} className="space-y-6 bg-gray-900 p-8 rounded-2xl border border-gray-800 relative">
            {loading && (
                <div className="absolute inset-0 bg-gray-900/80 backdrop-blur-sm z-10 flex items-center justify-center rounded-2xl">
                    <div className="text-blue-400 animate-pulse font-bold">✨ AI is crafting your module...</div>
                </div>
            )}

            <div className="flex gap-4 items-end">
                <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-400 mb-2">Module Title</label>
                    <input
                        name="title"
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g., Introduction to React Hooks"
                        className="w-full bg-gray-800 border border-gray-700 rounded-xl p-3 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                </div>
                <button
                    type="button"
                    onClick={handleAutofill}
                    disabled={!title || loading}
                    className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-3 rounded-xl font-bold transition flex items-center gap-2"
                >
                    <span>✨ Autofill</span>
                </button>
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Description</label>
                <textarea
                    name="description"
                    required
                    rows={3}
                    defaultValue={autofilledData?.description || initialData?.description || ""}
                    key={autofilledData?.description ? 'autofilled-desc' : 'desc'}
                    placeholder="Briefly describe what this module covers..."
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl p-3 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Key Concepts (Comma Separated)</label>
                <input
                    name="concepts"
                    type="text"
                    required
                    defaultValue={autofilledData?.concepts?.join(", ") || initialConcepts}
                    key={autofilledData?.concepts ? 'autofilled-concepts' : 'concepts'}
                    placeholder="e.g., useState, useEffect, Custom Hooks"
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl p-3 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">The AI will use these to structure the evaluation.</p>
            </div>

            <div className="grid grid-cols-2 gap-6">
                <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Duration (Days)</label>
                    <input
                        name="durationDays"
                        type="number"
                        min="1"
                        defaultValue={initialData?.durationDays || ""}
                        placeholder="e.g. 5"
                        className="w-full bg-gray-800 border border-gray-700 rounded-xl p-3 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                    <p className="text-xs text-gray-500 mt-1">Relative to start date.</p>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Absolute Deadline (Optional)</label>
                    <input
                        name="deadline"
                        type="datetime-local"
                        defaultValue={initialData?.deadline ? new Date(initialData.deadline).toISOString().slice(0, 16) : ""}
                        className="w-full bg-gray-800 border border-gray-700 rounded-xl p-3 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                    <p className="text-xs text-gray-500 mt-1">Hard deadline for everyone.</p>
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">AI Mentor Instructions</label>
                <textarea
                    name="promptConfig"
                    required
                    rows={5}
                    defaultValue={autofilledData?.promptConfig ? JSON.stringify(autofilledData.promptConfig, null, 2) : (initialData?.promptConfig || "")}
                    key={autofilledData?.promptConfig ? 'autofilled-prompt' : 'prompt'}
                    placeholder="Specific instructions for the AI mentor..."
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl p-3 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono text-sm"
                />
            </div>

            <div className="pt-4">
                <button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl transition transform hover:scale-[1.02]"
                >
                    {isEdit ? "Update Module" : "Create Module"}
                </button>
            </div>
        </form>
    );
}
