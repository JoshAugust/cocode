'use client';

import React, { useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useVibeStore } from '@/store/useVibeStore';
import { db } from '@/lib/firebase';
import {
    doc,
    getDoc,
    collection,
    onSnapshot,
    setDoc,
    deleteDoc,
    serverTimestamp,
    updateDoc,
    arrayUnion
} from 'firebase/firestore';
import WarRoom from '@/components/views/WarRoom';
import Builder from '@/components/views/Builder';
import MeetingRoom from '@/components/views/MeetingRoom';
import { Loader2 } from 'lucide-react';
import TutorialModal from '@/components/onboarding/TutorialModal';



function DashboardContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const { currentMode, currentProject, setCurrentProject, setOnlineUsers, setMode } = useVibeStore();
    const projectId = searchParams.get('project');

    // Redirect if not logged in
    useEffect(() => {
        if (!authLoading && !user) {
            router.push('/');
        }
    }, [user, authLoading, router]);

    // Real-time Project Data & Status Sync
    useEffect(() => {
        if (!projectId || !user) return;

        const unsubProject = onSnapshot(doc(db, 'projects', projectId), async (docSnap) => {
            if (docSnap.exists()) {
                const projectData = { id: docSnap.id, ...docSnap.data() } as any;
                setCurrentProject(projectData);

                // Sync local mode to project status
                if (projectData.status === 'PLANNING' && currentMode !== 'WAR_ROOM') setMode('WAR_ROOM');
                if (projectData.status === 'BUILDING' && currentMode !== 'BUILDER') setMode('BUILDER');
                if (projectData.status === 'MEETING' && currentMode !== 'MEETING') setMode('MEETING');

                // Add user to project if not already a member
                if (!projectData.memberIds?.includes(user.uid)) {
                    await updateDoc(doc(db, 'projects', projectId), {
                        memberIds: arrayUnion(user.uid)
                    });
                }
            } else {
                router.push('/projects');
            }
        });

        return () => unsubProject();
    }, [projectId, user, setCurrentProject, router, setMode]);

    // Real-time presence (Heartbeat only)
    useEffect(() => {
        if (!projectId || !user) return;

        const presenceRef = doc(db, 'projects', projectId, 'presence', user.uid);

        // Set initial active status
        setDoc(presenceRef, {
            userId: user.uid,
            displayName: user.displayName || 'Anonymous',
            photoURL: user.photoURL || '',
            lastSeen: serverTimestamp(),
        }, { merge: true });

        // Update heartbeat every 30 seconds
        const interval = setInterval(() => {
            setDoc(presenceRef, {
                lastSeen: serverTimestamp(),
            }, { merge: true });
        }, 30000);

        // Subscribe to online users
        const unsubscribe = onSnapshot(
            collection(db, 'projects', projectId, 'presence'),
            (snapshot) => {
                const now = Date.now();
                const users = snapshot.docs
                    .map((doc) => {
                        const data = doc.data();
                        // Handle serverTimestamp (which might be null initially for local writes)
                        // or a Timestamp object from Firestore
                        let lastSeenMillis = now;
                        if (data.lastSeen?.toMillis) {
                            lastSeenMillis = data.lastSeen.toMillis();
                        } else if (typeof data.lastSeen === 'number') {
                            lastSeenMillis = data.lastSeen;
                        }

                        return {
                            ...data,
                            userId: data.userId || data.oderId, // Handle legacy/typo
                            lastSeen: lastSeenMillis
                        };
                    })
                    // Widen timeout to 5 minutes (300000ms) to prevent clock skew issues
                    .filter((u: any) => now - u.lastSeen < 300000);

                setOnlineUsers(users as any);
            }
        );

        return () => {
            clearInterval(interval);
            deleteDoc(presenceRef); // Remove from list on exit
            unsubscribe();
        };
    }, [projectId, user, setOnlineUsers]);

    const renderView = () => {
        switch (currentMode) {
            case 'WAR_ROOM':
                return <WarRoom />;
            case 'BUILDER':
                return <Builder />;
            case 'MEETING':
                return <MeetingRoom />;
            default:
                return <WarRoom />;
        }
    };

    if (authLoading || !currentProject) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
        );
    }

    return (
        <>
            <TutorialModal />
            {renderView()}
        </>
    );
}

export default function DashboardPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
        }>
            <DashboardContent />
        </Suspense>
    );
}
