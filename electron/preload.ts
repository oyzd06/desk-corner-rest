import { contextBridge, ipcRenderer } from 'electron';

export interface DesktopAPI {
  loadData: () => Promise<any>;
  saveData: (data: any) => Promise<{ ok: boolean; error?: string; savedAt?: string }>;
  createSnapshot: (data: any, label: string) => Promise<any>;
  listSnapshots: () => Promise<any[]>;
  restoreSnapshot: (id: string) => Promise<any>;
  deleteSnapshot: (id: string) => Promise<boolean>;
  exportData: (data: any, format: 'json' | 'markdown') => Promise<string | null>;
  importData: () => Promise<any>;
  openDataFolder: () => Promise<string>;
  getDataPath: () => Promise<string>;
  minimize: () => void;
  maximize: () => void;
  close: () => void;
  getVersion: () => Promise<string>;
  notify: (title: string, body: string) => void;
  onFocusComplete: (cb: (payload: any) => void) => void;
  onCommandPalette: (cb: () => void) => void;
  onQuickMood: (cb: (mood: string) => void) => void;
  onToggleFocusMode: (cb: () => void) => void;
  removeListeners: (channel: string) => void;
}

const api: DesktopAPI = {
  loadData: () => ipcRenderer.invoke('storage:load'),
  saveData: (data) => ipcRenderer.invoke('storage:save', data),
  createSnapshot: (data, label) => ipcRenderer.invoke('storage:snapshot', data, label),
  listSnapshots: () => ipcRenderer.invoke('storage:snapshots:list'),
  restoreSnapshot: (id) => ipcRenderer.invoke('storage:snapshots:restore', id),
  deleteSnapshot: (id) => ipcRenderer.invoke('storage:snapshots:delete', id),
  exportData: (data, format) => ipcRenderer.invoke('storage:export', data, format),
  importData: () => ipcRenderer.invoke('storage:import'),
  openDataFolder: () => ipcRenderer.invoke('storage:open-folder'),
  getDataPath: () => ipcRenderer.invoke('storage:path'),
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close'),
  getVersion: () => ipcRenderer.invoke('app:version'),
  notify: (title, body) => ipcRenderer.send('app:notify', title, body),
  onFocusComplete: (cb) => ipcRenderer.on('focus:complete', (_e, payload) => cb(payload)),
  onCommandPalette: (cb) => ipcRenderer.on('app:command-palette', () => cb()),
  onQuickMood: (cb) => ipcRenderer.on('app:quick-mood', (_e, mood) => cb(mood)),
  onToggleFocusMode: (cb) => ipcRenderer.on('app:toggle-focus-mode', () => cb()),
  removeListeners: (channel) => ipcRenderer.removeAllListeners(channel),
};

contextBridge.exposeInMainWorld('desktopAPI', api);
