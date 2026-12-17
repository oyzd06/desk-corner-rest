export type Priority = 'P0' | 'P1' | 'P2';
export type TaskStatus = 'todo' | 'doing' | 'done';
export type CognitiveLoad = 1 | 2 | 3;
export type Layer = 'inbox' | 'project' | 'goal';
export type ModuleKey = 'today' | 'task' | 'schedule' | 'focus' | 'data';
export type MoodType = 'calm' | 'focus' | 'tired' | 'anxious';
export type FocusStatus = 'running' | 'paused' | 'completed' | 'interrupted';
export type WhiteNoiseType = 'rain' | 'ocean' | 'forest' | 'cafe';

export interface Goal {
  id: string;
  name: string;
  description: string;
  targetDate: string | null;
  color: string;
  createdAt: string;
  order: number;
}

export interface Project {
  id: string;
  name: string;
  goalId: string | null;
  color: string;
  createdAt: string;
  order: number;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  layer: Layer;
  projectId: string | null;
  goalId: string | null;
  priority: Priority;
  dueDate: string | null;
  cognitiveLoad: CognitiveLoad;
  progress: number;
  status: TaskStatus;
  tags: string[];
  todayFocus: boolean;
  focusOrder: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  order: number;
}

export interface TimeBlock {
  id: string;
  taskId: string;
  date: string;
  start: number;
  duration: number;
  createdAt: string;
}

export interface Interruption {
  reason: string;
  at: string;
}

export interface FocusSession {
  id: string;
  taskId: string | null;
  label: string;
  startTime: string;
  endTime: string | null;
  plannedDuration: number;
  actualDuration: number;
  status: FocusStatus;
  interruptions: Interruption[];
  pausedMs: number;
  lastResumeAt: string | null;
}

export interface MoodEntry {
  id: string;
  mood: MoodType;
  at: string;
  note: string;
}

export interface Settings {
  lowInterference: boolean;
  breathingEnabled: boolean;
  whiteNoiseEnabled: boolean;
  whiteNoiseVolume: number;
  whiteNoiseType: WhiteNoiseType;
  sidebarCollapsed: boolean;
  moodCardCollapsed: boolean;
  focusMode: boolean;
  activeModule: ModuleKey;
  theme: 'sage' | 'sand' | 'mist';
  /** P2: 命令面板快捷键主键（与 Ctrl/Cmd 组合） */
  commandPaletteKey: string;
  /** P2: 是否允许从 JSON 导入迁移 */
  importMigration: boolean;
}

export interface SnapshotMeta {
  id: string;
  label: string;
  createdAt: string;
  size?: number;
}

export interface RecycleItem {
  id: string;
  type: 'task' | 'project' | 'goal' | 'timeBlock';
  data: any;
  deletedAt: string;
}

export interface PersistedData {
  version: string;
  tasks: Task[];
  projects: Project[];
  goals: Goal[];
  timeBlocks: TimeBlock[];
  focusSessions: FocusSession[];
  moods: MoodEntry[];
  settings: Settings;
  recycleBin: RecycleItem[];
  snapshots: SnapshotMeta[];
  lastSavedAt: string;
  createdAt: string;
}

export interface ToastMsg {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warn' | 'error';
}

export interface ModalState {
  type: 'task-detail' | 'quick-add' | 'add-project' | 'add-goal' | 'interruption' | 'snapshot' | 'confirm' | 'weekly-review' | 'settings' | 'import';
  payload?: any;
}

export interface TaskFilter {
  status: TaskStatus | 'all';
  priority: Priority | 'all';
  search: string;
  scope: string;
}
