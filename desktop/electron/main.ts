import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  listProfiles, listPages, listButtons, listFolders, getSetting, setSetting,
  upsertButton, deleteButton, upsertAction, createProfile, deleteProfile,
} from './db';
import { AdbBridge } from './adbBridge';
import { StreamDeckServer } from './wsServer';
import { ProfileWatcher } from './profileWatcher';
import { cpuRamUsage } from './actions/powershell';
import type { ButtonConfig, ActionConfig } from './protocolTypes';

const WS_PORT = 5595;
const wsServer = new StreamDeckServer(WS_PORT);
const adb = new AdbBridge('adb', WS_PORT);
const profileWatcher = new ProfileWatcher();

let mainWindow: BrowserWindow | null = null;

function send(channel: string, ...args: unknown[]) {
  mainWindow?.webContents.send(channel, ...args);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    backgroundColor: '#15171c',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();
  wsServer.start();
  adb.start();
  profileWatcher.start();

  adb.on('status', (s) => send('adb:status', s));
  adb.on('deviceReady', (dev) => send('adb:deviceReady', dev));
  wsServer.on('clientConnected', () => send('ws:clientConnected'));
  wsServer.on('clientDisconnected', () => send('ws:clientDisconnected'));
  wsServer.on('deviceHello', (msg) => send('ws:deviceHello', msg));
  profileWatcher.on('profileSwitched', () => { wsServer.broadcastState(); send('state:changed'); });

  setInterval(async () => {
    try {
      const { cpu, ram } = await cpuRamUsage();
      wsServer.broadcastPcStatus(cpu, ram);
      send('pc:status', { cpu, ram });
    } catch { /* non-Windows dev machine: ignore */ }
  }, 4000);

  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => {
  adb.stop();
  wsServer.stop();
  profileWatcher.stop();
  if (process.platform !== 'darwin') app.quit();
});

// ---------------------------------------------------------------- IPC API

ipcMain.handle('state:get', () => ({
  profiles: listProfiles(),
  pages: listPages(),
  buttons: listButtons(),
  folders: listFolders(),
  activeProfileId: getSetting('activeProfileId'),
  wsClientConnected: wsServer.isClientConnected(),
  adbStatus: adb.getStatus(),
}));

ipcMain.handle('button:save', (_e, btn: ButtonConfig, action: ActionConfig) => {
  upsertAction(action);
  upsertButton({ ...btn, actionId: action.id });
  wsServer.broadcastState();
  return true;
});

ipcMain.handle('button:create', (_e, pageId: string, row: number, col: number) => {
  const btn: ButtonConfig = {
    id: randomUUID(), pageId, row, col, label: 'New', icon: 'square', color: '#2a2e38', actionId: null,
  };
  upsertButton(btn);
  wsServer.broadcastState();
  return btn;
});

ipcMain.handle('button:delete', (_e, id: string) => {
  deleteButton(id);
  wsServer.broadcastState();
  return true;
});

ipcMain.handle('button:move', (_e, id: string, row: number, col: number) => {
  const buttons = listButtons();
  const b = buttons.find((x) => x.id === id);
  if (!b) return false;
  upsertButton({ ...b, row, col });
  wsServer.broadcastState();
  return true;
});

ipcMain.handle('profile:create', (_e, name: string, matchProcess: string | null) => {
  const p = createProfile(name, matchProcess);
  wsServer.broadcastState();
  return p;
});

ipcMain.handle('profile:delete', (_e, id: string) => {
  deleteProfile(id);
  wsServer.broadcastState();
  return true;
});

ipcMain.handle('profile:setActive', (_e, id: string) => {
  setSetting('activeProfileId', id);
  wsServer.broadcastState();
  return true;
});
