import { create } from 'zustand';

export type AppMode = 'WAR_ROOM' | 'BUILDER' | 'MEETING';

interface OnlineUser {
  oderId: string;
  displayName: string;
  photoURL: string;
  cursor?: { x: number; y: number };
  lastSeen: number;
}

interface Project {
  id: string;
  name: string;
  vibe: string;
  ownerId: string;
  memberIds: string[];
  status: 'PLANNING' | 'BUILDING' | 'MEETING';
}

interface VibeState {
  currentMode: AppMode;
  currentProject: Project | null;
  onlineUsers: OnlineUser[];
  apiKey: string | null;
  setMode: (mode: AppMode) => void;
  setCurrentProject: (project: Project | null) => void;
  setOnlineUsers: (users: OnlineUser[]) => void;
  setApiKey: (key: string | null) => void;
}

export const useVibeStore = create<VibeState>()((set) => ({
  currentMode: 'WAR_ROOM',
  currentProject: null,
  onlineUsers: [],
  apiKey: 'AIzaSyCuk7_VD8V-6USaE9AkfI8nqBNceKVXuN4', // Hardcoded as requested
  setMode: (mode) => set({ currentMode: mode }),
  setCurrentProject: (project) => set({ currentProject: project }),
  setOnlineUsers: (users) => set({ onlineUsers: users }),
  setApiKey: (key) => set({ apiKey: key }),
}));
