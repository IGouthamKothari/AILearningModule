import db from "@/lib/db";

async function resetTestData() {
    console.log('🔄 Resetting test data for Skill Radar refactoring...');

    try {
        // 1. Delete all EvaluationReports to clear old concept scores
        const deleteEvals = await db.evaluationReport.deleteMany({});
        console.log(`✅ Deleted ${deleteEvals.count} evaluation reports.`);

        // 2. Reset specific assignments for the test student to allow re-grading
        const updateAssignments = await db.assignment.updateMany({
            where: {
                status: 'COMPLETED'
            },
            data: {
                status: 'REVIEW_REQUESTED' // Put them back to review so mentor can re-approve (and re-grade)
            }
        });
        console.log(`✅ Reset ${updateAssignments.count} assignments to REVIEW_REQUESTED status.`);

        console.log('\n✨ DONE! Now log in as Mentor and re-approve assignments to see the new Skill Radar categories in action.');

    } catch (error) {
        console.error('❌ Reset failed:', error);
    } finally {
        await db.$disconnect();
    }
}

resetTestData();
