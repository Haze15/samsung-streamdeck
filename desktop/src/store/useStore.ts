import { create } from 'zustand';
import type { ButtonConfig, ProfileConfig, PageConfig, FolderConfig } from '@shared/types/protocol';
import { sd } from '../services/ipc';

interface StoreState {
  profiles: ProfileConfig[];
  pages: PageConfig[];
  buttons: ButtonConfig[];
  folders: FolderConfig[];
  activeProfileId: string | null;
  wsClientConnected: boolean;
  adbStatus: string;
  pc: { cpu: number; ram: number };
  refresh: () => Promise<void>;
  init: () => void;
}

export const useStore = create<StoreState>((set, get) => ({
  profiles: [], pages: [], buttons: [], folders: [],
  activeProfileId: null, wsClientConnected: false, adbStatus: 'disconnected',
  pc: { cpu: 0, ram: 0 },

  refresh: async () => {
    const s = await sd.getState();
    set({
      profiles: s.profiles, pages: s.pages, buttons: s.buttons, folders: s.folders,
      activeProfileId: s.activeProfileId, wsClientConnected: s.wsClientConnected, adbStatus: s.adbStatus,
    });
  },

  init: () => {
    get().refresh();
    sd.onAdbStatus((status) => set({ adbStatus: status }));
    sd.onWsClientConnected(() => set({ wsClientConnected: true }));
    sd.onWsClientDisconnected(() => set({ wsClientConnected: false }));
    sd.onPcStatus((pc) => set({ pc }));
    sd.onStateChanged(() => get().refresh());
  },
}));
