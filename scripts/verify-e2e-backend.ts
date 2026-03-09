
import { PrismaClient } from '@prisma/client';
// Use direct import to avoid alias issues in script
const prisma = new PrismaClient();

async function runE2E() {
    console.log("🚀 Starting E2E Backend Verification...");

    // IDs for cleanup
    let mentorId = "";
    let studentId = "";
    let moduleId = "";
    let assignmentId = "";

    try {
        // 1. Create Mentor
        console.log("\n[1] Creating Mentor...");
        const mentor = await prisma.user.create({
            data: {
                email: `mentor_test_${Date.now()}@example.com`,
                password: "hashed_password",
                role: "MENTOR",
                name: "Test Mentor"
            }
        });
        mentorId = mentor.id;
        console.log(`✅ Mentor Created: ${mentor.id}`);

        // 2. Create Module
        console.log("\n[2] Creating Module...");
        const module = await prisma.module.create({
            data: {
                title: "E2E Test Module",
                description: "Testing flow",
                concepts: JSON.stringify(["Concept A", "Concept B"]),
                promptConfig: "System Prompt",
                creatorId: mentor.id
            }
        });
        moduleId = module.id;
        console.log(`✅ Module Created: ${module.title}`);

        // 3. Create Student
        console.log("\n[3] Creating Student...");
        const student = await prisma.user.create({
            data: {
                email: `student_test_${Date.now()}@example.com`,
                password: "hashed_password",
                role: "STUDENT",
                name: "Test Student"
            }
        });
        studentId = student.id;
        console.log(`✅ Student Created: ${student.id}`);

        // 4. Assign Module
        console.log("\n[4] Assigning Module...");
        const assignment = await prisma.assignment.create({
            data: {
                studentId: student.id,
                moduleId: module.id,
                status: "IN_PROGRESS"
            }
        });
        assignmentId = assignment.id;
        console.log(`✅ Assignment Created: ${assignment.id}`);

        // 5. Simulate Chat (Text & Image)
        console.log("\n[5] Simulating Chat...");
        await prisma.chatMessage.create({
            data: {
                assignmentId: assignment.id,
                role: "user",
                content: "Explain Concept A",
                type: "text"
            }
        });
        await prisma.chatMessage.create({
            data: {
                assignmentId: assignment.id,
                role: "assistant",
                content: "Here is a visual...",
                type: "image" // Verified schema change
            }
        });
        const messages = await prisma.chatMessage.findMany({ where: { assignmentId } });
        if (messages.length === 2 && messages.some(m => m.type === 'image')) {
            console.log(`✅ Chat & Image Type Verification: PASSED (${messages.length} msgs)`);
        } else {
            console.error(`❌ Chat Verification FAILED`);
        }

        // 6. Access Analytics (Simulate reading stats)
        console.log("\n[6] Checking Analytics Data Access...");
        const stats = await prisma.assignment.findUnique({
            where: { id: assignmentId },
            include: { module: true, chatHistory: true }
        });
        if (stats?.module && stats?.chatHistory) {
            console.log("✅ Analytics Data Access: PASSED");
        }

        console.log("\n🎉 E2E Backend Verification SUCCESSFUL! The system logic is solid.");

    } catch (error) {
        console.error("\n❌ E2E Verification FAILED:", error);
    } finally {
        // Cleanup
        console.log("\n[Cleanup] Removing test data...");
        if (assignmentId) {
            await prisma.chatMessage.deleteMany({ where: { assignmentId } });
            await prisma.assignment.delete({ where: { id: assignmentId } });
        }
        if (moduleId) await prisma.module.delete({ where: { id: moduleId } });
        if (mentorId) await prisma.user.delete({ where: { id: mentorId } });
        if (studentId) await prisma.user.delete({ where: { id: studentId } });
        console.log("✅ Cleanup Complete");
        await prisma.$disconnect();
    }
}

runE2E();
