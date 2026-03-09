
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOutAction } from '@/app/actions/auth';
import { useState } from 'react';

export default function Sidebar({ user }: { user: any }) {
    const pathname = usePathname();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const links = [
        { name: 'Overview', href: '/dashboard', icon: '📊' },
        ...(user.role === 'MENTOR' ? [
            { name: 'My Modules', href: '/dashboard/modules', icon: '📚' },
            { name: 'Students', href: '/dashboard/students', icon: '👨‍🎓' },
        ] : [
            { name: 'My Learning', href: '/dashboard/modules', icon: '🚀' }, // Students see assignments mainly
        ]),
        { name: 'Profile', href: '/dashboard/profile', icon: '👤' },
    ];

    const isActive = (path: string) => pathname === path;

    return (
        <>
            {/* Mobile Toggle */}
            <button
                className="lg:hidden fixed top-4 right-4 z-50 p-2 bg-gray-800 rounded-lg text-white"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
                {isMobileMenuOpen ? '✕' : '☰'}
            </button>

            {/* Sidebar Container */}
            <aside className={`
                fixed top-0 left-0 h-screen w-64 glass-panel border-r border-white/10 flex flex-col transition-transform duration-300 z-40
                ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            `}>
                {/* Brand */}
                <div className="p-6 border-b border-white/5">
                    <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent flex items-center gap-2">
                        <span className="text-3xl">✨</span> AI Mentor
                    </h1>
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                    {links.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${isActive(link.href)
                                    ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30 shadow-lg shadow-blue-900/20'
                                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                                }`}
                        >
                            <span className="text-xl group-hover:scale-110 transition-transform">{link.icon}</span>
                            <span className="font-medium">{link.name}</span>
                        </Link>
                    ))}
                </nav>

                {/* User Profile & Logout */}
                <div className="p-4 border-t border-white/5 bg-black/20">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">
                            {user.name?.[0] || 'U'}
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-gray-300 border border-white/5">
                                {user.role}
                            </span>
                        </div>
                    </div>

                    <form action={signOutAction}>
                        <button className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 transition-all text-sm font-semibold">
                            <span>🚪</span> Sign Out
                        </button>
                    </form>
                </div>
            </aside>

            {/* Overlay for mobile */}
            {isMobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-black/60 z-30 lg:hidden backdrop-blur-sm"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}
        </>
    );
}
