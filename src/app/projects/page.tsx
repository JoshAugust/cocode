'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import {
    collection,
    query,
    where,
    onSnapshot,
    addDoc,
    serverTimestamp,
    Timestamp
} from 'firebase/firestore';
import { Zap, Plus, Loader2, LogOut, FolderOpen } from 'lucide-react';

interface Project {
    id: string;
    name: string;
    vibe: string;
    ownerId: string;
    memberIds: string[];
    createdAt: Timestamp;
}

export default function ProjectsPage() {
    const router = useRouter();
    const { user, loading, signOut } = useAuth();
    const [projects, setProjects] = useState<Project[]>([]);
    const [isCreating, setIsCreating] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [newProject, setNewProject] = useState({ name: '', vibe: 'Minimal' });

    // Redirect if not logged in
    useEffect(() => {
        if (!loading && !user) {
            router.push('/');
        }
    }, [user, loading, router]);

    // Fetch user's projects
    useEffect(() => {
        if (!user) return;

        const q = query(
            collection(db, 'projects'),
            where('memberIds', 'array-contains', user.uid)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const projectsData = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data(),
            })) as Project[];
            setProjects(projectsData);
        });

        return () => unsubscribe();
    }, [user]);

    const handleCreateProject = async () => {
        if (!user || !newProject.name.trim()) return;

        setIsCreating(true);
        try {
            await addDoc(collection(db, 'projects'), {
                name: newProject.name.trim(),
                vibe: newProject.vibe,
                ownerId: user.uid,
                memberIds: [user.uid],
                createdAt: serverTimestamp(),
            });
            setShowModal(false);
            setNewProject({ name: '', vibe: 'Minimal' });
        } catch (error) {
            console.error('Error creating project:', error);
        } finally {
            setIsCreating(false);
        }
    };

    const handleOpenProject = (projectId: string) => {
        router.push(`/dashboard?project=${projectId}`);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 text-white">
            {/* Header */}
            <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-xl sticky top-0 z-10">
                <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
                            <Zap className="w-5 h-5 text-white fill-white" />
                        </div>
                        <div>
                            <h1 className="font-bold text-lg">VibeSync</h1>
                            <p className="text-xs text-slate-500">Your Projects</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        {user && (
                            <div className="flex items-center gap-3">
                                <img
                                    src={user.photoURL || ''}
                                    alt={user.displayName || 'User'}
                                    className="w-8 h-8 rounded-full"
                                />
                                <span className="text-sm text-slate-300">{user.displayName}</span>
                            </div>
                        )}
                        <button
                            onClick={signOut}
                            className="p-2 text-slate-400 hover:text-white transition-colors"
                        >
                            <LogOut className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-5xl mx-auto px-6 py-8">
                <div className="flex items-center justify-between mb-8">
                    <h2 className="text-2xl font-bold">Projects</h2>
                    <button
                        onClick={() => setShowModal(true)}
                        className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-lg font-medium transition-colors"
                    >
                        <Plus className="w-5 h-5" />
                        New Project
                    </button>
                </div>

                {/* Projects Grid */}
                {projects.length === 0 ? (
                    <div className="text-center py-20">
                        <FolderOpen className="w-16 h-16 text-slate-700 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-slate-400 mb-2">No projects yet</h3>
                        <p className="text-slate-500 mb-6">Create your first project to start collaborating!</p>
                        <button
                            onClick={() => setShowModal(true)}
                            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                        >
                            <Plus className="w-5 h-5" />
                            Create Project
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {projects.map((project) => (
                            <button
                                key={project.id}
                                onClick={() => handleOpenProject(project.id)}
                                className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-left hover:border-indigo-500/50 hover:bg-slate-800/50 transition-all group"
                            >
                                <h3 className="text-lg font-semibold mb-1 group-hover:text-indigo-400 transition-colors">
                                    {project.name}
                                </h3>
                                <p className="text-sm text-slate-500 mb-4">{project.vibe} Vibe</p>
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                                    <span className="text-xs text-slate-400">
                                        {project.memberIds.length} member{project.memberIds.length > 1 ? 's' : ''}
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </main>

            {/* Create Project Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-6 w-full max-w-md">
                        <h2 className="text-xl font-bold text-white mb-4">Create New Project</h2>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-2">
                                    Project Name
                                </label>
                                <input
                                    type="text"
                                    value={newProject.name}
                                    onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                                    placeholder="My Awesome Project"
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg py-2.5 px-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-2">
                                    Vibe
                                </label>
                                <select
                                    value={newProject.vibe}
                                    onChange={(e) => setNewProject({ ...newProject, vibe: e.target.value })}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-lg py-2.5 px-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value="Minimal">Minimal</option>
                                    <option value="Cyberpunk">Cyberpunk</option>
                                    <option value="Corporate">Corporate</option>
                                    <option value="Playful">Playful</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-6">
                            <button
                                onClick={() => setShowModal(false)}
                                className="px-4 py-2 text-slate-400 hover:text-white transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateProject}
                                disabled={isCreating || !newProject.name.trim()}
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
                            >
                                {isCreating ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
