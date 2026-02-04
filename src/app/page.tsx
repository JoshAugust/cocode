'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Zap, ArrowRight, Shield, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useVibeStore } from '@/store/useVibeStore';

export default function Home() {
  const router = useRouter();
  const { setApiKey } = useVibeStore();
  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const isValid = keyInput.startsWith('sk-');

  const handleEnter = () => {
    if (keyInput) {
      setApiKey(keyInput);
    }
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      {/* Background Gradients */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -left-20 w-[600px] h-[600px] bg-indigo-500/10 rounded-full blur-[100px]"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-sky-500/5 rounded-full blur-[100px]"></div>
        <div className="absolute -bottom-20 -right-20 w-[600px] h-[600px] bg-purple-500/10 rounded-full blur-[100px]"></div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-8 max-w-md w-full relative z-10 backdrop-blur-xl bg-opacity-80">
        <div className="flex justify-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <Zap className="w-8 h-8 text-white fill-white" />
          </div>
        </div>

        <h1 className="text-3xl font-bold text-center text-white mb-2 tracking-tight">VibeSync</h1>
        <p className="text-slate-400 text-center mb-8">Collaborate with AI agents in real-time.</p>

        <div className="mb-8">
          <label className="block text-sm font-medium text-slate-400 mb-2">
            LLM API Key (Optional for Demo)
          </label>
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="sk-..."
              className="w-full bg-slate-800 border border-slate-700 rounded-lg py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all pr-12"
            />
            <button
              onClick={() => setShowKey(!showKey)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 pointer-events-auto"
            >
              {showKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          {isValid && (
            <div className="flex items-center gap-2 mt-2 text-emerald-400 text-xs animate-in fade-in slide-in-from-top-1">
              <CheckCircle2 className="w-4 h-4" />
              <span className="font-medium">Valid Format Detected</span>
            </div>
          )}
        </div>

        <div className="space-y-4 mb-8">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
            <Shield className="w-5 h-5 text-emerald-400" />
            <span className="text-slate-300 text-sm">Secure Workspace</span>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <span className="text-slate-300 text-sm">Real-time Sync</span>
          </div>
        </div>

        <button
          onClick={handleEnter}
          className="group w-full bg-slate-100 hover:bg-white text-slate-950 font-bold py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-indigo-500/10"
        >
          Enter Workspace <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </button>

        <p className="mt-6 text-center text-xs text-slate-600">
          Version 1.0.0 (MVP Prototype)
        </p>
      </div>
    </div>
  );
}
