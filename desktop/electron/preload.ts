import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('streamdeck', {
  getState: () => ipcRenderer.invoke('state:get'),
  saveButton: (btn: unknown, action: unknown) => ipcRenderer.invoke('button:save', btn, action),
  createButton: (pageId: string, row: number, col: number) => ipcRenderer.invoke('button:create', pageId, row, col),
  deleteButton: (id: string) => ipcRenderer.invoke('button:delete', id),
  moveButton: (id: string, row: number, col: number) => ipcRenderer.invoke('button:move', id, row, col),
  createProfile: (name: string, matchProcess: string | null) => ipcRenderer.invoke('profile:create', name, matchProcess),
  deleteProfile: (id: string) => ipcRenderer.invoke('profile:delete', id),
  setActiveProfile: (id: string) => ipcRenderer.invoke('profile:setActive', id),

  onAdbStatus: (cb: (s: string) => void) => ipcRenderer.on('adb:status', (_e, s) => cb(s)),
  onDeviceReady: (cb: (dev: unknown) => void) => ipcRenderer.on('adb:deviceReady', (_e, dev) => cb(dev)),
  onWsClientConnected: (cb: () => void) => ipcRenderer.on('ws:clientConnected', () => cb()),
  onWsClientDisconnected: (cb: () => void) => ipcRenderer.on('ws:clientDisconnected', () => cb()),
  onPcStatus: (cb: (s: { cpu: number; ram: number }) => void) => ipcRenderer.on('pc:status', (_e, s) => cb(s)),
  onStateChanged: (cb: () => void) => ipcRenderer.on('state:changed', () => cb()),
});
