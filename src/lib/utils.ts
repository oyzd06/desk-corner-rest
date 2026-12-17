import type { FocusSession, MoodEntry, Task, TimeBlock } from '@/types';

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function todayStr(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function shiftDate(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + days);
  return todayStr(d);
}

export function startOfWeek(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00`);
  const wd = (d.getDay() + 6) % 7; // 周一为 0
  d.setDate(d.getDate() - wd);
  return todayStr(d);
}

export function weekDays(dateStr: string): string[] {
  const s = startOfWeek(dateStr);
  return Array.from({ length: 7 }, (_, i) => shiftDate(s, i));
}

export function fmtDate(dateStr: string | null): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[1]}月${parts[2]}日`;
}

export function fmtTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function minutesFromHHMM(s: string): number {
  const [h, m] = s.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function durationLabel(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function priorityColor(p: string): string {
  if (p === 'P0') return 'var(--p0)';
  if (p === 'P1') return 'var(--p1)';
  return 'var(--p2)';
}

export function loadLabel(n: number): string {
  return ['', '轻', '中', '重'][n] || '中';
}

export function moodMeta(mood: string): { label: string; emoji: string; color: string } {
  const map: Record<string, { label: string; emoji: string; color: string }> = {
    calm: { label: '平静', emoji: '🌿', color: 'var(--mood-calm)' },
    focus: { label: '专注', emoji: '🎯', color: 'var(--mood-focus)' },
    tired: { label: '疲惫', emoji: '🍃', color: 'var(--mood-tired)' },
    anxious: { label: '焦虑', emoji: '🌫️', color: 'var(--mood-anxious)' },
  };
  return map[mood] || { label: mood, emoji: '•', color: 'var(--text-2)' };
}

export function detectConflict(blocks: TimeBlock[], candidate: TimeBlock): TimeBlock[] {
  const cs = candidate.start;
  const ce = candidate.start + candidate.duration;
  return blocks.filter((b) => {
    if (b.id === candidate.id) return false;
    if (b.date !== candidate.date) return false;
    const bs = b.start;
    const be = b.start + b.duration;
    return cs < be && bs < ce;
  });
}

export function computeDailyStats(sessions: FocusSession[], date: string) {
  const list = sessions.filter((s) => s.startTime.slice(0, 10) === date);
  const completed = list.filter((s) => s.status === 'completed');
  const totalMinutes = list.reduce((sum, s) => sum + (s.actualDuration || 0), 0);
  const interruptions = list.reduce((sum, s) => sum + (s.interruptions?.length || 0), 0);
  const rate = list.length ? Math.round((completed.length / list.length) * 100) : 0;
  return { sessions: list.length, completed: completed.length, totalMinutes, interruptions, rate };
}

export function computeWeeklyStats(sessions: FocusSession[], anchor: string) {
  const days = weekDays(anchor);
  const perDay = days.map((d) => computeDailyStats(sessions, d));
  const totalMinutes = perDay.reduce((s, d) => s + d.totalMinutes, 0);
  const totalSessions = perDay.reduce((s, d) => s + d.sessions, 0);
  const completed = perDay.reduce((s, d) => s + d.completed, 0);
  const interruptions = perDay.reduce((s, d) => s + d.interruptions, 0);
  const rate = totalSessions ? Math.round((completed / totalSessions) * 100) : 0;
  return { days, perDay, totalMinutes, totalSessions, completed, interruptions, rate };
}

export function moodHeatmap(moods: MoodEntry[], anchor: string) {
  const days = weekDays(anchor);
  return days.map((date) => {
    const entries = moods.filter((m) => m.at.slice(0, 10) === date);
    const counts: Record<string, number> = { calm: 0, focus: 0, tired: 0, anxious: 0 };
    for (const m of entries) counts[m.mood] = (counts[m.mood] || 0) + 1;
    return { date, entries: entries.length, counts };
  });
}

export function taskCompletionRate(tasks: Task[]): number {
  if (!tasks.length) return 0;
  return Math.round((tasks.filter((t) => t.status === 'done').length / tasks.length) * 100);
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function formatDateTime(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
