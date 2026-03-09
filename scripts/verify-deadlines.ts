
import db from "../lib/db";
import { getAssignmentDeadlineStatus } from "../lib/deadlines";

async function main() {
    console.log("🚀 Starting Deadline Verification...");

    // 1. Create a Test User (Mentor & Student)
    const mentor = await db.user.upsert({
        where: { email: "mentor_test@example.com" },
        update: {},
        create: {
            email: "mentor_test@example.com",
            name: "Test Mentor",
            role: "MENTOR",
            password: "test123"
        }
    });

    const student = await db.user.upsert({
        where: { email: "student_test@example.com" },
        update: {},
        create: {
            email: "student_test@example.com",
            name: "Test Student",
            role: "STUDENT",
            password: "test123"
        }
    });

    // 2. Create a Module with Duration
    const module = await db.module.create({
        data: {
            title: "Timed Module",
            description: "A module with a 2-day duration",
            concepts: "[]",
            promptConfig: "{}",
            creatorId: mentor.id,
            durationDays: 2
        }
    });

    console.log(`✅ Module Created: ${module.title} (Duration: ${module.durationDays} days)`);

    // 3. Test Case 1: Overdue (Started 3 days ago)
    const startedAtOverdue = new Date();
    startedAtOverdue.setDate(startedAtOverdue.getDate() - 3);

    const assignmentOverdue = await db.assignment.create({
        data: {
            studentId: student.id,
            moduleId: module.id,
            status: "IN_PROGRESS",
            startedAt: startedAtOverdue
        },
        include: { module: true }
    });

    const statusOverdue = getAssignmentDeadlineStatus(assignmentOverdue);
    console.log(`Test 1 (Overdue): Expected OVERDUE, Got: ${statusOverdue.status} (${statusOverdue.label})`);

    if (statusOverdue.status !== 'OVERDUE') throw new Error("Test 1 Failed");

    // 4. Test Case 2: On Track (Started today)
    const assignmentOnTrack = await db.assignment.create({
        data: {
            studentId: student.id,
            moduleId: module.id,
            status: "IN_PROGRESS",
            startedAt: new Date()
        },
        include: { module: true }
    });

    const statusOnTrack = getAssignmentDeadlineStatus(assignmentOnTrack);
    console.log(`Test 2 (On Track): Expected ON_TRACK/DUE_SOON, Got: ${statusOnTrack.status} (${statusOnTrack.label})`);

    if (statusOnTrack.status === 'OVERDUE') throw new Error("Test 2 Failed");

    // 5. Cleanup
    await db.assignment.deleteMany({ where: { moduleId: module.id } });
    await db.module.delete({ where: { id: module.id } });

    console.log("\n✅ Verification Successful!");
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await db.$disconnect();
    });
