
import { Assignment, Module } from "@prisma/client";

export type DeadlineStatus = 'OVERDUE' | 'DUE_SOON' | 'ON_TRACK' | null;

export function getAssignmentDeadlineStatus(
    assignment: Assignment & { module: Module }
): { status: DeadlineStatus; daysRemaining: number | null; label: string } {
    const now = new Date();
    const { deadline, durationDays } = assignment.module;
    const { startedAt } = assignment;

    let absoluteDueDate: Date | null = deadline ? new Date(deadline) : null;
    let relativeDueDate: Date | null = null;

    if (durationDays && startedAt) {
        relativeDueDate = new Date(new Date(startedAt).getTime() + durationDays * 24 * 60 * 60 * 1000);
    }

    // Determine the effective due date (the earlier of the two, if both exist)
    let effectiveDueDate: Date | null = null;
    if (absoluteDueDate && relativeDueDate) {
        effectiveDueDate = absoluteDueDate < relativeDueDate ? absoluteDueDate : relativeDueDate;
    } else {
        effectiveDueDate = absoluteDueDate || relativeDueDate;
    }

    if (!effectiveDueDate) {
        return { status: null, daysRemaining: null, label: '' };
    }

    const diffTime = effectiveDueDate.getTime() - now.getTime();
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffTime < 0) {
        return { status: 'OVERDUE', daysRemaining, label: `Overdue by ${Math.abs(daysRemaining)} days` };
    } else if (daysRemaining <= 2) {
        return { status: 'DUE_SOON', daysRemaining, label: `Due in ${daysRemaining} days` };
    } else {
        return { status: 'ON_TRACK', daysRemaining, label: `Due in ${daysRemaining} days` };
    }
}
