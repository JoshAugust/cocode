'use client';

import React, { useState } from 'react';
import { useVibeStore } from '@/store/useVibeStore';
import { X, CheckCircle2, AlertCircle, Eye, EyeOff } from 'lucide-react';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
    const { apiKey, setApiKey } = useVibeStore();
    const [inputValue, setInputValue] = useState(apiKey || '');
    const [showKey, setShowKey] = useState(false);
    const isValid = inputValue.startsWith('sk-');

    if (!isOpen) return null;

    const handleSave = () => {
        setApiKey(inputValue);
        onClose();
    };

    const handleClear = () => {
        setApiKey(null);
        setInputValue('');
    };

    // Partially hide key for display
    const maskedKey = apiKey
        ? apiKey.substring(0, 3) + '...' + apiKey.substring(apiKey.length - 4)
        : '';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-6 w-full max-w-md relative animate-in zoom-in-95 duration-200">

                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>

                <h2 className="text-xl font-bold text-white mb-1">Workspace Settings</h2>
                <p className="text-slate-400 text-sm mb-6">Manage your API keys and preferences.</p>

                <div className="bg-slate-950 rounded-lg p-4 border border-slate-800 mb-6">
                    <h3 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
                        LLM Provider Key
                        {apiKey ? (
                            <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 text-[10px] uppercase rounded-full border border-emerald-500/20">Active</span>
                        ) : (
                            <span className="px-2 py-0.5 bg-slate-800 text-slate-500 text-[10px] uppercase rounded-full border border-slate-700">Missing</span>
                        )}
                    </h3>

                    <div className="relative mb-2">
                        <input
                            type={showKey ? 'text' : 'password'}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            placeholder="Enter sk-..."
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg py-2.5 px-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 pr-10"
                        />
                        <button
                            onClick={() => setShowKey(!showKey)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 pointer-events-auto"
                        >
                            {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                    </div>

                    {inputValue && isValid && (
                        <div className="flex items-center gap-2 text-emerald-400 text-xs mb-3">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Valid format</span>
                        </div>
                    )}

                    {inputValue && !isValid && (
                        <div className="flex items-center gap-2 text-amber-500 text-xs mb-3">
                            <AlertCircle className="w-3 h-3" />
                            <span>Warning: Key usually starts with sk-</span>
                        </div>
                    )}

                    <div className="flex justify-between items-center mt-4 pt-4 border-t border-slate-800">
                        <button
                            onClick={handleClear}
                            className="text-xs text-red-400 hover:text-red-300 hover:underline"
                        >
                            Clear Key
                        </button>
                        <div className="flex gap-2">
                            <button
                                onClick={onClose}
                                className="px-3 py-1.5 text-sm text-slate-400 hover:text-white transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSave}
                                className="px-3 py-1.5 text-sm bg-indigo-600 hover:bg-indigo-500 text-white rounded-md font-medium transition-colors"
                            >
                                Save Changes
                            </button>
                        </div>
                    </div>
                </div>

                <div className="text-center">
                    <p className="text-[10px] text-slate-600">
                        Keys are stored in session storage and cleared when you close the tab.
                    </p>
                </div>

            </div>
        </div>
    );
}
