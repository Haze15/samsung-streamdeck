import type { ButtonConfig, ActionConfig, ProfileConfig } from '@shared/types/protocol';

interface StreamDeckBridge {
  getState: () => Promise<{
    profiles: ProfileConfig[]; pages: any[]; buttons: ButtonConfig[]; folders: any[];
    activeProfileId: string | null; wsClientConnected: boolean; adbStatus: string;
  }>;
  saveButton: (btn: ButtonConfig, action: ActionConfig) => Promise<boolean>;
  createButton: (pageId: string, row: number, col: number) => Promise<ButtonConfig>;
  deleteButton: (id: string) => Promise<boolean>;
  moveButton: (id: string, row: number, col: number) => Promise<boolean>;
  createProfile: (name: string, matchProcess: string | null) => Promise<ProfileConfig>;
  deleteProfile: (id: string) => Promise<boolean>;
  setActiveProfile: (id: string) => Promise<boolean>;
  onAdbStatus: (cb: (s: string) => void) => void;
  onDeviceReady: (cb: (dev: unknown) => void) => void;
  onWsClientConnected: (cb: () => void) => void;
  onWsClientDisconnected: (cb: () => void) => void;
  onPcStatus: (cb: (s: { cpu: number; ram: number }) => void) => void;
  onStateChanged: (cb: () => void) => void;
}

declare global {
  interface Window { streamdeck: StreamDeckBridge; }
}

export const sd = window.streamdeck;
