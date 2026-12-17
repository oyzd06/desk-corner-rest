import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, Sun, LayoutList, CalendarDays, Timer, Database, Plus, FolderKanban,
  Target, Play, EyeOff, Camera, Download, FileText, FolderOpen, NotebookPen,
  Trash2, Settings2, Sparkles, Wind, Upload,
} from 'lucide-react';
import { useStore } from '@/store/useStore';

interface Cmd {
  id: string; group: string; label: string; hint?: string; icon: any; run: () => void;
}

export default function CommandPalette() {
  const open = useStore((s) => s.commandPaletteOpen);
  const close = useStore((s) => s.closeCommandPalette);
  const s = useStore();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) { setQ(''); setSel(0); setTimeout(() => inputRef.current?.focus(), 30); }
  }, [open]);

  const commands: Cmd[] = useMemo(() => {
    const go = (m: any) => { s.setActiveModule(m); close(); };
    return [
      { id: 'nav-today', group: '导航', label: '前往 今日', hint: '主链路起点', icon: Sun, run: () => go('today') },
      { id: 'nav-task', group: '导航', label: '前往 任务', icon: LayoutList, run: () => go('task') },
      { id: 'nav-schedule', group: '导航', label: '前往 日程', icon: CalendarDays, run: () => go('schedule') },
      { id: 'nav-focus', group: '导航', label: '前往 统计', icon: Timer, run: () => go('focus') },
      { id: 'nav-data', group: '导航', label: '前往 归档', icon: Database, run: () => go('data') },
      { id: 'new-task', group: '任务', label: '新建任务', hint: '收件箱', icon: Plus, run: () => { s.openModal({ type: 'quick-add' }); close(); } },
      { id: 'new-project', group: '任务', label: '新建项目', icon: FolderKanban, run: () => { s.openModal({ type: 'add-project' }); close(); } },
      { id: 'new-goal', group: '任务', label: '新建目标', icon: Target, run: () => { s.openModal({ type: 'add-goal' }); close(); } },
      { id: 'start-focus', group: '专注', label: '开始 25 分钟专注', icon: Play, run: () => { s.startFocus(null, '快速专注', 25); s.setActiveModule('focus'); close(); } },
      { id: 'toggle-focus-mode', group: '专注', label: s.settings.focusMode ? '退出专注模式' : '进入专注模式', icon: Sparkles, run: () => { s.toggleFocusMode(); close(); } },
      { id: 'breathing', group: '情绪', label: s.settings.breathingEnabled ? '关闭呼吸引导' : '开启呼吸引导', icon: Wind, run: () => { s.updateSettings({ breathingEnabled: !s.settings.breathingEnabled }); close(); } },
      { id: 'low', group: '情绪', label: s.settings.lowInterference ? '关闭低干扰模式' : '开启低干扰模式', icon: EyeOff, run: () => { s.updateSettings({ lowInterference: !s.settings.lowInterference }); close(); } },
      { id: 'snapshot', group: '数据', label: '创建快照', icon: Camera, run: () => { s.createSnapshot(); close(); } },
      { id: 'export-json', group: '数据', label: '导出 JSON', icon: Download, run: () => { s.exportJSON(); close(); } },
      { id: 'export-md', group: '数据', label: '导出 Markdown', icon: FileText, run: () => { s.exportMarkdown(); close(); } },
      { id: 'open-folder', group: '数据', label: '打开数据目录', icon: FolderOpen, run: () => { window.desktopAPI?.openDataFolder(); close(); } },
      { id: 'review', group: '数据', label: '周复盘', icon: NotebookPen, run: () => { s.openModal({ type: 'weekly-review' }); close(); } },
      { id: 'recycle', group: '数据', label: '回收站', icon: Trash2, run: () => { s.openModal({ type: 'confirm', payload: { kind: 'recycle' } }); close(); } },
      { id: 'import', group: '数据', label: '导入 JSON 迁移', icon: Upload, run: () => { s.openModal({ type: 'import' }); close(); } },
      { id: 'settings', group: '设置', label: '偏好设置', icon: Settings2, run: () => { s.openModal({ type: 'settings' }); close(); } },
    ];
  }, [s, close]);

  const filtered = useMemo(() => {
    const key = q.trim().toLowerCase();
    if (!key) return commands;
    return commands.filter((c) => (c.label + c.group + (c.hint || '')).toLowerCase().includes(key));
  }, [q, commands]);

  useEffect(() => { setSel(0); }, [q]);

  if (!open) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((v) => Math.min(filtered.length - 1, v + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSel((v) => Math.max(0, v - 1)); }
    if (e.key === 'Enter') { e.preventDefault(); filtered[sel]?.run(); }
  };

  let lastGroup = '';
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="cmd-panel" onKeyDown={onKeyDown}>
        <div className="cmd-input-wrap">
          <Search size={16} color="var(--text-3)" />
          <input
            ref={inputRef} className="cmd-input" placeholder="搜索命令、任务或操作…"
            value={q} onChange={(e) => setQ(e.target.value)}
          />
          <span className="kbd">Esc</span>
        </div>
        <div className="cmd-list">
          {filtered.length === 0 && <div className="empty">没有匹配的命令</div>}
          {filtered.map((c, i) => {
            const showGroup = c.group !== lastGroup;
            lastGroup = c.group;
            const Icon = c.icon;
            return (
              <div key={c.id}>
                {showGroup && <div className="cmd-group">{c.group}</div>}
                <div className={`cmd-item ${sel === i ? 'selected' : ''}`}
                  onMouseEnter={() => setSel(i)} onClick={c.run}>
                  <span className="ico"><Icon size={14} /></span>
                  <span className="label">{c.label}</span>
                  {c.hint && <span className="hint">{c.hint}</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
