'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User } from 'lucide-react';
import { useVibeStore } from '@/store/useVibeStore';
import { useAuth } from '@/contexts/AuthContext';
import {
    collection,
    addDoc,
    updateDoc,
    setDoc,
    doc,
    query,
    orderBy,
    onSnapshot,
    serverTimestamp,
    Timestamp,
    writeBatch
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { GoogleGenerativeAI } from '@google/generative-ai';

interface Message {
    id: string;
    text: string;
    senderId: string;
    senderName: string;
    createdAt: Timestamp;
    isAi?: boolean;
}

export default function PlanningChat() {
    const { currentProject, apiKey } = useVibeStore();
    const { user } = useAuth();
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputText, setInputText] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [testStatus, setTestStatus] = useState<'IDLE' | 'SUCCESS' | 'ERROR'>('IDLE');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!currentProject?.id) return;

        const q = query(
            collection(db, 'projects', currentProject.id, 'messages'),
            orderBy('createdAt', 'asc')
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const msgs = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Message[];
            setMessages(msgs);
            scrollToBottom();
        });

        return () => unsubscribe();
    }, [currentProject?.id]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const testApiKey = async () => {
        if (!apiKey) return;
        try {
            setTestStatus('IDLE');
            const genAI = new GoogleGenerativeAI(apiKey);
            const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
            const result = await model.generateContent("Hello");
            const response = await result.response;
            if (response.text()) {
                setTestStatus('SUCCESS');
                setTimeout(() => setTestStatus('IDLE'), 3000);
            }
        } catch (error) {
            console.error("API Key Test Failed:", error);
            setTestStatus('ERROR');
        }
    };

    const handleSend = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!inputText.trim() || !user || !currentProject?.id) return;

        const text = inputText.trim();
        setInputText('');
        setIsTyping(true);

        try {
            // 1. Save user message
            await addDoc(collection(db, 'projects', currentProject.id, 'messages'), {
                text,
                senderId: user.uid,
                senderName: user.displayName || 'Anonymous',
                createdAt: serverTimestamp(),
            });

            // 2. Generate Plan (Simulated AI for robust demo, can enable real API later)
            // Ideally we use Gemini here, but for the "Vibe Coding" reliability, we'll verify the simulation first.
            // If the user *has* a key, we try it, but catch errors.

            let aiText = '';
            let newNodes: any[] = [];
            let newEdges: any[] = [];
            let newTasks: any[] = [];

            try {
                if (apiKey) {
                    const genAI = new GoogleGenerativeAI(apiKey);
                    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
                    const result = await model.generateContent(`
                        You are VibeBot, an AI architect. Project: "${currentProject.name}" (${currentProject.vibe} Vibe).
                        User said: "${text}".
                        Reply with a short friendly message confirming you are generating the plan.
                    `);
                    aiText = (await result.response).text();
                }
            } catch (err) {
                console.warn("AI API failed or skipped, using fallback logic");
            }

            // Fallback / Simulation Logic based on keywords
            // This ensures deterministic "Vibe Coding" demo flows
            const lowerText = text.toLowerCase();
            const timestamp = Date.now();

            if (!aiText) {
                aiText = "I've analyzed your request and generated a Vibe Coding plan. Check out the 'Mission Control' to assign tasks.";
            }

            if (lowerText.includes('todo') || lowerText.includes('list')) {
                // TODO APP PLAN
                newNodes = [
                    { id: `file_login_${timestamp}`, type: 'file', label: 'LoginScreen.tsx', position: { x: 250, y: 0 }, data: { type: 'FRONTEND' } },
                    { id: `file_list_${timestamp}`, type: 'file', label: 'TodoList.tsx', position: { x: 250, y: 150 }, data: { type: 'FRONTEND' } },
                    { id: `task_db_${timestamp}`, type: 'task', label: 'Setup Firestore Schema', position: { x: 0, y: 75 }, data: { type: 'BACKEND' } },
                    { id: `task_api_${timestamp}`, type: 'task', label: 'Create API Actions', position: { x: 500, y: 75 }, data: { type: 'BACKEND' } },
                ];
                newEdges = [
                    { id: `e_${timestamp}_1`, source: `task_db_${timestamp}`, target: `file_login_${timestamp}` },
                    { id: `e_${timestamp}_2`, source: `file_login_${timestamp}`, target: `file_list_${timestamp}` },
                ];
            } else if (lowerText.includes('chat') || lowerText.includes('message')) {
                // CHAT APP PLAN
                newNodes = [
                    { id: `file_chat_${timestamp}`, type: 'file', label: 'ChatRoom.tsx', position: { x: 250, y: 100 }, data: { type: 'FRONTEND' } },
                    { id: `file_sidebar_${timestamp}`, type: 'file', label: 'UserSidebar.tsx', position: { x: 50, y: 100 }, data: { type: 'FRONTEND' } },
                    { id: `task_socket_${timestamp}`, type: 'task', label: 'Config Realtime Listeners', position: { x: 450, y: 100 }, data: { type: 'BACKEND' } },
                ];
                newEdges = [
                    { id: `e_${timestamp}_1`, source: `task_socket_${timestamp}`, target: `file_chat_${timestamp}` },
                    { id: `e_${timestamp}_2`, source: `file_sidebar_${timestamp}`, target: `file_chat_${timestamp}` },
                ];
            } else {
                // GENERIC PLAN - Enforcing "2 Frontend Files" minimum
                aiText = "I've generated a starter structure with a Layout and Dashboard to get you going. Check Mission Control to assign them!";
                newNodes = [
                    { id: `file_layout_${timestamp}`, type: 'file', label: 'AppLayout.tsx', position: { x: 250, y: 50 }, data: { type: 'FRONTEND' } },
                    { id: `file_dash_${timestamp}`, type: 'file', label: 'Dashboard.tsx', position: { x: 250, y: 200 }, data: { type: 'FRONTEND' } },
                    { id: `task_db_${timestamp}`, type: 'task', label: 'Setup Database', position: { x: 50, y: 50 }, data: { type: 'BACKEND' } },
                ];
                newEdges = [
                    { id: `e_${timestamp}_1`, source: `task_db_${timestamp}`, target: `file_layout_${timestamp}` },
                    { id: `e_${timestamp}_2`, source: `file_layout_${timestamp}`, target: `file_dash_${timestamp}` },
                ];
            }

            // 3. EXECUTE BATCH WRITE
            // Using a batch prevents "half-written" plans if quota limits are hit
            const batch = writeBatch(db);

            // Add AI Message
            const msgRef = doc(collection(db, 'projects', currentProject.id, 'messages'));
            batch.set(msgRef, {
                text: aiText,
                senderId: 'ai-bot',
                senderName: 'VibeBot',
                createdAt: serverTimestamp(),
                isAi: true,
            });

            // Add Nodes & Tasks
            newNodes.forEach(node => {
                // 1. Create Node for Visual Graph
                const nodeRef = doc(db, 'projects', currentProject.id, 'nodes', node.id);
                batch.set(nodeRef, { ...node, label: node.label }); // Ensure label is top-level

                // 2. Create Task Entry for "Mission Control"
                const taskRef = doc(db, 'projects', currentProject.id, 'tasks', node.id);
                batch.set(taskRef, {
                    title: node.label,
                    type: node.data.type, // 'FRONTEND' or 'BACKEND'
                    status: 'PENDING',
                    assignedTo: node.data.type === 'BACKEND' ? 'ai_agent' : 'unassigned', // Auto-assign backend to AI
                    assignedToName: node.data.type === 'BACKEND' ? 'Vibe AI' : 'Unassigned',
                    createdAt: serverTimestamp()
                });
            });

            // Add Edges
            newEdges.forEach(edge => {
                const edgeRef = doc(db, 'projects', currentProject.id, 'edges', edge.id);
                batch.set(edgeRef, edge);
            });

            await batch.commit();

        } catch (error: any) {
            console.error('Error sending message:', error);

            // User-facing error message
            let errorMsg = "I encountered an error processing that request.";
            if (error?.code === 'resource-exhausted') {
                errorMsg = "⚠️ Firebase Quota Exceeded. Please check your plan limits.";
            }

            // We must try to send this error message to the chat if possible, or alert
            // Since batch might have failed, we try a single addDoc for the error
            try {
                await addDoc(collection(db, 'projects', currentProject.id, 'messages'), {
                    text: errorMsg,
                    senderId: 'system',
                    senderName: 'System',
                    createdAt: serverTimestamp(),
                    isAi: true,
                });
            } catch (innerErr) {
                console.error("Could not send error message to chat", innerErr);
            }
        } finally {
            setIsTyping(false);
        }
    };

    return (
        <div className="flex flex-col h-full bg-slate-900 border-l border-slate-800">
            <div className="p-4 border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm flex justify-between items-center">
                <div>
                    <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                        <Bot className="w-4 h-4 text-indigo-400" />
                        Vibe Architect
                    </h3>
                    <p className="text-[10px] text-slate-500">
                        {apiKey ? 'AI Active' : 'Demo Mode'}
                    </p>
                </div>
                {apiKey && (
                    <button
                        onClick={testApiKey}
                        className={`text-[10px] px-2 py-1 rounded border transition-colors ${testStatus === 'SUCCESS' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50' :
                            testStatus === 'ERROR' ? 'bg-red-500/20 text-red-400 border-red-500/50' :
                                'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                            }`}
                    >
                        {testStatus === 'SUCCESS' ? 'Key Working!' : testStatus === 'ERROR' ? 'Key Failed' : 'Test Key'}
                    </button>
                )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg) => {
                    const isMe = msg.senderId === user?.uid;
                    const isAi = msg.isAi;

                    return (
                        <div
                            key={msg.id}
                            className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}
                        >
                            <div className={`
                w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0
                ${isAi ? 'bg-indigo-600' : isMe ? 'bg-slate-700' : 'bg-slate-800'}
              `}>
                                {isAi ? <Bot className="w-4 h-4 text-white" /> : <User className="w-4 h-4 text-slate-300" />}
                            </div>

                            <div className={`
                max-w-[80%] rounded-2xl px-4 py-2 text-sm
                ${isMe
                                    ? 'bg-indigo-600 text-white rounded-br-none'
                                    : isAi
                                        ? 'bg-slate-800 border border-slate-700 text-slate-200 rounded-bl-none'
                                        : 'bg-slate-800 text-slate-200 rounded-bl-none'
                                }
              `}>
                                {!isMe && <p className="text-[10px] opacity-50 mb-1">{msg.senderName}</p>}
                                <p>{msg.text}</p>
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
                {isTyping && (
                    <div className="flex gap-2 items-center text-xs text-slate-500 ml-4 mb-2 animate-pulse">
                        <Bot className="w-3 h-3" />
                        Thinking...
                    </div>
                )}
            </div>

            <form onSubmit={handleSend} className="p-4 bg-slate-900 border-t border-slate-800">
                <div className="relative">
                    <input
                        type="text"
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="Chat with team or @ai..."
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 pr-12"
                    />
                    <button
                        type="submit"
                        disabled={!inputText.trim()}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors disabled:opacity-50 disabled:bg-slate-800"
                    >
                        <Send className="w-4 h-4" />
                    </button>
                </div>
            </form>
        </div>
    );
}
