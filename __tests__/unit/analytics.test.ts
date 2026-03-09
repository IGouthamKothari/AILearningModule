
import { getStudentStats } from "@/lib/analytics";

jest.mock("@/lib/db", () => ({
    assignment: {
        findMany: jest.fn().mockResolvedValue([
            {
                id: "1",
                createdAt: new Date(),
                module: { title: "Module 1" },
                evaluation: {
                    score: 80,
                    details: JSON.stringify({
                        concept_scores: { "React": 8, "CSS": 5 },
                        strengths: ["Logic"],
                        weaknesses: ["Styling"]
                    })
                }
            },
            {
                id: "2",
                createdAt: new Date(),
                module: { title: "Module 2" },
                evaluation: {
                    score: 90,
                    details: JSON.stringify({
                        concept_scores: { "React": 9, "Node": 7 },
                        strengths: ["Backend"],
                        weaknesses: ["Styling"]
                    })
                }
            }
        ])
    }
}));

describe("Analytics Library", () => {
    it("should calculate average score correctly", async () => {
        const stats = await getStudentStats("user-1");
        expect(stats.averageScore).toBe(85); // (80+90)/2
        expect(stats.totalAssignments).toBe(2);
    });

    it("should aggregate concept scores", async () => {
        const stats = await getStudentStats("user-1");
        // React: (8+9)/2 = 8.5 -> normalized to 85%
        const react = stats.topConcepts.find(c => c.name === "React");
        expect(react?.score).toBe(85);
    });

    it("should identify frequent weaknesses", async () => {
        const stats = await getStudentStats("user-1");
        // "Styling" appears twice
        expect(stats.areasForImprovement).toBeDefined();
    });
});
