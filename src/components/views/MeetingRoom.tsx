'use client';

import React, { useState } from 'react';
import { AlertTriangle, Check, X, ArrowRight } from 'lucide-react';
import { useVibeStore } from '@/store/useVibeStore';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
    return twMerge(clsx(inputs));
}

export default function MeetingRoom() {
    const { resolveConflict } = useVibeStore();
    const [heroColor, setHeroColor] = useState('bg-slate-900');
    const [resolved, setResolved] = useState(false);

    const handleAccept = () => {
        setHeroColor('bg-purple-600'); // Neon Purple
        setResolved(true);
        resolveConflict();
    };

    return (
        <div className="flex w-full h-full">
            {/* Left Side: The Conflict */}
            <div className="w-1/2 p-12 bg-slate-950 flex flex-col justify-center items-start border-r border-slate-800 relative overflow-hidden">

                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-500 to-red-600"></div>

                <div className="mb-8">
                    <h2 className="text-3xl font-bold text-white mb-2">Integration Review</h2>
                    <p className="text-slate-400">Reviewing pending changes from the team.</p>
                </div>

                {!resolved ? (
                    <div className="w-full max-w-md bg-slate-900 border border-amber-500/50 rounded-xl p-6 shadow-2xl shadow-amber-900/10 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <AlertTriangle className="w-24 h-24 text-amber-500" />
                        </div>

                        <div className="flex items-center gap-3 mb-4 text-amber-500">
                            <AlertTriangle className="w-6 h-6" />
                            <span className="font-bold tracking-wide uppercase text-xs">Conflict Detected</span>
                        </div>

                        <h3 className="text-xl font-semibold text-white mb-2">Header Color Mismatch</h3>
                        <p className="text-slate-400 text-sm mb-6">
                            Design team specified "Neon Purple" but implementation found "Slate 900".
                        </p>

                        <div className="flex gap-3">
                            <button
                                onClick={handleAccept}
                                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all hover:scale-105 active:scale-95"
                            >
                                <Check className="w-4 h-4" />
                                Accept Fix
                            </button>
                            <button className="flex-1 bg-red-900/30 hover:bg-red-900/50 text-red-200 border border-red-800 py-2.5 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all">
                                <X className="w-4 h-4" />
                                Reject
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="w-full max-w-md bg-emerald-900/10 border border-emerald-500/30 rounded-xl p-8 flex flex-col items-center text-center animate-in fade-in zoom-in duration-300">
                        <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mb-4">
                            <Check className="w-8 h-8 text-emerald-400" />
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">Conflict Resolved</h3>
                        <p className="text-emerald-200/70 text-sm">The project is now harmonized.</p>
                    </div>
                )}
            </div>

            {/* Right Side: The Preview */}
            <div className="w-1/2 bg-slate-100 flex items-center justify-center relative">
                <div className="absolute top-4 right-4 px-3 py-1 bg-white/50 backdrop-blur-md rounded-full text-xs font-bold text-slate-600 uppercase tracking-widest border border-white/20">
                    Live Preview
                </div>

                {/* Mock Hero Section */}
                <div className={cn("w-full aspect-video max-w-lg rounded-xl shadow-2xl flex flex-col items-center justify-center p-8 transition-colors duration-700", heroColor)}>
                    <h1 className="text-4xl font-extrabold text-white mb-4 text-center tracking-tight">
                        Future is Here
                    </h1>
                    <p className="text-white/70 text-center mb-8 max-w-xs">
                        Experience the next generation of digital collaboration.
                    </p>
                    <button className="px-6 py-2 bg-white text-slate-900 rounded-full font-bold hover:bg-opacity-90 transition-transform hover:scale-105 shadow-lg">
                        Get Started <ArrowRight className="w-4 h-4 inline ml-1" />
                    </button>
                </div>
            </div>
        </div>
    );
}
