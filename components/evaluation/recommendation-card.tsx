"use client";

interface RecommendationCardProps {
    title: string;
    description: string;
    type?: "video" | "article" | "practice" | "general";
    link?: string;
}

export function RecommendationCard({ title, description, type = "general", link }: RecommendationCardProps) {
    const icons = {
        video: "🎥",
        article: "📄",
        practice: "✍️",
        general: "💡"
    };

    return (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 hover:border-gray-600 transition group cursor-default">
            <div className="flex items-start gap-4">
                <div className="bg-gray-900 rounded-lg p-3 text-xl">{icons[type]}</div>
                <div className="flex-1">
                    <h4 className="text-white font-medium mb-1 group-hover:text-blue-400 transition">{title}</h4>
                    <p className="text-sm text-gray-400 leading-relaxed mb-3">{description}</p>
                    {link && (
                        <a
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-400 hover:text-blue-300 font-semibold uppercase tracking-wide flex items-center gap-1"
                        >
                            Start Learning <span>→</span>
                        </a>
                    )}
                </div>
            </div>
        </div>
    );
}
