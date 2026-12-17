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
  /** 桌宠：全局光标位置、输入模仿、跟随开关 */
  onPetCursor: (cb: (p: { x: number; y: number; dx: number; dy: number; localX?: number; localY?: number }) => void) => () => void;
  onPetInput: (cb: (kind: 'key' | 'click') => void) => () => void;
  onPetEnabled: (cb: (enabled: boolean) => void) => () => void;
  sendPetInput: (kind: 'key' | 'click') => void;
  setPetEnabled: (enabled: boolean) => void;
  getPetEnabled: () => Promise<boolean>;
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
  onPetCursor: (cb) => {
    const listener = (_e: unknown, p: { x: number; y: number; dx: number; dy: number; localX?: number; localY?: number }) => cb(p);
    ipcRenderer.on('pet:cursor', listener);
    return () => ipcRenderer.removeListener('pet:cursor', listener);
  },
  onPetInput: (cb) => {
    const listener = (_e: unknown, kind: 'key' | 'click') => cb(kind);
    ipcRenderer.on('pet:input', listener);
    return () => ipcRenderer.removeListener('pet:input', listener);
  },
  onPetEnabled: (cb) => {
    const listener = (_e: unknown, enabled: boolean) => cb(enabled);
    ipcRenderer.on('pet:enabled', listener);
    return () => ipcRenderer.removeListener('pet:enabled', listener);
  },
  sendPetInput: (kind) => ipcRenderer.send('pet:input', kind),
  setPetEnabled: (enabled) => ipcRenderer.send('pet:set-enabled', enabled),
  getPetEnabled: () => ipcRenderer.invoke('pet:get-enabled'),
};

contextBridge.exposeInMainWorld('desktopAPI', api);
