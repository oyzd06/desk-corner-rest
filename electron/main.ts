import { app, BrowserWindow, Tray, Menu, ipcMain, Notification, nativeImage, shell, screen } from 'electron';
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

/* ---------------- 桌宠跟随 ---------------- */
const PET_SIZE = 168;
const PET_OFFSET_X = 28;
const PET_OFFSET_Y = 16;
let petWindow: BrowserWindow | null = null;
let petEnabled = true;
let cursorLoop: ReturnType<typeof setInterval> | null = null;
let lastCursor = { x: -1, y: -1 };
let petPos = { x: 0, y: 0 };
let petTarget = { x: 0, y: 0 };

function petSettingsPath(): string {
  return path.join(app.getPath('userData'), 'pet-settings.json');
}
function loadPetEnabled(): boolean {
  try {
    return JSON.parse(fs.readFileSync(petSettingsPath(), 'utf8')).enabled !== false;
  } catch { return true; }
}
function savePetEnabled(v: boolean) {
  try {
    fs.mkdirSync(path.dirname(petSettingsPath()), { recursive: true });
    fs.writeFileSync(petSettingsPath(), JSON.stringify({ enabled: v }), 'utf8');
  } catch { /* 设置写入失败不影响运行 */ }
}

function createPetWindow() {
  if (petWindow) return;
  petWindow = new BrowserWindow({
    width: PET_SIZE,
    height: PET_SIZE,
    transparent: true,
    frame: false,
    backgroundColor: '#00000000',
    show: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    closable: false,
    hasShadow: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      spellcheck: false,
      devTools: false,
      backgroundThrottling: false,
    },
  });
  // 鼠标穿透：小熊不拦截任何点击，用户照常操作下面的窗口
  petWindow.setIgnoreMouseEvents(true, { forward: true });
  petWindow.setAlwaysOnTop(true, 'floating');
  if (isDev) {
    petWindow.loadURL('http://127.0.0.1:5173/#pet');
  } else {
    petWindow.loadFile(path.join(__dirname, '../dist/index.html'), { hash: 'pet' });
  }
  petWindow.once('ready-to-show', () => petWindow?.show());
  const p = screen.getCursorScreenPoint();
  petPos = { x: p.x + PET_OFFSET_X, y: p.y + PET_OFFSET_Y };
  petTarget = { ...petPos };
  petWindow.setPosition(Math.round(petPos.x), Math.round(petPos.y));
  petWindow.on('closed', () => { petWindow = null; });
}

function destroyPetWindow() {
  if (!petWindow) return;
  const w = petWindow;
  petWindow = null;
  w.destroy();
}

function setPetEnabled(v: boolean) {
  petEnabled = v;
  savePetEnabled(v);
  if (v) createPetWindow();
  else destroyPetWindow();
  mainWindow?.webContents.send('pet:enabled', v);
  updateTrayMenu();
}

/** 轮询全局鼠标位置（Electron 原生 API，无需原生钩子模块），广播给渲染层并平滑驱动桌宠窗口 */
function startCursorLoop() {
  if (cursorLoop) return;
  cursorLoop = setInterval(() => {
    const p = screen.getCursorScreenPoint();
    if (p.x !== lastCursor.x || p.y !== lastCursor.y) {
      const dx = lastCursor.x < 0 ? 0 : p.x - lastCursor.x;
      const dy = lastCursor.y < 0 ? 0 : p.y - lastCursor.y;
      lastCursor = { x: p.x, y: p.y };
      // 主窗口额外带上「窗口内坐标」，渲染层无需自行换算屏幕坐标
      const b = mainWindow?.getBounds();
      mainWindow?.webContents.send('pet:cursor', {
        x: p.x, y: p.y, dx, dy,
        localX: b ? p.x - b.x : p.x,
        localY: b ? p.y - b.y : p.y,
      });
      petWindow?.webContents.send('pet:cursor', { x: p.x, y: p.y, dx, dy });

      if (petEnabled && petWindow && !petWindow.isDestroyed()) {
        const wa = screen.getDisplayNearestPoint(p).workArea;
        let tx = p.x + PET_OFFSET_X;
        let ty = p.y + PET_OFFSET_Y;
        // 贴近右/下边缘时翻到光标的左/上侧，保证小熊始终在屏内
        if (tx + PET_SIZE > wa.x + wa.width) tx = p.x - PET_SIZE - PET_OFFSET_X;
        if (ty + PET_SIZE > wa.y + wa.height) ty = p.y - PET_SIZE - PET_OFFSET_Y;
        petTarget = {
          x: Math.max(wa.x, Math.min(tx, wa.x + wa.width - PET_SIZE)),
          y: Math.max(wa.y, Math.min(ty, wa.y + wa.height - PET_SIZE)),
        };
      }
    }
    // 软跟随：lerp 逼近目标，形成"小跑追赶"而不是硬贴光标
    if (!petEnabled || !petWindow || petWindow.isDestroyed()) return;
    petPos.x += (petTarget.x - petPos.x) * 0.22;
    petPos.y += (petTarget.y - petPos.y) * 0.22;
    if (Math.abs(petTarget.x - petPos.x) > 0.6 || Math.abs(petTarget.y - petPos.y) > 0.6) {
      petWindow.setPosition(Math.round(petPos.x), Math.round(petPos.y));
    }
  }, 40);
}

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
    {
      label: '桌宠跟随鼠标',
      type: 'checkbox',
      checked: petEnabled,
      click: (item) => setPetEnabled(item.checked),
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
  petEnabled = loadPetEnabled();
  createWindow();
  createTray();
  if (petEnabled) createPetWindow();
  startCursorLoop();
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

/* ---------------- IPC: 桌宠 ---------------- */
ipcMain.handle('pet:get-enabled', () => petEnabled);
ipcMain.on('pet:set-enabled', (_e, v: boolean) => setPetEnabled(!!v));
// 主窗口内的键鼠动作转发给桌宠窗口，让小熊同步"敲击"
ipcMain.on('pet:input', (_e, kind: 'key' | 'click') => {
  if (kind === 'key' || kind === 'click') petWindow?.webContents.send('pet:input', kind);
});
