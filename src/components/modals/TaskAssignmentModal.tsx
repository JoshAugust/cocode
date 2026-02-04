import React, { useState, useEffect } from 'react';
import { useVibeStore } from '@/store/useVibeStore';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, writeBatch, doc, updateDoc, getDoc } from 'firebase/firestore';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { X, User, ArrowRight, Loader2 } from 'lucide-react';

interface Task {
    id: string;
    title: string;
    assignedTo: string;
    assignedToName: string;
    type?: 'FRONTEND' | 'BACKEND';
}

interface TaskAssignmentModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function TaskAssignmentModal({ isOpen, onClose }: TaskAssignmentModalProps) {
    const { currentProject, onlineUsers } = useVibeStore();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [assignments, setAssignments] = useState<Record<string, { uid: string, name: string }>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [members, setMembers] = useState<{ uid: string, displayName: string }[]>([]);

    // Fetch tasks AND members when modal opens
    useEffect(() => {
        if (!isOpen || !currentProject?.id) return;

        const fetchData = async () => {
            setLoading(true);
            try {
                // 1. Fetch Tasks
                const q = query(collection(db, 'projects', currentProject.id!, 'tasks'));
                const snapshot = await getDocs(q);
                const fetchedTasks = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Task[];
                setTasks(fetchedTasks);

                // 2. Fetch Members (Profiles)
                // We need to fetch user profiles for all memberIds
                if (currentProject.memberIds && currentProject.memberIds.length > 0) {
                    // Firestore 'in' query is limited to 10, but for now this is fine for small teams
                    // Alternatively, fetch individual docs
                    const memberPromises = currentProject.memberIds.map(uid => getDoc(doc(db, 'users', uid)));
                    const memberSnapshots = await Promise.all(memberPromises);
                    const fetchedMembers = memberSnapshots.map(snap => {
                        if (snap.exists()) {
                            return { uid: snap.id, displayName: snap.data().displayName || 'Unknown Member' };
                        }
                        return { uid: snap.id, displayName: 'Unknown Member' };
                    });
                    // Also ensure the owner is there if not in memberIds for some reason
                    if (!fetchedMembers.find(m => m.uid === currentProject.ownerId)) {
                        // Ideally owner is in memberIds, but safety check
                        const ownerSnap = await getDoc(doc(db, 'users', currentProject.ownerId));
                        if (ownerSnap.exists()) {
                            fetchedMembers.push({ uid: ownerSnap.id, displayName: ownerSnap.data().displayName || 'Owner' });
                        }
                    }
                    setMembers(fetchedMembers);
                }


                // Initialize assignments
                const initialAssignments: Record<string, { uid: string, name: string }> = {};
                fetchedTasks.forEach(t => {
                    if (t.assignedTo && t.assignedTo !== 'unassigned') {
                        initialAssignments[t.id] = { uid: t.assignedTo, name: t.assignedToName };
                    }
                });
                setAssignments(initialAssignments);
            } catch (err) {
                console.error("Error fetching data:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [isOpen, currentProject?.id, currentProject?.memberIds]);

    const handleAssign = (taskId: string, userId: string, userName: string) => {
        setAssignments(prev => ({
            ...prev,
            [taskId]: { uid: userId, name: userName }
        }));
    };

    const handleStartBuild = async () => {
        if (!currentProject?.id) return;
        setIsSubmitting(true);

        try {
            const batch = writeBatch(db);

            // 1. Process Assignments
            Object.entries(assignments).forEach(([taskId, user]) => {
                const task = tasks.find(t => t.id === taskId);
                if (!task) return;

                // Update the Task document
                const taskRef = doc(db, 'projects', currentProject.id!, 'tasks', taskId);
                batch.update(taskRef, {
                    assignedTo: user.uid,
                    assignedToName: user.name
                });

                // 2. SCAFFOLDING: If it's a Frontend File, create the File document
                if (task.type === 'FRONTEND' || task.id.startsWith('file_')) {
                    // Use the label as filename, or default
                    const filename = task.title.endsWith('.tsx') ? task.title : `${task.title.replace(/\s+/g, '')}.tsx`;
                    const fileRef = doc(db, 'projects', currentProject.id!, 'files', taskId); // Use taskId as fileId for stable mapping

                    const scaffoldContent = `// ${filename}
// Assigned to: ${user.name}
import React from 'react';

export default function ${filename.replace('.tsx', '')}() {
    return (
        <div className="p-4 border border-dashed border-slate-700 rounded-lg">
            <h2 className="text-xl font-bold text-indigo-400">${task.title}</h2>
            <p className="text-slate-500">Start building your component here...</p>
        </div>
    );
}
`;
                    batch.set(fileRef, {
                        name: filename,
                        content: scaffoldContent,
                        language: 'typescript',
                        assignedTo: user.uid,
                        lastModified: Date.now()
                    });
                }
            });

            // 3. Update Project Status
            const projectRef = doc(db, 'projects', currentProject.id);
            batch.update(projectRef, { status: 'BUILDING' });

            await batch.commit();
            onClose();
        } catch (error) {
            console.error("Error starting build:", error);
            alert("Failed to start build. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    // Filter tasks
    const frontendTasks = tasks.filter(t => t.type === 'FRONTEND' || t.id.startsWith('file_'));
    const backendTasks = tasks.filter(t => t.type === 'BACKEND' || t.id.startsWith('task_'));

    return (
        <Transition appear show={isOpen} as={Fragment}>
            <Dialog as="div" className="relative z-50" onClose={onClose}>
                <div className="fixed inset-0 bg-black/80" aria-hidden="true" />
                <div className="fixed inset-0 overflow-y-auto">
                    <div className="flex min-h-full items-center justify-center p-4 text-center">
                        <Transition.Child
                            as={Fragment}
                            enter="ease-out duration-300"
                            enterFrom="opacity-0 scale-95"
                            enterTo="opacity-100 scale-100"
                            leave="ease-in duration-200"
                            leaveFrom="opacity-100 scale-100"
                            leaveTo="opacity-0 scale-95"
                        >
                            <Dialog.Panel className="w-full max-w-3xl transform overflow-hidden rounded-2xl bg-slate-900 p-6 text-left align-middle shadow-xl transition-all border border-slate-800">
                                <Dialog.Title as="h3" className="text-xl font-medium leading-6 text-white flex justify-between items-center mb-6">
                                    <span>Mission Control: Assign Files</span>
                                    <button onClick={onClose} className="text-slate-400 hover:text-white">
                                        <X className="w-5 h-5" />
                                    </button>
                                </Dialog.Title>

                                <div className="mt-2 text-slate-300">
                                    <p className="mb-4 text-sm text-slate-400">
                                        Split the work! Assign <strong>Frontend Components</strong> to your team members.
                                        Backend tasks are auto-assigned to AI but can be overridden.
                                    </p>

                                    {loading ? (
                                        <div className="flex justify-center p-8">
                                            <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                                        </div>
                                    ) : (
                                        <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">

                                            {/* FRONTEND FILES */}
                                            <div>
                                                <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-3">Frontend / Components</h4>
                                                <div className="space-y-2">
                                                    {frontendTasks.map(task => (
                                                        <TaskRow
                                                            key={task.id}
                                                            task={task}
                                                            members={members}
                                                            currentAssignment={assignments[task.id]}
                                                            onAssign={handleAssign}
                                                            currentProjectOwnerId={currentProject?.ownerId}
                                                        />
                                                    ))}
                                                    {frontendTasks.length === 0 && <p className="text-sm text-slate-600 italic">No frontend files generated yet.</p>}
                                                </div>
                                            </div>

                                            {/* BACKEND TASKS */}
                                            <div>
                                                <h4 className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-3">Backend / Logic (AI Agents)</h4>
                                                <div className="space-y-2">
                                                    {backendTasks.map(task => (
                                                        <TaskRow
                                                            key={task.id}
                                                            task={task}
                                                            members={members}
                                                            currentAssignment={assignments[task.id]}
                                                            onAssign={handleAssign}
                                                            currentProjectOwnerId={currentProject?.ownerId}
                                                            isBackend
                                                        />
                                                    ))}
                                                </div>
                                            </div>

                                        </div>
                                    )}
                                </div>

                                <div className="mt-8 flex justify-end gap-3">
                                    <button
                                        type="button"
                                        className="inline-flex justify-center rounded-lg border border-transparent bg-slate-800 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-700 focus:outline-none"
                                        onClick={onClose}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        disabled={isSubmitting || loading}
                                        className="inline-flex items-center gap-2 justify-center rounded-lg border border-transparent bg-indigo-600 px-6 py-2 text-sm font-bold text-white hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-wait"
                                        onClick={handleStartBuild}
                                    >
                                        {isSubmitting ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                Launching...
                                            </>
                                        ) : (
                                            <>
                                                <ArrowRight className="w-4 h-4" />
                                                Launch & Scaffold
                                            </>
                                        )}
                                    </button>
                                </div>
                            </Dialog.Panel>
                        </Transition.Child>
                    </div>
                </div>
            </Dialog>
        </Transition>
    );
}

// Helper Component for Row
function TaskRow({ task, members, currentAssignment, onAssign, currentProjectOwnerId, isBackend = false }: any) {
    return (
        <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-slate-600 transition-colors">
            <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded flex items-center justify-center text-xs font-bold ${isBackend ? 'bg-purple-500/10 text-purple-400' : 'bg-indigo-500/10 text-indigo-400'}`}>
                    {isBackend ? 'BE' : 'FE'}
                </div>
                <div>
                    <h4 className="font-medium text-slate-200">{task.title}</h4>
                </div>
            </div>

            <div className="flex items-center gap-2">
                <select
                    className="bg-slate-900 border border-slate-700 text-white text-sm rounded-md px-3 py-2 w-48 focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={currentAssignment?.uid || (isBackend ? 'ai_agent' : 'unassigned')}
                    onChange={(e) => {
                        const uid = e.target.value;
                        if (uid === 'ai_agent') onAssign(task.id, 'ai_agent', 'Vibe AI');
                        else if (uid === 'unassigned') onAssign(task.id, 'unassigned', 'Unassigned');
                        else {
                            const user = members.find((u: any) => u.uid === uid);
                            if (user) onAssign(task.id, uid, user.displayName);
                        }
                    }}
                >
                    <option value="unassigned">Unassigned</option>
                    <option value="ai_agent">✨ Vibe AI Agent</option>
                    <optgroup label="Team Members">
                        {members.map((user: any) => (
                            <option key={user.uid} value={user.uid}>
                                {user.displayName} {user.uid === currentProjectOwnerId ? '(Owner)' : ''}
                            </option>
                        ))}
                    </optgroup>
                </select>
            </div>
        </div>
    );
}
