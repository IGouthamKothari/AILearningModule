import { auth } from "@/auth";
import { redirect } from "next/navigation";
import CreateModuleForm from "./create-module-form";
import Link from "next/link";

export default async function CreateModulePage() {
    const session = await auth();
    if (!session?.user) redirect("/login");

    return (
        <div className="min-h-screen bg-gray-950 text-white p-8 flex justify-center">
            <div className="w-full max-w-2xl">
                <header className="mb-8 border-b border-gray-800 pb-4">
                    <Link href="/dashboard/mentor" className="text-sm text-gray-500 hover:text-white mb-2 block">← Back to Dashboard</Link>
                    <h1 className="text-3xl font-bold text-white">Create New Module</h1>
                    <p className="text-gray-400">Design a learning experience for your students.</p>
                </header>

                <CreateModuleForm />
            </div>
        </div>
    );
}
