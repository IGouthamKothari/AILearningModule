'use server';

import { auth } from "@/auth";
import db from "@/lib/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createModule(formData: FormData) {
    const session = await auth();
    if (!session?.user) throw new Error("Unauthorized");

    const title = formData.get("title") as string;
    const description = formData.get("description") as string;
    const concepts = formData.get("concepts") as string; // Comma-separated
    const promptConfig = formData.get("promptConfig") as string;
    const durationDays = formData.get("durationDays") ? parseInt(formData.get("durationDays") as string) : null;
    const deadline = formData.get("deadline") ? new Date(formData.get("deadline") as string) : null;

    if (!title || !description || !concepts || !promptConfig) {
        throw new Error("Missing fields");
    }

    // Convert comma-separated concepts to JSON array
    const conceptsArray = concepts.split(",").map(c => c.trim()).filter(Boolean);
    const conceptsJson = JSON.stringify(conceptsArray);

    await db.module.create({
        data: {
            title,
            description,
            concepts: conceptsJson,
            promptConfig,
            durationDays,
            deadline,
            creatorId: session.user.id as string
        }
    });

    revalidatePath("/dashboard/mentor");
    redirect("/dashboard/mentor");
}

export async function updateModule(moduleId: string, formData: FormData) {
    const session = await auth();
    if (!session?.user) throw new Error("Unauthorized");

    const existing = await db.module.findUnique({ where: { id: moduleId } });
    if (!existing || existing.creatorId !== session.user.id) {
        throw new Error("Unauthorized");
    }

    const title = formData.get("title") as string;
    const description = formData.get("description") as string;
    const concepts = formData.get("concepts") as string;
    const promptConfig = formData.get("promptConfig") as string;
    const durationDays = formData.get("durationDays") ? parseInt(formData.get("durationDays") as string) : null;
    const deadline = formData.get("deadline") ? new Date(formData.get("deadline") as string) : null;

    const conceptsArray = concepts.split(",").map(c => c.trim()).filter(Boolean);
    const conceptsJson = JSON.stringify(conceptsArray);

    await db.module.update({
        where: { id: moduleId },
        data: {
            title,
            description,
            concepts: conceptsJson,
            promptConfig,
            durationDays,
            deadline
        }
    });

    revalidatePath("/dashboard/mentor");
    revalidatePath(`/dashboard/modules/${moduleId}`);
    redirect("/dashboard/mentor");
}

export async function deleteModule(moduleId: string) {
    const session = await auth();
    if (!session?.user) throw new Error("Unauthorized");

    const existing = await db.module.findUnique({ where: { id: moduleId } });
    if (!existing || existing.creatorId !== session.user.id) {
        throw new Error("Unauthorized");
    }

    await db.module.delete({ where: { id: moduleId } });
    revalidatePath("/dashboard/mentor");
    return { success: true };
}
