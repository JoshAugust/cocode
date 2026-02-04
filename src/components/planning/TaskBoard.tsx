'use client';

import React, { useState, useEffect } from 'react';
import { Plus, CheckCircle2, User as UserIcon } from 'lucide-react';
import { useVibeStore } from '@/store/useVibeStore';
import { useAuth } from '@/contexts/AuthContext';
import {
    collection,
    addDoc,
    query,
    orderBy,
    onSnapshot,
    serverTimestamp,
    updateDoc,
    doc,
    deleteDoc
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface Task {
    id: string;
    title: string;
    assignedTo: string; // User UID
    assignedToName: string;
    status: 'TODO' | 'DONE';
}

export default function TaskBoard() {
    const { currentProject, onlineUsers } = useVibeStore();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [newTask, setNewTask] = useState('');
    const [isAdding, setIsAdding] = useState(false);

    useEffect(() => {
        if (!currentProject?.id) return;

        const q = query(
            collection(db, 'projects', currentProject.id, 'tasks'),
            orderBy('createdAt', 'desc')
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const taskData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Task[];
            setTasks(taskData);
        });

        return () => unsubscribe();
    }, [currentProject?.id]);

    const handleAddTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTask.trim() || !currentProject?.id) return;

        try {
            // Auto-assign to self for now, or random online user
            const assignee = onlineUsers[0];

            await addDoc(collection(db, 'projects', currentProject.id, 'tasks'), {
                title: newTask.trim(),
                assignedTo: assignee?.oderId || 'unassigned',
                assignedToName: assignee?.displayName || 'Unassigned',
                status: 'TODO',
                createdAt: serverTimestamp(),
            });
            setNewTask('');
            setIsAdding(false);
        } catch (error) {
            console.error('Error adding task:', error);
        }
    };

    const toggleTask = async (task: Task) => {
        if (!currentProject?.id) return;
        const newStatus = task.status === 'TODO' ? 'DONE' : 'TODO';
        await updateDoc(doc(db, 'projects', currentProject.id, 'tasks', task.id), {
            status: newStatus
        });
    };

    return (
        <div className="flex flex-col h-full bg-slate-900 border-l border-slate-800">
            <div className="p-4 border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm flex justify-between items-center">
                <h3 className="text-sm font-semibold text-white">Project Tasks</h3>
                <button
                    onClick={() => setIsAdding(!isAdding)}
                    className="p-1 hover:bg-slate-800 rounded transition-colors"
                >
                    <Plus className="w-4 h-4 text-slate-400 hover:text-white" />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {isAdding && (
                    <form onSubmit={handleAddTask} className="mb-4">
                        <input
                            autoFocus
                            type="text"
                            value={newTask}
                            onChange={(e) => setNewTask(e.target.value)}
                            placeholder="New task..."
                            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </form>
                )}

                {tasks.map((task) => (
                    <div
                        key={task.id}
                        className="group flex items-start gap-3 p-3 rounded-lg bg-slate-800/50 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-all"
                    >
                        <button
                            onClick={() => toggleTask(task)}
                            className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${task.status === 'DONE'
                                    ? 'bg-emerald-500 border-emerald-500'
                                    : 'border-slate-500 hover:border-emerald-400'
                                }`}
                        >
                            {task.status === 'DONE' && <CheckCircle2 className="w-3 h-3 text-white" />}
                        </button>

                        <div className="flex-1 min-w-0">
                            <p className={`text-sm truncate ${task.status === 'DONE' ? 'text-slate-500 line-through' : 'text-slate-200'}`}>
                                {task.title}
                            </p>
                            <div className="flex items-center gap-1.5 mt-1.5">
                                <UserIcon className="w-3 h-3 text-slate-500" />
                                <span className="text-[10px] text-slate-500">{task.assignedToName}</span>
                            </div>
                        </div>
                    </div>
                ))}

                {tasks.length === 0 && !isAdding && (
                    <div className="text-center py-8 text-slate-600">
                        <p className="text-xs">No tasks yet.</p>
                        <p className="text-[10px]">Click + to add one.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
