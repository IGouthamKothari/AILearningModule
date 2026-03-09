
import { auth } from "@/auth";
import db from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import CreateModuleForm from "@/app/dashboard/mentor/create/create-module-form";
import Link from "next/link";

export default async function EditModulePage({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session?.user) redirect("/login");

    const { id } = await params;
    const module = await db.module.findUnique({
        where: { id }
    });

    if (!module) notFound();
    if (module.creatorId !== session.user.id) {
        return <div className="p-8 text-red-500">Unauthorized: You do not own this module.</div>;
    }

    // Construct initial data for the form
    const initialData = {
        id: module.id,
        title: module.title,
        description: module.description,
        concepts: module.concepts, // Pass raw JSON string, form handles parsing
        promptConfig: module.promptConfig,
        durationDays: module.durationDays,
        deadline: module.deadline
    };

    return (
        <div className="min-h-screen bg-gray-950 text-white p-8 flex justify-center">
            <div className="w-full max-w-2xl">
                <header className="mb-8 border-b border-gray-800 pb-4 flex justify-between items-center">
                    <div>
                        <Link href="/dashboard" className="text-sm text-gray-500 hover:text-white mb-2 block">← Back to Dashboard</Link>
                        <h1 className="text-3xl font-bold text-white">Edit Module</h1>
                    </div>
                </header>

                <CreateModuleForm initialData={initialData} isEdit={true} />
            </div>
        </div>
    );
}
