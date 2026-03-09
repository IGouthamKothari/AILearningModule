
'use client';

import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';

export default function ConceptRadarChart({ data }: { data: any[] }) {
    // Data format: [{ subject: 'Math', A: 120, fullMark: 150 }, ...]
    // Specifically: [{ concept: 'Recursion', score: 85 }, ...]

    if (!data || data.length < 3) {
        return (
            <div className="h-64 flex flex-col items-center justify-center text-gray-500 text-center p-4">
                <span className="text-2xl mb-2">🕸️</span>
                <p>Complete at least 3 modules to unlock the Skill Radar.</p>
            </div>
        );
    }

    return (
        <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>
                    <PolarGrid stroke="#374151" />
                    <PolarAngleAxis dataKey="category" tick={{ fill: '#e5e7eb', fontSize: 10 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar
                        name="Mastery"
                        dataKey="score"
                        stroke="#10b981"
                        fill="#10b981"
                        fillOpacity={0.5}
                    />
                    <Tooltip
                        contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#f3f4f6' }}
                    />
                </RadarChart>
            </ResponsiveContainer>
        </div>
    );
}
