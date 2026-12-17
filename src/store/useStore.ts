import { create } from 'zustand';
import type {
  FocusSession, Goal, MoodType, ModuleKey,
  PersistedData, Project, RecycleItem, Settings, Task, TaskFilter,
  TimeBlock, ToastMsg, ModalState,
} from '@/types';
import {
  clamp, detectConflict, todayStr, uid,
} from '@/lib/utils';

const defaultSettings: Settings = {
  lowInterference: false,
  breathingEnabled: false,
  whiteNoiseEnabled: false,
  whiteNoiseVolume: 0.35,
  whiteNoiseType: 'rain',
  sidebarCollapsed: false,
  moodCardCollapsed: true,
  focusMode: false,
  activeModule: 'today',
  theme: 'sage',
  commandPaletteKey: 'K',
  importMigration: false,
};

function createDefaultData(): PersistedData {
  const now = new Date().toISOString();
  return {
    version: '1.0.0',
    tasks: [], projects: [], goals: [], timeBlocks: [], focusSessions: [], moods: [],
    settings: { ...defaultSettings }, recycleBin: [], snapshots: [],
    lastSavedAt: now, createdAt: now,
  };
}

function persistedFrom(s: Store): PersistedData {
  return {
    version: s.version, tasks: s.tasks, projects: s.projects, goals: s.goals,
    timeBlocks: s.timeBlocks, focusSessions: s.focusSessions, moods: s.moods,
    settings: s.settings, recycleBin: s.recycleBin, snapshots: s.snapshots,
    lastSavedAt: s.lastSavedAt, createdAt: s.createdAt,
  };
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let saveInFlight = false;

export interface Store extends PersistedData {
  hydrated: boolean;
  saveStatus: 'saved' | 'saving' | 'error';
  focusNow: number;
  taskFilter: TaskFilter;
  selectedDate: string;
  scheduleView: 'day' | 'week';
  modal: ModalState | null;
  commandPaletteOpen: boolean;
  toast: ToastMsg | null;

  initialize: () => Promise<void>;
  flushSave: () => Promise<void>;

  addTask: (patch?: Partial<Task>) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  reorderTask: (dragId: string, targetId: string) => void;
  toggleTodayFocus: (id: string) => void;

  addProject: (patch?: Partial<Project>) => Project;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  addGoal: (patch?: Partial<Goal>) => Goal;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;

  addTimeBlock: (block: Omit<TimeBlock, 'id' | 'createdAt'>) => TimeBlock;
  updateTimeBlock: (id: string, patch: Partial<TimeBlock>) => void;
  deleteTimeBlock: (id: string) => void;
  scheduleTask: (taskId: string, date: string, start: number, duration: number) => TimeBlock;
  getConflicts: (block: TimeBlock) => TimeBlock[];

  startFocus: (taskId?: string | null, label?: string, plannedMinutes?: number) => void;
  pauseFocus: () => void;
  resumeFocus: () => void;
  interruptFocus: (reason: string) => void;
  completeFocus: () => void;
  cancelFocus: () => void;
  tickFocus: () => void;
  activeSession: () => FocusSession | null;
  focusElapsedMs: () => number;

  addMood: (mood: MoodType, note?: string) => void;

  updateSettings: (patch: Partial<Settings>) => void;
  toggleFocusMode: () => void;
  setActiveModule: (m: ModuleKey) => void;

  createSnapshot: (label?: string) => Promise<void>;
  restoreSnapshot: (id: string) => Promise<void>;
  removeSnapshot: (id: string) => Promise<void>;
  exportJSON: () => Promise<void>;
  exportMarkdown: () => Promise<void>;
  importData: () => Promise<void>;
  restoreRecycleItem: (id: string) => void;
  emptyRecycleBin: () => void;

  setTaskFilter: (patch: Partial<TaskFilter>) => void;
  setSelectedDate: (d: string) => void;
  setScheduleView: (v: 'day' | 'week') => void;
  openModal: (m: ModalState) => void;
  closeModal: () => void;
  toggleCommandPalette: () => void;
  closeCommandPalette: () => void;
  showToast: (message: string, type?: ToastMsg['type']) => void;
  hideToast: () => void;
}

export const useStore = create<Store>((set, get) => {
  const scheduleSave = () => {
    if (saveTimer) clearTimeout(saveTimer);
    set({ saveStatus: 'saving' });
    saveTimer = setTimeout(async () => {
      if (saveInFlight) return;
      saveInFlight = true;
      try {
        const api = window.desktopAPI;
        if (api) {
          const res = await api.saveData(persistedFrom(get()));
          if (res?.ok) set({ lastSavedAt: res.savedAt, saveStatus: 'saved' });
          else set({ saveStatus: 'error' });
        } else {
          try { localStorage.setItem('dcr-fallback', JSON.stringify(persistedFrom(get()))); } catch { /* ignore */ }
          set({ saveStatus: 'saved' });
        }
      } catch {
        set({ saveStatus: 'error' });
      } finally {
        saveInFlight = false;
      }
    }, 500);
  };

  const mutate = (fn: (s: Store) => Partial<Store>) => {
    set((s) => ({ ...fn(s) } as Partial<Store>));
    scheduleSave();
  };

  const toRecycle = (type: RecycleItem['type'], data: any): RecycleItem => ({
    id: uid(), type, data: JSON.parse(JSON.stringify(data)), deletedAt: new Date().toISOString(),
  });

  return {
    ...createDefaultData(),
    hydrated: false,
    saveStatus: 'saved',
    focusNow: Date.now(),
    taskFilter: { status: 'all', priority: 'all', search: '', scope: 'all' },
    selectedDate: todayStr(),
    scheduleView: 'day',
    modal: null,
    commandPaletteOpen: false,
    toast: null,

    initialize: async () => {
      try {
        let data: PersistedData | null = null;
        if (window.desktopAPI) data = await window.desktopAPI.loadData();
        else {
          const raw = localStorage.getItem('dcr-fallback');
          if (raw) data = JSON.parse(raw);
        }
        if (data) {
          const base = createDefaultData();
          set({
            ...base, ...data,
            settings: { ...base.settings, ...(data.settings || {}) },
            hydrated: true,
          });
        } else {
          set({ hydrated: true });
        }
      } catch (err) {
        console.error('[store] initialize failed', err);
        set({ hydrated: true });
      }
    },

    flushSave: async () => {
      if (saveTimer) clearTimeout(saveTimer);
      if (window.desktopAPI) {
        const res = await window.desktopAPI.saveData(persistedFrom(get()));
        if (res?.ok) set({ lastSavedAt: res.savedAt, saveStatus: 'saved' });
      }
    },

    /* ---------------- 任务 ---------------- */
    addTask: (patch = {}) => {
      const now = new Date().toISOString();
      const task: Task = {
        id: uid(), title: '新任务', notes: '', layer: 'inbox', projectId: null, goalId: null,
        priority: 'P1', dueDate: null, cognitiveLoad: 2, progress: 0, status: 'todo',
        tags: [], todayFocus: false, focusOrder: 0, createdAt: now, updatedAt: now,
        completedAt: null,
        order: get().tasks.length,
        ...patch,
      };
      mutate((s) => ({ tasks: [...s.tasks, task] }));
      return task;
    },

    updateTask: (id, patch) => mutate((s) => ({
      tasks: s.tasks.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t, ...patch, updatedAt: new Date().toISOString() };
        if (patch.status === 'done' && t.status !== 'done') next.completedAt = new Date().toISOString();
        if (patch.status && patch.status !== 'done') next.completedAt = null;
        return next;
      }),
    })),

    deleteTask: (id) => mutate((s) => {
      const task = s.tasks.find((t) => t.id === id);
      return {
        tasks: s.tasks.filter((t) => t.id !== id),
        timeBlocks: s.timeBlocks.filter((b) => b.taskId !== id),
        recycleBin: task ? [toRecycle('task', task), ...s.recycleBin].slice(0, 100) : s.recycleBin,
      };
    }),

    reorderTask: (dragId, targetId) => mutate((s) => {
      const list = [...s.tasks].sort((a, b) => a.order - b.order);
      const from = list.findIndex((t) => t.id === dragId);
      const to = list.findIndex((t) => t.id === targetId);
      if (from < 0 || to < 0 || from === to) return { tasks: s.tasks };
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, moved);
      return { tasks: list.map((t, i) => ({ ...t, order: i })) };
    }),

    toggleTodayFocus: (id) => mutate((s) => {
      const task = s.tasks.find((t) => t.id === id);
      if (!task) return { tasks: s.tasks };
      if (!task.todayFocus) {
        const focusing = s.tasks.filter((t) => t.todayFocus);
        if (focusing.length >= 3) {
          get().showToast('今日聚焦最多三件事，请先移除一件', 'warn');
          return { tasks: s.tasks };
        }
        return {
          tasks: s.tasks.map((t) => t.id === id
            ? { ...t, todayFocus: true, focusOrder: focusing.length, updatedAt: new Date().toISOString() }
            : t),
        };
      }
      return { tasks: s.tasks.map((t) => t.id === id ? { ...t, todayFocus: false, focusOrder: 0 } : t) };
    }),

    /* ---------------- 项目 / 目标 ---------------- */
    addProject: (patch = {}) => {
      const p: Project = {
        id: uid(), name: '新项目', goalId: null, color: '#9FB3A8',
        createdAt: new Date().toISOString(), order: get().projects.length, ...patch,
      };
      mutate((s) => ({ projects: [...s.projects, p] }));
      return p;
    },
    updateProject: (id, patch) => mutate((s) => ({
      projects: s.projects.map((p) => p.id === id ? { ...p, ...patch } : p),
    })),
    deleteProject: (id) => mutate((s) => {
      const p = s.projects.find((x) => x.id === id);
      return {
        projects: s.projects.filter((x) => x.id !== id),
        tasks: s.tasks.map((t) => t.projectId === id ? { ...t, projectId: null, layer: t.goalId ? 'goal' : 'inbox' } : t),
        recycleBin: p ? [toRecycle('project', p), ...s.recycleBin].slice(0, 100) : s.recycleBin,
      };
    }),
    addGoal: (patch = {}) => {
      const g: Goal = {
        id: uid(), name: '新目标', description: '', targetDate: null, color: '#C6A9A3',
        createdAt: new Date().toISOString(), order: get().goals.length, ...patch,
      };
      mutate((s) => ({ goals: [...s.goals, g] }));
      return g;
    },
    updateGoal: (id, patch) => mutate((s) => ({
      goals: s.goals.map((g) => g.id === id ? { ...g, ...patch } : g),
    })),
    deleteGoal: (id) => mutate((s) => {
      const g = s.goals.find((x) => x.id === id);
      return {
        goals: s.goals.filter((x) => x.id !== id),
        projects: s.projects.map((p) => p.goalId === id ? { ...p, goalId: null } : p),
        tasks: s.tasks.map((t) => t.goalId === id ? { ...t, goalId: null, layer: t.projectId ? 'project' : 'inbox' } : t),
        recycleBin: g ? [toRecycle('goal', g), ...s.recycleBin].slice(0, 100) : s.recycleBin,
      };
    }),

    /* ---------------- 排期 ---------------- */
    addTimeBlock: (block) => {
      const b: TimeBlock = { ...block, id: uid(), createdAt: new Date().toISOString() };
      mutate((s) => ({ timeBlocks: [...s.timeBlocks, b] }));
      return b;
    },
    updateTimeBlock: (id, patch) => mutate((s) => ({
      timeBlocks: s.timeBlocks.map((b) => b.id === id ? { ...b, ...patch } : b),
    })),
    deleteTimeBlock: (id) => mutate((s) => {
      const b = s.timeBlocks.find((x) => x.id === id);
      return {
        timeBlocks: s.timeBlocks.filter((x) => x.id !== id),
        recycleBin: b ? [toRecycle('timeBlock', b), ...s.recycleBin].slice(0, 100) : s.recycleBin,
      };
    }),
    scheduleTask: (taskId, date, start, duration) => {
      const existing = get().timeBlocks.find((b) => b.taskId === taskId && b.date === date);
      if (existing) {
        get().updateTimeBlock(existing.id, { start, duration });
        return { ...existing, start, duration };
      }
      return get().addTimeBlock({ taskId, date, start, duration });
    },
    getConflicts: (block) => detectConflict(get().timeBlocks, block),

    /* ---------------- 专注 ---------------- */
    startFocus: (taskId = null, label = '自由专注', plannedMinutes = 25) => {
      const now = new Date().toISOString();
      const session: FocusSession = {
        id: uid(), taskId, label, startTime: now, endTime: null,
        plannedDuration: plannedMinutes, actualDuration: 0, status: 'running',
        interruptions: [], pausedMs: 0, lastResumeAt: now,
      };
      mutate((s) => ({ focusSessions: [...s.focusSessions, session], focusNow: Date.now() }));
      get().showToast('专注开始，保持节奏', 'success');
    },
    pauseFocus: () => {
      const s = get();
      const active = s.focusSessions.find((x) => x.status === 'running');
      if (!active) return;
      const now = Date.now();
      const delta = active.lastResumeAt ? now - Date.parse(active.lastResumeAt) : 0;
      mutate((st) => ({
        focusSessions: st.focusSessions.map((x) => x.id === active.id
          ? { ...x, status: 'paused', actualDuration: x.actualDuration + delta / 60000, lastResumeAt: null }
          : x),
      }));
    },
    resumeFocus: () => {
      const s = get();
      const active = s.focusSessions.find((x) => x.status === 'paused');
      if (!active) return;
      mutate((st) => ({
        focusSessions: st.focusSessions.map((x) => x.id === active.id
          ? { ...x, status: 'running', lastResumeAt: new Date().toISOString() }
          : x),
      }));
    },
    interruptFocus: (reason) => {
      const s = get();
      const active = s.focusSessions.find((x) => x.status === 'running' || x.status === 'paused');
      if (!active) return;
      const now = Date.now();
      const extra = active.status === 'running' && active.lastResumeAt ? now - Date.parse(active.lastResumeAt) : 0;
      mutate((st) => ({
        focusSessions: st.focusSessions.map((x) => x.id === active.id ? {
          ...x,
          status: 'interrupted',
          endTime: new Date().toISOString(),
          actualDuration: x.actualDuration + extra / 60000,
          lastResumeAt: null,
          interruptions: [...x.interruptions, { reason, at: new Date().toISOString() }],
        } : x),
      }));
      get().showToast('已记录中断，回到当下就好', 'info');
    },
    completeFocus: () => {
      const s = get();
      const active = s.focusSessions.find((x) => x.status === 'running' || x.status === 'paused');
      if (!active) return;
      const now = Date.now();
      const extra = active.status === 'running' && active.lastResumeAt ? now - Date.parse(active.lastResumeAt) : 0;
      const finalMinutes = active.actualDuration + extra / 60000;
      mutate((st) => ({
        focusSessions: st.focusSessions.map((x) => x.id === active.id ? {
          ...x, status: 'completed', endTime: new Date().toISOString(),
          actualDuration: finalMinutes, lastResumeAt: null,
        } : x),
      }));
      window.desktopAPI?.notify('专注完成 · 桌角小憩', `${active.label} 已累计 ${Math.round(finalMinutes)} 分钟`);
      get().showToast('专注完成，做得很好', 'success');
    },
    cancelFocus: () => {
      const s = get();
      const active = s.focusSessions.find((x) => x.status === 'running' || x.status === 'paused');
      if (!active) return;
      mutate((st) => ({
        focusSessions: st.focusSessions.filter((x) => x.id !== active.id),
      }));
    },
    tickFocus: () => set({ focusNow: Date.now() }),
    activeSession: () => get().focusSessions.find((x) => x.status === 'running' || x.status === 'paused') || null,
    focusElapsedMs: () => {
      const active = get().activeSession();
      if (!active) return 0;
      const extra = active.status === 'running' && active.lastResumeAt
        ? Math.max(0, get().focusNow - Date.parse(active.lastResumeAt)) : 0;
      return active.actualDuration * 60000 + extra;
    },

    /* ---------------- 心境 ---------------- */
    addMood: (mood, note = '') => {
      mutate((s) => ({
        moods: [...s.moods, { id: uid(), mood, note, at: new Date().toISOString() }],
      }));
    },

    /* ---------------- 设置 ---------------- */
    updateSettings: (patch) => mutate((s) => ({ settings: { ...s.settings, ...patch } })),
    toggleFocusMode: () => mutate((s) => ({ settings: { ...s.settings, focusMode: !s.settings.focusMode } })),
    setActiveModule: (m) => mutate((s) => {
      if (s.settings.activeModule === m) return { settings: s.settings };
      return { settings: { ...s.settings, activeModule: m } };
    }),

    /* ---------------- 数据 ---------------- */
    createSnapshot: async (label) => {
      const api = window.desktopAPI;
      if (!api) { get().showToast('当前环境不支持快照', 'warn'); return; }
      const meta = await api.createSnapshot(persistedFrom(get()), label || `手动快照 ${new Date().toLocaleString('zh-CN')}`);
      set((s) => ({ snapshots: [meta, ...s.snapshots].slice(0, 30) }));
      get().showToast('快照已创建', 'success');
    },
    restoreSnapshot: async (id) => {
      const api = window.desktopAPI;
      if (!api) return;
      const data = await api.restoreSnapshot(id);
      if (!data) { get().showToast('快照恢复失败', 'error'); return; }
      set({ ...createDefaultData(), ...data, settings: { ...defaultSettings, ...(data.settings || {}) } });
      scheduleSave();
      get().showToast('已从快照恢复', 'success');
    },
    removeSnapshot: async (id) => {
      await window.desktopAPI?.deleteSnapshot(id);
      set((s) => ({ snapshots: s.snapshots.filter((x) => x.id !== id) }));
    },
    exportJSON: async () => {
      const path = await window.desktopAPI?.exportData(persistedFrom(get()) as any, 'json');
      if (path) get().showToast(`已导出：${path}`, 'success');
    },
    exportMarkdown: async () => {
      const path = await window.desktopAPI?.exportData(persistedFrom(get()) as any, 'markdown');
      if (path) get().showToast(`已导出：${path}`, 'success');
    },
    importData: async () => {
      const api = window.desktopAPI;
      if (!api) { get().showToast('当前环境不支持导入', 'warn'); return; }
      // 导入前先建快照，保障可回滚
      await get().createSnapshot('导入前自动快照');
      const data = await api.importData();
      if (!data) { get().showToast('未导入或文件无效', 'warn'); return; }
      set({ ...createDefaultData(), ...data, settings: { ...defaultSettings, ...(data.settings || {}) } });
      scheduleSave();
      get().showToast('数据已导入并迁移', 'success');
    },
    restoreRecycleItem: (id) => mutate((s) => {
      const item = s.recycleBin.find((x) => x.id === id);
      if (!item) return { recycleBin: s.recycleBin };
      const d = item.data;
      let next: Partial<Store> = { recycleBin: s.recycleBin.filter((x) => x.id !== id) };
      if (item.type === 'task') next.tasks = [...s.tasks, d];
      if (item.type === 'project') next.projects = [...s.projects, d];
      if (item.type === 'goal') next.goals = [...s.goals, d];
      if (item.type === 'timeBlock') next.timeBlocks = [...s.timeBlocks, d];
      return next;
    }),
    emptyRecycleBin: () => mutate(() => ({ recycleBin: [] })),

    /* ---------------- UI ---------------- */
    setTaskFilter: (patch) => set((s) => ({ taskFilter: { ...s.taskFilter, ...patch } })),
    setSelectedDate: (d) => set({ selectedDate: d }),
    setScheduleView: (v) => set({ scheduleView: v }),
    openModal: (m) => set({ modal: m }),
    closeModal: () => set({ modal: null }),
    toggleCommandPalette: () => set((s) => ({ commandPaletteOpen: !s.commandPaletteOpen })),
    closeCommandPalette: () => set({ commandPaletteOpen: false }),
    showToast: (message, type = 'info') => set({ toast: { id: uid(), message, type } }),
    hideToast: () => set({ toast: null }),
  };
});
