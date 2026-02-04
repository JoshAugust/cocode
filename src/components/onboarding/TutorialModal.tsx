'use client';

import React, { useState, useEffect } from 'react';
import { X, ArrowRight, Check, Layout, Code, Users } from 'lucide-react';

interface TutorialStep {
    title: string;
    description: string;
    icon: React.ReactNode;
    image?: string;
}

const steps: TutorialStep[] = [
    {
        title: "Welcome to VibeSync",
        description: "Your all-in-one platform for real-time collaborative coding designed for flow and vibes.",
        icon: <span className="text-4xl">👋</span>,
    },
    {
        title: "The War Room",
        description: "Start here to plan your project. Brainstorm features, chat with AI, and assign tasks to your team.",
        icon: <Layout className="w-12 h-12 text-indigo-500" />,
    },
    {
        title: "The Builder",
        description: "Write code in real-time with your teammates. See cursors, live edits, and get AI assistance.",
        icon: <Code className="w-12 h-12 text-emerald-500" />,
    },
    {
        title: "The Meeting Room",
        description: "Resolve conflicts and review changes together before shipping. Keep the vibe harmonious.",
        icon: <Users className="w-12 h-12 text-amber-500" />,
    },
];

export default function TutorialModal() {
    const [isOpen, setIsOpen] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);

    useEffect(() => {
        const hasSeenTutorial = localStorage.getItem('vibesync_tutorial_seen');
        if (!hasSeenTutorial) {
            setIsOpen(true);
        }
    }, []);

    const handleNext = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(currentStep + 1);
        } else {
            handleClose();
        }
    };

    const handleClose = () => {
        setIsOpen(false);
        localStorage.setItem('vibesync_tutorial_seen', 'true');
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative animate-in zoom-in-95 duration-300">

                {/* Progress Bar */}
                <div className="flex w-full h-1 bg-slate-800">
                    {steps.map((_, idx) => (
                        <div
                            key={idx}
                            className={`h-full transition-all duration-300 ease-out flex-1 ${idx <= currentStep ? 'bg-indigo-500' : 'bg-transparent'}`}
                        />
                    ))}
                </div>

                <button
                    onClick={handleClose}
                    className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="p-8 flex flex-col items-center text-center">
                    <div className="mb-6 p-6 bg-slate-800/50 rounded-full border border-slate-700 shadow-xl shadow-indigo-500/10">
                        {steps[currentStep].icon}
                    </div>

                    <h2 className="text-2xl font-bold text-white mb-3 tracking-tight">
                        {steps[currentStep].title}
                    </h2>

                    <p className="text-slate-400 mb-8 leading-relaxed">
                        {steps[currentStep].description}
                    </p>

                    <button
                        onClick={handleNext}
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3.5 px-6 rounded-xl transition-all flex items-center justify-center gap-2 group"
                    >
                        {currentStep === steps.length - 1 ? 'Get Started' : 'Next'}
                        {currentStep === steps.length - 1 ? (
                            <Check className="w-5 h-5" />
                        ) : (
                            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        )}
                    </button>
                </div>

                <div className="bg-slate-950 p-4 text-center border-t border-slate-800">
                    <p className="text-xs text-slate-600">
                        Step {currentStep + 1} of {steps.length}
                    </p>
                </div>
            </div>
        </div>
    );
}
