/// <reference types="vite/client" />

interface DesktopAPI {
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
  onCommandPalette: (cb: () => void) => void;
  onQuickMood: (cb: () => void) => void;
  onToggleFocusMode: (cb: () => void) => void;
  removeListeners: (channel: string) => void;
}

declare global {
  interface Window {
    desktopAPI?: DesktopAPI;
  }
}

export {};
