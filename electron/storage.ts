import { app, dialog, shell } from 'electron';
import * as fs from 'node:fs';
import * as path from 'node:path';

export interface AppData {
  version: string;
  tasks: any[];
  projects: any[];
  goals: any[];
  timeBlocks: any[];
  focusSessions: any[];
  moods: any[];
  settings: any;
  recycleBin: any[];
  snapshots: any[];
  lastSavedAt: string;
  createdAt: string;
}

const VERSION = '1.0.0';

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function defaultData(): AppData {
  const now = new Date().toISOString();
  return {
    version: VERSION,
    tasks: [
      {
        id: uid(),
        title: '示例：整理本周备考计划',
        notes: '双击任务可编辑详情，拖拽可排期。',
        layer: 'inbox',
        projectId: null,
        goalId: null,
        priority: 'P1',
        dueDate: todayStr(),
        cognitiveLoad: 2,
        progress: 0,
        status: 'todo',
        tags: ['示例'],
        createdAt: now,
        updatedAt: now,
        completedAt: null,
        order: 0,
      },
      {
        id: uid(),
        title: '示例：完成专注 25 分钟',
        notes: '',
        layer: 'inbox',
        projectId: null,
        goalId: null,
        priority: 'P2',
        dueDate: null,
        cognitiveLoad: 1,
        progress: 0,
        status: 'todo',
        tags: [],
        createdAt: now,
        updatedAt: now,
        completedAt: null,
        order: 1,
      },
    ],
    projects: [],
    goals: [],
    timeBlocks: [],
    focusSessions: [],
    moods: [],
    settings: {
      lowInterference: false,
      breathingEnabled: false,
      whiteNoiseEnabled: false,
      whiteNoiseVolume: 0.35,
      whiteNoiseType: 'rain',
      sidebarCollapsed: false,
      moodCardCollapsed: true,
      focusMode: false,
      cmdPaletteOpen: false,
      activeModule: 'today',
      theme: 'sage',
      commandPaletteKey: 'K',
      importMigration: false,
    },
    recycleBin: [],
    snapshots: [],
    lastSavedAt: now,
    createdAt: now,
  };
}

let dataDir = '';
let dataFile = '';
let snapshotDir = '';

function ensureDirs() {
  dataDir = app.getPath('userData');
  dataFile = path.join(dataDir, 'data.json');
  snapshotDir = path.join(dataDir, 'snapshots');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(snapshotDir)) fs.mkdirSync(snapshotDir, { recursive: true });
}

