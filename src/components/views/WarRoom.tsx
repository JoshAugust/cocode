'use client';

import { useState, useCallback, useEffect } from 'react';
import ReactFlow, {
    Background,
    Controls,
    MiniMap,
    Node,
    Edge,
    useNodesState,
    useEdgesState,
    addEdge,
    Connection,
    NodeChange,
    EdgeChange,
    applyNodeChanges,
    applyEdgeChanges
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useVibeStore } from '@/store/useVibeStore';
import PlanningChat from '@/components/planning/PlanningChat';
import TaskBoard from '@/components/planning/TaskBoard';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';

// Simple debounce utility
function debounce<T extends (...args: any[]) => void>(func: T, wait: number) {
    let timeout: NodeJS.Timeout;
    return (...args: Parameters<T>) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    };
}

// Default nodes if completely empty (just to show something)
const DEFAULT_NODES: Node[] = [
    { id: '1', position: { x: 250, y: 100 }, data: { label: 'Start Here' }, type: 'input', style: { border: '1px solid #6366f1', background: '#1e293b', color: '#fff', borderRadius: '8px' } },
];

export default function WarRoom() {
    const { currentProject } = useVibeStore();
    const [activeTab, setActiveTab] = useState<'CHAT' | 'TASKS'>('CHAT');

    // We use local state for immediate feedback, synced with Firestore
    const [nodes, setNodes] = useNodesState([]);
    const [edges, setEdges] = useEdgesState([]);
    const [isLoaded, setIsLoaded] = useState(false);

    // 1. Listen for standard Nodes/Edges from Firestore
    useEffect(() => {
        if (!currentProject?.id) return;

        // Listen to Nodes
        const nodesUnsub = onSnapshot(collection(db, 'projects', currentProject.id, 'nodes'), (snapshot) => {
            const remoteNodes = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Node[];
            if (remoteNodes.length === 0 && !isLoaded) {
                // Initialize if empty
                setNodes(DEFAULT_NODES);
            } else {
                setNodes(remoteNodes);
            }
            setIsLoaded(true);
        });

        // Listen to Edges
        const edgesUnsub = onSnapshot(collection(db, 'projects', currentProject.id, 'edges'), (snapshot) => {
            const remoteEdges = snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Edge[];
            setEdges(remoteEdges);
        });

        return () => {
            nodesUnsub();
            edgesUnsub();
        };
    }, [currentProject?.id, isLoaded, setNodes, setEdges]);

    // 2. Handle Changes (Write to Firestore)
    // 2. Handle Changes (Write to Firestore)
    // Debounce the Firestore update to avoid quota exhaustion
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const debouncedUpdateNode = useCallback(
        debounce(async (id: string, position: any) => {
            if (!currentProject?.id) return;
            await updateDoc(doc(db, 'projects', currentProject.id, 'nodes', id), { position });
        }, 500),
        [currentProject?.id]
    );

    const onNodesChange = useCallback((changes: NodeChange[]) => {
        // Optimistic update
        setNodes((nds) => applyNodeChanges(changes, nds));

        changes.forEach(async (change) => {
            if (change.type === 'position' && change.position) {
                // Use debounced update for position
                debouncedUpdateNode(change.id, change.position);
            } else if (change.type === 'remove') {
                if (!currentProject?.id) return;
                await deleteDoc(doc(db, 'projects', currentProject.id, 'nodes', change.id));
            }
        });
    }, [currentProject?.id, setNodes, debouncedUpdateNode]);

    const onEdgesChange = useCallback((changes: EdgeChange[]) => {
        // Optimistic update
        setEdges((eds) => applyEdgeChanges(changes, eds));

        if (!currentProject?.id) return;

        changes.forEach(async (change) => {
            if (change.type === 'remove') {
                await deleteDoc(doc(db, 'projects', currentProject.id, 'edges', change.id));
            }
            // Add other change types if needed (e.g., edge updates)
        });
    }, [currentProject?.id, setEdges]);

    // 3. Handle Connections
    const onConnect = useCallback(async (params: Connection) => {
        // Optimistic
        setEdges((eds) => addEdge(params, eds));

        if (!currentProject?.id) return;
        // Persist
        await addDoc(collection(db, 'projects', currentProject.id, 'edges'), {
            source: params.source,
            target: params.target,
            sourceHandle: params.sourceHandle || null,
            targetHandle: params.targetHandle || null
        });
    }, [currentProject?.id, setEdges]);

    return (
        <div className="flex w-full h-full bg-slate-900">
            {/* Left: Canvas */}
            <div className="flex-1 h-full relative border-r border-slate-800">
                <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    fitView
                >
                    <Background gap={20} color="#334155" />
                    <Controls className="bg-slate-800 border-slate-700 fill-slate-200" />
                </ReactFlow>
            </div>

            {/* Right: Planning Tools */}
            <div className="w-80 h-full flex flex-col bg-slate-950">
                {/* Tabs */}
                <div className="flex border-b border-slate-800">
                    <button
                        onClick={() => setActiveTab('CHAT')}
                        className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider transition-colors ${activeTab === 'CHAT' ? 'text-indigo-400 border-b-2 border-indigo-500 bg-slate-900' : 'text-slate-500 hover:text-slate-300'
                            }`}
                    >
                        Chat & AI
                    </button>
                    <button
                        onClick={() => setActiveTab('TASKS')}
                        className={`flex-1 py-3 text-xs font-semibold uppercase tracking-wider transition-colors ${activeTab === 'TASKS' ? 'text-indigo-400 border-b-2 border-indigo-500 bg-slate-900' : 'text-slate-500 hover:text-slate-300'
                            }`}
                    >
                        Tasks
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-hidden">
                    {activeTab === 'CHAT' ? <PlanningChat /> : <TaskBoard />}
                </div>
            </div>
        </div>
    );
}
