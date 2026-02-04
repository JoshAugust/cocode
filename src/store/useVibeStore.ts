import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type AppMode = 'WAR_ROOM' | 'BUILDER' | 'MEETING';

interface ProjectMeta {
  name: string;
  vibe: string;
}

interface VibeState {
  currentMode: AppMode;
  projectMeta: ProjectMeta;
  notifications: string[];
  apiKey: string | null;
  setMode: (mode: AppMode) => void;
  addNotification: (notification: string) => void;
  resolveConflict: () => void; // For demo purpose
  setApiKey: (key: string | null) => void;
}

export const useVibeStore = create<VibeState>()(
  persist(
    (set) => ({
      currentMode: 'WAR_ROOM',
      projectMeta: {
        name: 'NeonFolio',
        vibe: 'Cyberpunk',
      },
      notifications: [
        'Conflict Detected: Header Color Mismatch',
        'User B joined the session',
      ],
      apiKey: null,
      setMode: (mode) => set({ currentMode: mode }),
      addNotification: (notification) =>
        set((state) => ({ notifications: [...state.notifications, notification] })),
      resolveConflict: () => {
        console.log('Resolving conflict...');
      },
      setApiKey: (key) => set({ apiKey: key }),
    }),
    {
      name: 'vibe-storage',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ apiKey: state.apiKey }), // Only persist API key
    }
  )
);