export function loadData(): AppData {
  ensureDirs();
  try {
    if (!fs.existsSync(dataFile)) {
      const initial = defaultData();
      fs.writeFileSync(dataFile, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(dataFile, 'utf8');
    const parsed = JSON.parse(raw) as AppData;
    // 轻量迁移：补齐缺失字段
    const base = defaultData();
    return {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      version: VERSION,
    };
  } catch (err) {
    console.error('[storage] load failed, returning defaults', err);
    return defaultData();
  }
}

export function saveData(data: AppData): { ok: boolean; error?: string; savedAt?: string } {
  try {
    ensureDirs();
    const savedAt = new Date().toISOString();
    const payload = { ...data, version: VERSION, lastSavedAt: savedAt };
    // 原子写入：先写临时文件再改名，避免崩溃导致数据损坏
    const tmp = `${dataFile}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf8');
    fs.renameSync(tmp, dataFile);
    return { ok: true, savedAt };
  } catch (err: any) {
    console.error('[storage] save failed', err);
    return { ok: false, error: String(err?.message || err) };
  }
}

export function createSnapshot(data: AppData, label: string): any {
  ensureDirs();
  const id = uid();
  const snap = {
    id,
    label: label || `手动快照 ${new Date().toLocaleString('zh-CN')}`,
    createdAt: new Date().toISOString(),
    data: JSON.parse(JSON.stringify(data)),
  };
  fs.writeFileSync(path.join(snapshotDir, `${id}.json`), JSON.stringify(snap, null, 2), 'utf8');
  const list = listSnapshots();
  // 保留最近 30 个快照
  if (list.length > 30) {
    const toRemove = list.slice(0, list.length - 30);
    for (const s of toRemove) {
      try { fs.unlinkSync(path.join(snapshotDir, `${s.id}.json`)); } catch { /* ignore */ }
    }
  }
  return { id: snap.id, label: snap.label, createdAt: snap.createdAt };
}

export function listSnapshots(): any[] {
  ensureDirs();
  try {
    const files = fs.readdirSync(snapshotDir).filter((f) => f.endsWith('.json'));
    const items = files.map((f) => {
      try {
        const snap = JSON.parse(fs.readFileSync(path.join(snapshotDir, f), 'utf8'));
        return { id: snap.id, label: snap.label, createdAt: snap.createdAt, size: fs.statSync(path.join(snapshotDir, f)).size };
      } catch { return null; }
    }).filter(Boolean) as any[];
    return items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  } catch {
    return [];
  }
}

export function restoreSnapshot(id: string): AppData | null {
  ensureDirs();
  try {
    const file = path.join(snapshotDir, `${id}.json`);
    if (!fs.existsSync(file)) return null;
    const snap = JSON.parse(fs.readFileSync(file, 'utf8'));
    return snap.data as AppData;
  } catch (err) {
    console.error('[storage] restore failed', err);
    return null;
  }
}

export function deleteSnapshot(id: string): boolean {
  ensureDirs();
  try {
    const file = path.join(snapshotDir, `${id}.json`);
    if (fs.existsSync(file)) fs.unlinkSync(file);
    return true;
  } catch { return false; }
}

function toMarkdown(data: AppData): string {
  const lines: string[] = [];
  lines.push('# 桌角小憩 · 数据导出');
  lines.push('');
  lines.push(`> 导出时间：${new Date().toLocaleString('zh-CN')}`);
  lines.push(`> 版本：${data.version}`);
  lines.push('');

  lines.push('## 目标');
  lines.push('');
  if (data.goals?.length) {
    for (const g of data.goals) lines.push(`- ${g.name}${g.targetDate ? ` （目标日 ${g.targetDate}）` : ''}`);
  } else lines.push('_暂无_');
  lines.push('');

  lines.push('## 项目');
  lines.push('');
  if (data.projects?.length) {
    for (const p of data.projects) lines.push(`- ${p.name}`);
  } else lines.push('_暂无_');
  lines.push('');

  lines.push('## 任务');
  lines.push('');
  if (data.tasks?.length) {
    lines.push('| 标题 | 层级 | 优先级 | 截止 | 负荷 | 进度 | 状态 |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- |');
    for (const t of data.tasks) {
      lines.push(`| ${String(t.title || '').replace(/\|/g, '\\|')} | ${t.layer || ''} | ${t.priority || ''} | ${t.dueDate || ''} | ${t.cognitiveLoad ?? ''} | ${t.progress ?? 0}% | ${t.status || ''} |`);
    }
  } else lines.push('_暂无_');
  lines.push('');

  lines.push('## 专注记录');
  lines.push('');
  if (data.focusSessions?.length) {
    lines.push('| 开始 | 时长(分) | 状态 | 中断次数 |');
    lines.push('| --- | --- | --- | --- |');
    for (const s of data.focusSessions.slice(-100)) {
      lines.push(`| ${s.startTime || ''} | ${s.actualDuration ?? 0} | ${s.status || ''} | ${s.interruptions?.length || 0} |`);
    }
  } else lines.push('_暂无_');
  lines.push('');

  lines.push('## 心境记录');
  lines.push('');
  if (data.moods?.length) {
    for (const m of data.moods.slice(-100)) lines.push(`- ${m.at} · ${m.mood}${m.note ? ` · ${m.note}` : ''}`);
  } else lines.push('_暂无_');
  lines.push('');

  return lines.join('\n');
}

export async function exportData(data: AppData, format: 'json' | 'markdown'): Promise<string | null> {
  const isJson = format === 'json';
  const result = await dialog.showSaveDialog({
    title: isJson ? '导出 JSON 数据' : '导出 Markdown 周报',
    defaultPath: path.join(app.getPath('documents'), `桌角小憩-${todayStr()}.${isJson ? 'json' : 'md'}`),
    filters: isJson ? [{ name: 'JSON 文件', extensions: ['json'] }] : [{ name: 'Markdown 文件', extensions: ['md', 'markdown'] }],
  });
  if (result.canceled || !result.filePath) return null;
  try {
    const content = isJson ? JSON.stringify(data, null, 2) : toMarkdown(data);
    fs.writeFileSync(result.filePath, content, 'utf8');
    return result.filePath;
  } catch (err) {
    console.error('[storage] export failed', err);
    return null;
  }
}

export async function importData(): Promise<AppData | null> {
  const result = await dialog.showOpenDialog({
    title: '导入 JSON 数据（迁移）',
    properties: ['openFile'],
    filters: [{ name: 'JSON 文件', extensions: ['json'] }],
  });
  if (result.canceled || !result.filePaths.length) return null;
  try {
    const raw = fs.readFileSync(result.filePaths[0], 'utf8');
    const parsed = JSON.parse(raw);
    // 校验基本结构，避免导入无关 JSON 破坏数据
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.tasks)) {
      throw new Error('不是有效的桌角小憩数据文件');
    }
    const base = defaultData();
    return {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      version: VERSION,
    };
  } catch (err) {
    console.error('[storage] import failed', err);
    return null;
  }
}

export function openDataFolder(): string {
  ensureDirs();
  shell.openPath(dataDir);
  return dataDir;
}

export function getDataPath(): string {
  ensureDirs();
  return dataFile;
}
