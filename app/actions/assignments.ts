
'use server';

import { z } from 'zod';
import db from '@/lib/db';
import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';

const AssignSchema = z.object({
    studentEmail: z.string().email(),
    moduleId: z.string(),
});

export async function assignModule(prevState: any, formData: FormData) {
    const session = await auth();
    if (!session?.user || session.user.role !== 'MENTOR') {
        return { message: 'Unauthorized.' };
    }

    const validatedFields = AssignSchema.safeParse(Object.fromEntries(formData));

    if (!validatedFields.success) {
        return { message: 'Invalid Input.' };
    }

    const { studentEmail, moduleId } = validatedFields.data;

    try {
        const student = await db.user.findUnique({
            where: { email: studentEmail },
        });

        if (!student || student.role !== 'STUDENT') {
            return { message: 'Student not found with that email.' };
        }

        const existingAssignment = await db.assignment.findFirst({
            where: {
                studentId: student.id,
                moduleId: moduleId,
            },
        });

        if (existingAssignment) {
            return { message: 'Module already assigned to this student.' };
        }

        await db.assignment.create({
            data: {
                studentId: student.id,
                moduleId: moduleId,
                status: 'ASSIGNED',
            },
        });

        revalidatePath(`/dashboard/modules/${moduleId}`);
        return { message: 'Success! Module assigned.', success: true };

    } catch (error) {
        return { message: 'Database Error.' };
    }
}

export async function startModule(moduleId: string) {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== 'STUDENT') {
        throw new Error("Unauthorized");
    }

    const existing = await db.assignment.findFirst({
        where: {
            studentId: session.user.id,
            moduleId: moduleId
        }
    });

    if (existing) {
        return { success: false, message: "Already started" };
    }

    const assignment = await db.assignment.create({
        data: {
            studentId: session.user.id,
            moduleId: moduleId,
            status: 'IN_PROGRESS',
            startedAt: new Date()
        }
    });

    revalidatePath("/dashboard");
    return { success: true, assignmentId: assignment.id };
}

export async function updateAssignmentStatus(assignmentId: string, status: string) {
    const session = await auth();
    if (!session?.user || session.user.role !== 'MENTOR') {
        return { success: false, message: "Unauthorized" };
    }

    try {
        await db.assignment.update({
            where: { id: assignmentId },
            data: { status }
        });

        if (status === 'COMPLETED') {
            const { gradeAssignment } = await import('./grading');
            await gradeAssignment(assignmentId);
        }

        // Revalidate all relevant pages
        revalidatePath('/dashboard'); // Student dashboard
        revalidatePath('/dashboard/profile'); // Student profile
        revalidatePath('/dashboard/mentor'); // Mentor dashboard
        revalidatePath(`/dashboard/chat/${assignmentId}`); // Chat page

        return { success: true };
    } catch (e) {
        console.error(e);
        return { success: false, message: "Failed to update status" };
    }
}

export async function requestAssignmentReview(assignmentId: string) {
    const session = await auth();
    if (!session?.user) return { success: false, message: "Unauthorized" };

    const assignment = await db.assignment.findUnique({
        where: { id: assignmentId }
    });

    if (!assignment || assignment.studentId !== session.user.id) {
        return { success: false, message: "Unauthorized" };
    }

    await db.assignment.update({
        where: { id: assignmentId },
        data: { status: 'REVIEW_REQUESTED' }
    });

    revalidatePath(`/dashboard/chat/${assignmentId}`);
    revalidatePath('/dashboard');
    revalidatePath('/dashboard/mentor');
    return { success: true };
}

export async function requestRedo(assignmentId: string, feedback: string) {
    const session = await auth();
    if (!session?.user || session.user.role !== 'MENTOR') {
        return { success: false, message: "Unauthorized" };
    }

    try {
        await db.assignment.update({
            where: { id: assignmentId },
            data: {
                status: 'IN_PROGRESS',
                mentorFeedback: feedback
            }
        });

        // Revalidate all relevant pages
        revalidatePath('/dashboard'); // Student dashboard
        revalidatePath('/dashboard/profile'); // Student profile
        revalidatePath('/dashboard/mentor'); // Mentor dashboard
        revalidatePath(`/dashboard/chat/${assignmentId}`); // Chat page

        return { success: true };
    } catch (e) {
        console.error(e);
        return { success: false, message: "Failed to request redo" };
    }
}
