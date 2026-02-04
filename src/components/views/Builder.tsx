'use client';

import React, { useState, useRef, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { Folder, FileCode, Bot, Send, User } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: (string | undefined | null | false)[]) {
    return twMerge(clsx(inputs));
}

interface Message {
    id: string;
    role: 'user' | 'agent';
    text: string;
    timestamp: Date;
}

const files = [
    {
        name: 'src', type: 'folder', isOpen: true, children: [
            {
                name: 'components', type: 'folder', isOpen: true, children: [
                    { name: 'Header.tsx', type: 'file' },
                    { name: 'Button.tsx', type: 'file' },
                    { name: 'Hero.tsx', type: 'file' },
                ]
            },
            { name: 'utils', type: 'folder', isOpen: false, children: [] },
            { name: 'page.tsx', type: 'file' },
        ]
    },
    { name: 'package.json', type: 'file' },
    { name: 'tailwind.config.js', type: 'file' },
];

const FileTreeItem = ({ item, depth = 0 }: { item: any, depth?: number }) => {
    return (
        <div>
            <div
                className="flex items-center gap-2 py-1 px-2 hover:bg-slate-800 cursor-pointer text-slate-400 hover:text-slate-200 text-sm"
                style={{ paddingLeft: `${depth * 12 + 8}px` }}
            >
                {item.type === 'folder' ? <Folder className="w-4 h-4 text-indigo-400" /> : <FileCode className="w-4 h-4 text-blue-400" />}
                <span>{item.name}</span>
            </div>
            {item.children && item.isOpen && (
                <div>
                    {item.children.map((child: any) => (
                        <FileTreeItem key={child.name} item={child} depth={depth + 1} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default function Builder() {
    const [messages, setMessages] = useState<Message[]>([
        { id: '1', role: 'agent', text: 'Hello! I am ready to help you build.', timestamp: new Date() },
    ]);
    const [inputValue, setInputValue] = useState('');
    const chatEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputValue.trim()) return;

        const userMsg: Message = {
            id: Date.now().toString(),
            role: 'user',
            text: inputValue,
            timestamp: new Date(),
        };

        setMessages(prev => [...prev, userMsg]);
        setInputValue('');

        // Simulate Agent Delay
        setTimeout(() => {
            const agentMsg: Message = {
                id: (Date.now() + 1).toString(),
                role: 'agent',
                text: 'I updated the component based on your request.',
                timestamp: new Date(),
            };
            setMessages(prev => [...prev, agentMsg]);
        }, 1500);
    };

    const initialCode = `// src/components/Hero.tsx
import React from 'react';

export default function Hero() {
  return (
    <div className="bg-slate-900 text-white min-h-[400px] flex flex-col justify-center items-center">
      <h1 className="text-5xl font-bold mb-4">Welcome to VibeSync</h1>
      <p className="text-xl text-slate-400 mb-8">Build faster with AI collaboration.</p>
      <button className="px-6 py-3 bg-indigo-600 rounded-lg font-semibold hover:bg-indigo-500 transition">
        Get Started
      </button>
    </div>
  );
}`;

    return (
        <div className="flex h-full">
            {/* File Tree */}
            <div className="w-60 bg-slate-950 border-r border-slate-800 flex flex-col">
                <div className="p-3 border-b border-slate-800 text-xs font-semibold text-slate-500 uppercase">Explorer</div>
                <div className="flex-1 overflow-y-auto py-2">
                    {files.map(file => <FileTreeItem key={file.name} item={file} />)}
                </div>
            </div>

            {/* Code Editor */}
            <div className="flex-1 flex flex-col min-w-0 bg-[#1e1e1e]">
                <div className="flex items-center h-9 bg-[#1e1e1e] border-b border-slate-800 px-4">
                    <div className="text-sm text-slate-300 flex items-center gap-2">
                        <FileCode className="w-4 h-4 text-blue-400" />
                        Hero.tsx
                    </div>
                </div>
                <div className="flex-1 relative">
                    <Editor
                        height="100%"
                        defaultLanguage="javascript"
                        defaultValue={initialCode}
                        theme="vs-dark"
                        options={{
                            minimap: { enabled: false },
                            fontSize: 14,
                            padding: { top: 16 },
                        }}
                    />
                </div>
            </div>

            {/* Agent Chat */}
            <div className="w-80 bg-slate-900 border-l border-slate-800 flex flex-col">
                <div className="p-3 border-b border-slate-800 flex items-center gap-2">
                    <Bot className="w-5 h-5 text-indigo-400" />
                    <span className="font-semibold text-slate-200">Vibe Agent</span>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.map((msg) => (
                        <div key={msg.id} className={cn("flex gap-3", msg.role === 'user' ? "flex-row-reverse" : "")}>
                            <div className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                                msg.role === 'agent' ? "bg-indigo-600" : "bg-slate-700"
                            )}>
                                {msg.role === 'agent' ? <Bot className="w-4 h-4 text-white" /> : <User className="w-4 h-4 text-white" />}
                            </div>
                            <div className={cn(
                                "rounded-lg p-3 text-sm max-w-[80%]",
                                msg.role === 'agent' ? "bg-slate-800 text-slate-200" : "bg-indigo-600/20 text-indigo-200"
                            )}>
                                {msg.text}
                            </div>
                        </div>
                    ))}
                    <div ref={chatEndRef} />
                </div>

                <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-800 bg-slate-950">
                    <div className="relative">
                        <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            placeholder="Ask Agent to edit code..."
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-4 pr-10 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                        />
                        <button
                            type="submit"
                            className="absolute right-2 top-2 p-1 text-slate-400 hover:text-indigo-400 transition-colors"
                            disabled={!inputValue.trim()}
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
