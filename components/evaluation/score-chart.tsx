"use client";

interface ScoreChartProps {
    score: number;
    maxScore?: number;
    label?: string;
    size?: "sm" | "md" | "lg";
}

export function ScoreChart({ score, maxScore = 100, label, size = "md" }: ScoreChartProps) {
    const percentage = Math.round((score / maxScore) * 100);
    const radius = 40;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    const sizeClasses = {
        sm: "w-16 h-16 text-xs",
        md: "w-24 h-24 text-sm",
        lg: "w-32 h-32 text-base",
    };

    const colorClass =
        percentage >= 80 ? "text-green-500" :
            percentage >= 60 ? "text-yellow-500" :
                "text-red-500";

    return (
        <div className="flex flex-col items-center">
            <div className={`relative flex items-center justify-center ${sizeClasses[size]}`}>
                {/* Background Circle */}
                <svg className="w-full h-full transform -rotate-90">
                    <circle
                        cx="50%"
                        cy="50%"
                        r={radius}
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="transparent"
                        className="text-gray-700"
                    />
                    {/* Progress Circle */}
                    <circle
                        cx="50%"
                        cy="50%"
                        r={radius}
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="transparent"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        className={`transition-all duration-1000 ease-out ${colorClass}`}
                    />
                </svg>
                <span className={`absolute font-bold text-white`}>{percentage}%</span>
            </div>
            {label && <span className="mt-2 text-gray-400 text-sm">{label}</span>}
        </div>
    );
}

export function ConceptBar({ label, score, max = 100 }: { label: string; score: number; max?: number }) {
    const percentage = Math.min((score / max) * 100, 100); // Clamp to 100%
    const colorClass =
        percentage >= 80 ? "bg-green-500" :
            percentage >= 60 ? "bg-yellow-500" :
                "bg-red-500";

    return (
        <div className="mb-2">
            <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-300">{label}</span>
                <span className="text-gray-400">{score}/{max}</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                <div
                    className={`h-2 rounded-full ${colorClass} transition-all duration-500`}
                    style={{ width: `${percentage}%` }}
                ></div>
            </div>
        </div>
    );
}
