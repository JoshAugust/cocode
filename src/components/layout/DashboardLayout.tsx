'use client';

import React, { useState } from 'react';
import { useVibeStore, AppMode } from '@/store/useVibeStore';
import { Layout, Code, Users, Zap, Bell, CheckCircle, Settings } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import SettingsModal from '@/components/modals/SettingsModal';

function cn(...inputs: (string | undefined | null | false)[]) {
    return twMerge(clsx(inputs));
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { currentMode, setMode, projectMeta, apiKey } = useVibeStore();
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    const navItems = [
        { mode: 'WAR_ROOM' as AppMode, label: 'Plan', icon: Layout },
        { mode: 'BUILDER' as AppMode, label: 'Build', icon: Code },
        { mode: 'MEETING' as AppMode, label: 'Review', icon: Users },
    ];

    return (
        <div className="flex h-screen bg-slate-900 text-slate-100 font-sans overflow-hidden">
            <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
            {/* Sidebar */}
            <aside className="w-64 bg-slate-950 border-r border-slate-800 flex flex-col justify-between">
                <div>
                    {/* Logo Area */}
                    <div className="p-6 border-b border-slate-800 flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
                            <Zap className="w-5 h-5 text-white fill-white" />
                        </div>
                        <div>
                            <h1 className="font-bold text-lg tracking-tight">VibeSync</h1>
                            <p className="text-xs text-slate-500">Prototype v1.0</p>
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className="p-4 space-y-2">
                        {navItems.map((item) => (
                            <button
                                key={item.mode}
                                onClick={() => setMode(item.mode)}
                                className={cn(
                                    "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200",
                                    currentMode === item.mode
                                        ? "bg-indigo-600/20 text-indigo-400 border border-indigo-600/30"
                                        : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                                )}
                            >
                                <item.icon className="w-5 h-5" />
                                <span className="font-medium">{item.label}</span>
                            </button>
                        ))}
                    </nav>
                </div>

                {/* Team Members */}
                <div className="bg-slate-950/50 flex-1 flex flex-col justify-end">
                    {/* Team Members */}
                    <div className="p-4 border-t border-slate-800">
                        <p className="text-xs font-semibold text-slate-500 mb-3 uppercase tracking-wider">Team online</p>
                        <div className="space-y-3 mb-6">
                            {[
                                { name: 'Alice Chen', role: 'Designer', color: 'bg-pink-500' },
                                { name: 'Bob Smith', role: 'Backend', color: 'bg-blue-500' },
                                { name: 'Charlie Kim', role: 'PM', color: 'bg-emerald-500' },
                            ].map((member, i) => (
                                <div key={i} className="flex items-center gap-3">
                                    <div className="relative">
                                        <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white", member.color)}>
                                            {member.name.charAt(0)}
                                        </div>
                                        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-slate-950 rounded-full"></div>
                                    </div>
                                    <div>
                                        <div className="text-sm font-medium text-slate-300">{member.name}</div>
                                        <div className="text-xs text-slate-500">{member.role}</div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Settings Button */}
                        <button
                            onClick={() => setIsSettingsOpen(true)}
                            className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-all group"
                        >
                            <div className="flex items-center gap-3">
                                <div className={cn(
                                    "p-1.5 rounded-md transition-colors",
                                    apiKey ? "bg-emerald-500/10 text-emerald-400" : "bg-slate-800 text-slate-500"
                                )}>
                                    <Settings className={cn("w-4 h-4", apiKey && "animate-spin-slow")} />
                                </div>
                                <span className="text-sm font-medium text-slate-400 group-hover:text-slate-200">Settings</span>
                            </div>
                            {apiKey && (
                                <div className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                            )}
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col min-w-0">
                {/* Top Bar */}
                <header className="h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-6">
                    <div className="flex items-center gap-4">
                        <h2 className="text-xl font-semibold text-white tracking-tight">{projectMeta.name}</h2>
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-xs text-slate-400 border border-slate-700">
                            {projectMeta.vibe} Vibe
                        </span>
                    </div>

                    <div className="flex items-center gap-4">
                        <button className="relative p-2 text-slate-400 hover:text-white transition-colors">
                            <Bell className="w-5 h-5" />
                            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                        </button>

                        {currentMode === 'MEETING' && (
                            <button className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-amber-950 px-4 py-2 rounded-md font-bold transition-all shadow-lg shadow-amber-500/20">
                                <Zap className="w-4 h-4 fill-current" />
                                Harmonize Project
                            </button>
                        )}
                    </div>
                </header>

                {/* Viewport */}
                <div className="flex-1 overflow-hidden relative bg-slate-900">
                    {children}
                </div>
            </main>
        </div>
    );
}
