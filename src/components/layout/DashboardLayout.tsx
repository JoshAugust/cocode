'use client';

import React, { useState } from 'react';
import { useVibeStore, AppMode } from '@/store/useVibeStore';
import { useAuth } from '@/contexts/AuthContext';
import { Layout, Code, Users, Zap, Bell, Settings, LogOut, Copy, Check } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import SettingsModal from '@/components/modals/SettingsModal';
import TaskAssignmentModal from '@/components/modals/TaskAssignmentModal';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

function cn(...inputs: (string | undefined | null | false)[]) {
    return twMerge(clsx(inputs));
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { currentMode, setMode, currentProject, onlineUsers, apiKey } = useVibeStore();
    const { user, signOut } = useAuth();
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isAssignmentOpen, setIsAssignmentOpen] = useState(false);
    const [copied, setCopied] = useState(false);

    const navItems = [
        { mode: 'WAR_ROOM' as AppMode, label: 'Plan', icon: Layout },
        { mode: 'BUILDER' as AppMode, label: 'Build', icon: Code },
        { mode: 'MEETING' as AppMode, label: 'Review', icon: Users },
    ];

    const handleCopyLink = () => {
        const url = `${window.location.origin}/dashboard?project=${currentProject?.id}`;
        navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleStartProject = () => {
        setIsAssignmentOpen(true);
    };

    return (
        <div className="flex h-screen bg-slate-900 text-slate-100 font-sans overflow-hidden">
            <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
            <TaskAssignmentModal isOpen={isAssignmentOpen} onClose={() => setIsAssignmentOpen(false)} />

            {/* Sidebar */}
            <aside className="w-64 bg-slate-950 border-r border-slate-800 flex flex-col justify-between">
                <div className="flex-1">
                    {/* Logo Area */}
                    <div className="p-6 border-b border-slate-800 flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
                            <Zap className="w-5 h-5 text-white fill-white" />
                        </div>
                        <div>
                            <h1 className="font-bold text-lg tracking-tight">VibeSync</h1>
                            <p className="text-xs text-slate-500">{currentProject?.name || 'No Project'}</p>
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

                    {/* Invite Link */}
                    <div className="px-4 mt-4">
                        <button
                            onClick={handleCopyLink}
                            className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-sm transition-all"
                        >
                            <span className="text-slate-400">Invite Link</span>
                            {copied ? (
                                <Check className="w-4 h-4 text-emerald-400" />
                            ) : (
                                <Copy className="w-4 h-4 text-slate-500" />
                            )}
                        </button>
                    </div>
                </div>

                {/* Bottom Area: Team & Settings */}
                <div className="bg-slate-950/50">
                    {/* Team Members */}
                    <div className="p-4 border-t border-slate-800">
                        <p className="text-xs font-semibold text-slate-500 mb-3 uppercase tracking-wider">Online Now</p>
                        <div className="space-y-3 mb-6">
                            {onlineUsers.length === 0 ? (
                                <p className="text-xs text-slate-600">No one else is online</p>
                            ) : (
                                onlineUsers.map((member: any) => (
                                    <div key={member.userId || member.oderId} className="flex items-center gap-3">
                                        <div className="relative">
                                            {member.photoURL ? (
                                                <img
                                                    src={member.photoURL}
                                                    alt={member.displayName}
                                                    className="w-8 h-8 rounded-full"
                                                />
                                            ) : (
                                                <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-bold text-white">
                                                    {(member.displayName || 'A').charAt(0)}
                                                </div>
                                            )}
                                            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-slate-950 rounded-full"></div>
                                        </div>
                                        <div>
                                            <div className="text-sm font-medium text-slate-300">
                                                {member.displayName}
                                                {(member.userId === user?.uid || member.oderId === user?.uid) && (
                                                    <span className="text-xs text-slate-500 ml-1">(You)</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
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
                                    <Settings className="w-4 h-4" />
                                </div>
                                <span className="text-sm font-medium text-slate-400 group-hover:text-slate-200">Settings</span>
                            </div>
                            {apiKey && (
                                <div className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                            )}
                        </button>

                        {/* Sign Out */}
                        <button
                            onClick={signOut}
                            className="w-full flex items-center gap-3 px-3 py-2 mt-2 rounded-lg hover:bg-slate-800 transition-all text-slate-500 hover:text-slate-300"
                        >
                            <LogOut className="w-4 h-4" />
                            <span className="text-sm">Sign Out</span>
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col min-w-0">
                {/* Top Bar */}
                <header className="h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-6">
                    <div className="flex items-center gap-4">
                        <h2 className="text-xl font-semibold text-white tracking-tight">
                            {currentProject?.name || 'Project'}
                        </h2>
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-xs text-slate-400 border border-slate-700">
                            {currentProject?.vibe || 'Default'} Vibe
                        </span>
                    </div>

                    <div className="flex items-center gap-4">
                        <button className="relative p-2 text-slate-400 hover:text-white transition-colors">
                            <Bell className="w-5 h-5" />
                        </button>

                        {currentMode === 'MEETING' && (
                            <button className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-amber-950 px-4 py-2 rounded-md font-bold transition-all shadow-lg shadow-amber-500/20">
                                <Zap className="w-4 h-4 fill-current" />
                                Harmonize Project
                            </button>
                        )}

                        {currentMode === 'WAR_ROOM' && (
                            <button
                                onClick={handleStartProject}
                                className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-emerald-950 px-4 py-2 rounded-md font-bold transition-all shadow-lg shadow-emerald-500/20"
                            >
                                <Code className="w-4 h-4" />
                                Start Coding
                            </button>
                        )}
                    </div>
                </header>

                {/* Viewport */}
                <div className="flex-1 overflow-hidden relative bg-slate-900">
                    {children}
                </div>
            </main>

            {/* Remote Cursors */}
            {onlineUsers
                .filter((u) => u.oderId !== user?.uid && u.cursor)
                .map((u) => (
                    <div
                        key={u.oderId}
                        className="fixed pointer-events-none z-50 transition-all duration-100"
                        style={{ left: u.cursor!.x, top: u.cursor!.y }}
                    >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                            <path d="M5 3L19 12L12 13L9 20L5 3Z" fill="#6366f1" stroke="#4f46e5" strokeWidth="2" />
                        </svg>
                        <span className="ml-3 px-2 py-1 bg-indigo-600 text-white text-xs rounded-md whitespace-nowrap">
                            {u.displayName}
                        </span>
                    </div>
                ))}
        </div>
    );
}
