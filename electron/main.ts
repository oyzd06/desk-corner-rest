import { app, BrowserWindow, Tray, Menu, ipcMain, Notification, nativeImage, shell } from 'electron';
import * as path from 'node:path';
import * as fs from 'node:fs';
import {
  loadData, saveData, createSnapshot, listSnapshots, restoreSnapshot,
  deleteSnapshot, exportData, importData, openDataFolder, getDataPath, AppData,
} from './storage';

const isDev = !app.isPackaged;
let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function resolveIcon(): any {
  const candidates = [
    path.join(__dirname, '../build/icon.png'),
    path.join(process.resourcesPath || '', 'icon.png'),
  ];
  for (const c of candidates) {
    try {
      if (fs.existsSync(c)) return nativeImage.createFromPath(c).resize({ width: 16, height: 16 });
    } catch { /* ignore */ }
  }
  return nativeImage.createEmpty();
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    backgroundColor: '#F4F1EC',
    show: false,
    resizable: true,
    maximizable: true,
    icon: path.join(__dirname, '../build/icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      spellcheck: false,
      devTools: isDev,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://127.0.0.1:5173/');
    if (process.env.OPEN_DEVTOOLS === '1') mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    mainWindow?.focus();
  });

  mainWindow.on('close', (event) => {
    // 关闭按钮默认隐藏到托盘，静默保存由渲染进程持续处理
    if (!isQuitting) {
      event.preventDefault();
      mainWindow?.hide();
      updateTrayMenu();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function toggleWindow() {
  if (!mainWindow) {
    createWindow();
    return;
  }
  if (mainWindow.isVisible() && !mainWindow.isMinimized()) {
    mainWindow.hide();
  } else {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
  updateTrayMenu();
}

function updateTrayMenu() {
  if (!tray) return;
  const visible = !!(mainWindow && mainWindow.isVisible() && !mainWindow.isMinimized());
  const menu = Menu.buildFromTemplate([
    { label: '桌角小憩', enabled: false },
    { type: 'separator' },
    { label: visible ? '隐藏窗口' : '显示窗口', click: () => toggleWindow() },
    {
      label: '快速记录心境',
      click: () => {
        if (!mainWindow) createWindow();
        else { mainWindow.show(); mainWindow.focus(); }
        mainWindow?.webContents.send('app:quick-mood');
      },
    },
    {
      label: '切换专注模式',
      click: () => mainWindow?.webContents.send('app:toggle-focus-mode'),
    },
    { type: 'separator' },
    { label: '打开数据目录', click: () => { openDataFolder(); } },
    {
      label: '关于',
      click: () => {
        shell.openExternal('https://www.workbuddy.cn/').catch(() => {});
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

function createTray() {
  tray = new Tray(resolveIcon());
  tray.setToolTip('桌角小憩 · 轻境·桌面心境效率空间');
  updateTrayMenu();
  tray.on('click', () => toggleWindow());
  tray.on('double-click', () => toggleWindow());
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else mainWindow?.show();
  });
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  // Windows 下常驻托盘，不退出
});

/* ---------------- IPC: 存储 ---------------- */
ipcMain.handle('storage:load', () => loadData());
ipcMain.handle('storage:save', (_e, data: AppData) => saveData(data));
ipcMain.handle('storage:snapshot', (_e, data: AppData, label: string) => createSnapshot(data, label));
ipcMain.handle('storage:snapshots:list', () => listSnapshots());
ipcMain.handle('storage:snapshots:restore', (_e, id: string) => restoreSnapshot(id));
ipcMain.handle('storage:snapshots:delete', (_e, id: string) => deleteSnapshot(id));
ipcMain.handle('storage:export', async (_e, data: AppData, format: 'json' | 'markdown') => exportData(data, format));
ipcMain.handle('storage:import', () => importData());
ipcMain.handle('storage:open-folder', () => openDataFolder());
ipcMain.handle('storage:path', () => getDataPath());

/* ---------------- IPC: 窗口 ---------------- */
ipcMain.on('window:minimize', () => mainWindow?.minimize());
ipcMain.on('window:maximize', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.on('window:close', () => mainWindow?.hide());

/* ---------------- IPC: 应用 ---------------- */
ipcMain.handle('app:version', () => app.getVersion());
ipcMain.on('app:notify', (_e, title: string, body: string) => {
  if (Notification.isSupported()) {
    new Notification({ title, body, silent: false }).show();
  }
});
