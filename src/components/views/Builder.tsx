'use client';

import React, { useState, useRef, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { Folder, FileCode, Bot, Send, User, Loader2, Save, Check } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useVibeStore } from '@/store/useVibeStore';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';
import { GoogleGenerativeAI } from '@google/generative-ai';

function cn(...inputs: (string | undefined | null | false)[]) {
    return twMerge(clsx(inputs));
}

// Simple debounce utility
function debounce<T extends (...args: any[]) => any>(fn: T, ms: number) {
    let timeoutId: ReturnType<typeof setTimeout>;
    return (...args: Parameters<T>) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => fn(...args), ms);
    };
}

interface Message {
    id: string;
    role: 'user' | 'agent';
    text: string;
    timestamp: Date;
}

interface ProjectFile {
    id: string;
    name: string;
    content: string;
    assignedTo: string;
    assignedToName?: string;
    language?: string;
    lastModified?: number;
}

export default function Builder() {
    const { currentProject, apiKey } = useVibeStore();
    const [user] = useAuthState(auth);

    // Files state
    const [files, setFiles] = useState<ProjectFile[]>([]);
    const [selectedFile, setSelectedFile] = useState<ProjectFile | null>(null);
    const [editorContent, setEditorContent] = useState<string>('');
    const [isSaving, setIsSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

    // Chat state
    const [messages, setMessages] = useState<Message[]>([
        { id: '1', role: 'agent', text: 'Hello! I can help you build this component. Select a file and tell me what changes you\'d like.', timestamp: new Date() },
    ]);
    const [inputValue, setInputValue] = useState('');
    const [isThinking, setIsThinking] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);

    // Fetch files from Firestore
    useEffect(() => {
        if (!currentProject?.id) return;

        const unsubscribe = onSnapshot(
            collection(db, 'projects', currentProject.id, 'files'),
            (snapshot) => {
                const fetchedFiles = snapshot.docs.map(d => ({
                    id: d.id,
                    ...d.data()
                })) as ProjectFile[];
                setFiles(fetchedFiles);

                // Auto-select first file if none selected
                if (fetchedFiles.length > 0 && !selectedFile) {
                    setSelectedFile(fetchedFiles[0]);
                    setEditorContent(fetchedFiles[0].content || '');
                }
            }
        );

        return () => unsubscribe();
    }, [currentProject?.id]);

    // Scroll chat to bottom
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Debounced save function
    const debouncedSave = useRef(
        debounce(async (fileId: string, content: string) => {
            if (!currentProject?.id) return;
            setSaveStatus('saving');
            try {
                await updateDoc(doc(db, 'projects', currentProject.id, 'files', fileId), {
                    content,
                    lastModified: Date.now()
                });
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus('idle'), 2000);
            } catch (err) {
                console.error('Error saving file:', err);
                setSaveStatus('idle');
            }
        }, 1500)
    ).current;

    // Handle editor changes
    const handleEditorChange = (value: string | undefined) => {
        if (!value || !selectedFile) return;
        setEditorContent(value);
        setSaveStatus('saving');
        debouncedSave(selectedFile.id, value);
    };

    // Handle file selection
    const handleFileSelect = (file: ProjectFile) => {
        setSelectedFile(file);
        setEditorContent(file.content || '');
        setSaveStatus('idle');
    };

    // Handle AI chat
    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputValue.trim() || !selectedFile || !currentProject?.id) return;

        const userMsg: Message = {
            id: Date.now().toString(),
            role: 'user',
            text: inputValue,
            timestamp: new Date(),
        };

        setMessages(prev => [...prev, userMsg]);
        setInputValue('');
        setIsThinking(true);

        try {
            let newContent = editorContent;
            let agentResponse = '';

            if (apiKey) {
                const genAI = new GoogleGenerativeAI(apiKey);
                const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

                const prompt = `You are a code assistant. The user is editing a file called "${selectedFile.name}".

Current file content:
\`\`\`
${editorContent}
\`\`\`

User request: "${inputValue}"

Respond with ONLY the updated code. Do not include any explanation, markdown code blocks, or backticks. Just return the raw code that should replace the current file content.`;

                const result = await model.generateContent(prompt);
                const response = await result.response;
                newContent = response.text().trim();

                // Clean up any accidental markdown
                if (newContent.startsWith('```')) {
                    const lines = newContent.split('\n');
                    lines.shift(); // Remove first line (```typescript or similar)
                    if (lines[lines.length - 1] === '```') {
                        lines.pop();
                    }
                    newContent = lines.join('\n');
                }

                agentResponse = `I've updated ${selectedFile.name} based on your request. Check the editor!`;
            } else {
                // Fallback simulation
                agentResponse = "I'd love to help, but no API key is configured. Please add your Gemini API key in Settings.";
            }

            // Update editor and save
            if (newContent !== editorContent && apiKey) {
                setEditorContent(newContent);
                await updateDoc(doc(db, 'projects', currentProject.id, 'files', selectedFile.id), {
                    content: newContent,
                    lastModified: Date.now()
                });
            }

            const agentMsg: Message = {
                id: (Date.now() + 1).toString(),
                role: 'agent',
                text: agentResponse,
                timestamp: new Date(),
            };
            setMessages(prev => [...prev, agentMsg]);

        } catch (err) {
            console.error('AI error:', err);
            const errorMsg: Message = {
                id: (Date.now() + 1).toString(),
                role: 'agent',
                text: 'Sorry, I encountered an error processing your request. Please try again.',
                timestamp: new Date(),
            };
            setMessages(prev => [...prev, errorMsg]);
        } finally {
            setIsThinking(false);
        }
    };

    // Group files into "My Files" and "Team Files"
    const myFiles = files.filter(f => f.assignedTo === user?.uid);
    const teamFiles = files.filter(f => f.assignedTo !== user?.uid && f.assignedTo !== 'ai_agent');
    const aiFiles = files.filter(f => f.assignedTo === 'ai_agent');

    return (
        <div className="flex h-full">
            {/* File Tree */}
            <div className="w-64 bg-slate-950 border-r border-slate-800 flex flex-col">
                <div className="p-3 border-b border-slate-800 text-xs font-semibold text-slate-500 uppercase">
                    Explorer
                </div>
                <div className="flex-1 overflow-y-auto py-2">
                    {files.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                            <Loader2 className="w-6 h-6 animate-spin text-slate-600 mx-auto mb-2" />
                            <p className="text-xs text-slate-600">Loading files...</p>
                        </div>
                    ) : (
                        <>
                            {/* My Files */}
                            {myFiles.length > 0 && (
                                <div className="mb-4">
                                    <div className="px-3 py-1 text-xs font-bold text-indigo-400 uppercase tracking-wider">
                                        My Files
                                    </div>
                                    {myFiles.map(file => (
                                        <FileItem
                                            key={file.id}
                                            file={file}
                                            isSelected={selectedFile?.id === file.id}
                                            onClick={() => handleFileSelect(file)}
                                            isOwn
                                        />
                                    ))}
                                </div>
                            )}

                            {/* Team Files */}
                            {teamFiles.length > 0 && (
                                <div className="mb-4">
                                    <div className="px-3 py-1 text-xs font-bold text-slate-500 uppercase tracking-wider">
                                        Team Files
                                    </div>
                                    {teamFiles.map(file => (
                                        <FileItem
                                            key={file.id}
                                            file={file}
                                            isSelected={selectedFile?.id === file.id}
                                            onClick={() => handleFileSelect(file)}
                                        />
                                    ))}
                                </div>
                            )}

                            {/* AI Files */}
                            {aiFiles.length > 0 && (
                                <div className="mb-4">
                                    <div className="px-3 py-1 text-xs font-bold text-purple-400 uppercase tracking-wider">
                                        AI Tasks
                                    </div>
                                    {aiFiles.map(file => (
                                        <FileItem
                                            key={file.id}
                                            file={file}
                                            isSelected={selectedFile?.id === file.id}
                                            onClick={() => handleFileSelect(file)}
                                            isAI
                                        />
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Code Editor */}
            <div className="flex-1 flex flex-col min-w-0 bg-[#1e1e1e]">
                <div className="flex items-center justify-between h-10 bg-[#1e1e1e] border-b border-slate-800 px-4">
                    <div className="text-sm text-slate-300 flex items-center gap-2">
                        <FileCode className="w-4 h-4 text-blue-400" />
                        {selectedFile?.name || 'No file selected'}
                        {selectedFile?.assignedToName && (
                            <span className="text-xs text-slate-500 ml-2">
                                ({selectedFile.assignedToName})
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                        {saveStatus === 'saving' && (
                            <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                Saving...
                            </>
                        )}
                        {saveStatus === 'saved' && (
                            <>
                                <Check className="w-3 h-3 text-green-400" />
                                Saved
                            </>
                        )}
                    </div>
                </div>
                <div className="flex-1 relative">
                    {selectedFile ? (
                        <Editor
                            height="100%"
                            language={selectedFile.language || 'typescript'}
                            value={editorContent}
                            onChange={handleEditorChange}
                            theme="vs-dark"
                            options={{
                                minimap: { enabled: false },
                                fontSize: 14,
                                padding: { top: 16 },
                                wordWrap: 'on',
                            }}
                        />
                    ) : (
                        <div className="flex items-center justify-center h-full text-slate-600">
                            <p>Select a file to start editing</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Agent Chat */}
            <div className="w-80 bg-slate-900 border-l border-slate-800 flex flex-col">
                <div className="p-3 border-b border-slate-800 flex items-center gap-2">
                    <Bot className="w-5 h-5 text-indigo-400" />
                    <span className="font-semibold text-slate-200">Vibe Agent</span>
                    {selectedFile && (
                        <span className="text-xs text-slate-500 ml-auto truncate max-w-24">
                            {selectedFile.name}
                        </span>
                    )}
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
                    {isThinking && (
                        <div className="flex gap-3">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-indigo-600">
                                <Bot className="w-4 h-4 text-white" />
                            </div>
                            <div className="rounded-lg p-3 text-sm bg-slate-800 text-slate-200 flex items-center gap-2">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Thinking...
                            </div>
                        </div>
                    )}
                    <div ref={chatEndRef} />
                </div>

                <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-800 bg-slate-950">
                    <div className="relative">
                        <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            placeholder={selectedFile ? `Modify ${selectedFile.name}...` : "Select a file first..."}
                            disabled={!selectedFile || isThinking}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-4 pr-10 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
                        />
                        <button
                            type="submit"
                            className="absolute right-2 top-2 p-1 text-slate-400 hover:text-indigo-400 transition-colors disabled:opacity-50"
                            disabled={!inputValue.trim() || !selectedFile || isThinking}
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// File Item Component
function FileItem({ file, isSelected, onClick, isOwn = false, isAI = false }: {
    file: ProjectFile;
    isSelected: boolean;
    onClick: () => void;
    isOwn?: boolean;
    isAI?: boolean;
}) {
    return (
        <div
            onClick={onClick}
            className={cn(
                "flex items-center gap-2 py-1.5 px-3 cursor-pointer text-sm transition-colors",
                isSelected
                    ? "bg-indigo-600/20 text-indigo-300 border-l-2 border-indigo-500"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200 border-l-2 border-transparent"
            )}
        >
            <FileCode className={cn(
                "w-4 h-4",
                isOwn ? "text-indigo-400" : isAI ? "text-purple-400" : "text-blue-400"
            )} />
            <span className="truncate flex-1">{file.name}</span>
            {file.assignedToName && !isOwn && (
                <span className={cn(
                    "text-xs px-1.5 py-0.5 rounded-full",
                    isAI ? "bg-purple-500/20 text-purple-300" : "bg-slate-700 text-slate-400"
                )}>
                    {isAI ? 'AI' : file.assignedToName?.split(' ')[0]}
                </span>
            )}
        </div>
    );
}
