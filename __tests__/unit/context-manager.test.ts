
import { generateSystemPrompt, getOptimizedHistory } from "@/lib/context-manager";

describe("Context Manager", () => {
    describe("generateSystemPrompt", () => {
        it("should generate a basic prompt without profile", () => {
            const prompt = generateSystemPrompt(
                "React Basics",
                "Intro to React",
                "Components, Props",
                "Be nice",
                null
            );
            expect(prompt).toContain("React Basics");
            expect(prompt).toContain("Be nice");
            expect(prompt).not.toContain("STUDENT PROFILE");
        });

        it("should inject student profile when provided", () => {
            const profile = {
                learningStyle: "Visual",
                strengths: ["Logic"],
                weaknesses: ["CSS"],
                motivation: "High"
            };
            const prompt = generateSystemPrompt(
                "React Basics",
                "Intro to React",
                "Components, Props",
                "Be nice",
                profile
            );
            expect(prompt).toContain("STUDENT PROFILE");
            expect(prompt).toContain("Visual");
            expect(prompt).toContain("CSS");
        });
    });

    describe("getOptimizedHistory", () => {
        it("should return all messages if count is less than max", () => {
            const messages = Array(5).fill({ role: "user", content: "hi" });
            const result = getOptimizedHistory(messages, 10);
            expect(result).toHaveLength(5);
        });

        it("should slice messages if count exceeds max", () => {
            const messages = Array(15).fill(null).map((_, i) => ({ role: "user", content: `msg-${i}` }));
            const result = getOptimizedHistory(messages, 10);
            expect(result).toHaveLength(10);
            expect(result[0].content).toBe("msg-5");
            expect(result[9].content).toBe("msg-14");
        });
    });
});
