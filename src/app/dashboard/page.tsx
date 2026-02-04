'use client';

import React from 'react';
import { useVibeStore } from '@/store/useVibeStore';
import WarRoom from '@/components/views/WarRoom';
import Builder from '@/components/views/Builder';
import MeetingRoom from '@/components/views/MeetingRoom';

export default function DashboardPage() {
    const { currentMode } = useVibeStore();

    return (
        <div className="w-full h-full">
            {currentMode === 'WAR_ROOM' && <WarRoom />}
            {currentMode === 'BUILDER' && <Builder />}
            {currentMode === 'MEETING' && <MeetingRoom />}
        </div>
    );
}
