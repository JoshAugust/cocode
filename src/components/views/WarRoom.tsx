'use client';

import React, { useEffect, useState } from 'react';
import ReactFlow, {
    Background,
    Controls,
    useNodesState,
    useEdgesState,
    Edge,
    Node,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { MousePointer2 } from 'lucide-react';

const initialNodes: Node[] = [
    { id: '1', position: { x: 250, y: 100 }, data: { label: 'Landing Page' }, type: 'input', style: { border: '1px solid #6366f1', background: '#1e293b', color: '#fff', borderRadius: '8px' } },
    { id: '2', position: { x: 100, y: 300 }, data: { label: 'Database (Postgres)' }, style: { border: '1px solid #10b981', background: '#1e293b', color: '#fff', borderRadius: '8px' } },
    { id: '3', position: { x: 400, y: 300 }, data: { label: 'Auth (NextAuth)' }, style: { border: '1px solid #f43f5e', background: '#1e293b', color: '#fff', borderRadius: '8px' } },
];

const initialEdges: Edge[] = [
    { id: 'e1-2', source: '1', target: '2', animated: true, style: { stroke: '#475569' } },
    { id: 'e1-3', source: '1', target: '3', animated: true, style: { stroke: '#475569' } },
];

export default function WarRoom() {
    const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
    const [cursorPos, setCursorPos] = useState({ x: 500, y: 100 });

    // Simulate remote user cursor movement
    useEffect(() => {
        const interval = setInterval(() => {
            setCursorPos(prev => ({
                x: prev.x + (Math.random() - 0.5) * 40,
                y: prev.y + (Math.random() - 0.5) * 40,
            }));
        }, 100);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="w-full h-full relative bg-slate-900">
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

            {/* Simulated User Cursor */}
            <div
                className="absolute pointer-events-none transition-all duration-100 ease-linear z-50 flex items-start gap-1"
                style={{
                    left: cursorPos.x,
                    top: cursorPos.y,
                }}
            >
                <MousePointer2 className="w-5 h-5 text-emerald-500 fill-emerald-500" />
                <span className="px-2 py-0.5 bg-emerald-500 text-slate-900 text-xs font-bold rounded-full whitespace-nowrap">
                    User B
                </span>
            </div>
        </div>
    );
}
