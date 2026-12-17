import { useEffect, useState } from 'react';
import {
  Sun, LayoutList, CalendarDays, BarChart3, Archive, Search, EyeOff,
  Minus, Square, X, Leaf,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import type { ModuleKey } from '@/types';

const tabs: { key: ModuleKey; label: string; icon: any }[] = [
  { key: 'today', label: '今日', icon: Sun },
  { key: 'task', label: '任务', icon: LayoutList },
  { key: 'schedule', label: '日程', icon: CalendarDays },
  { key: 'focus', label: '统计', icon: BarChart3 },
  { key: 'data', label: '归档', icon: Archive },
];

export default function TopNav() {
  const active = useStore((s) => s.settings.activeModule);
  const setActive = useStore((s) => s.setActiveModule);
  const low = useStore((s) => s.settings.lowInterference);
  const updateSettings = useStore((s) => s.updateSettings);
  const openPalette = useStore((s) => s.toggleCommandPalette);
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    // 通过 IPC 无法直接读取最大化状态，这里用窗口尺寸近似判断
    const onResize = () => setMaximized(window.innerWidth >= screen.availWidth - 2);
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <header className="topnav">
      <div className="brand">
        <div className="brand-mark"><Leaf size={15} strokeWidth={2.2} /></div>
        <div>
          <div className="brand-title">桌角小憩</div>
          <div className="brand-sub">轻境 · 桌面心境效率空间</div>
        </div>
      </div>

      <nav className="nav-tabs">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              className={`nav-tab ${active === t.key ? 'active' : ''}`}
              onClick={() => setActive(t.key)}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </nav>

      <div className="nav-spacer" />

      <button className="cmd-hint" onClick={openPalette} title="打开命令面板">
        <Search size={12} /> 命令 <span className="kbd">Ctrl K</span>
      </button>
      <button
        className="nav-icon-btn"
        onClick={() => updateSettings({ lowInterference: !low })}
        title={low ? '关闭低干扰模式' : '开启低干扰模式'}
        style={low ? { background: 'var(--accent-soft)', color: 'var(--accent-deep)' } : undefined}
      >
        <EyeOff size={15} />
      </button>
      <div className="win-controls">
        <button className="win-btn" onClick={() => window.desktopAPI?.minimize()} title="最小化"><Minus size={14} /></button>
        <button className="win-btn" onClick={() => window.desktopAPI?.maximize()} title={maximized ? '还原' : '最大化'}>
          {maximized ? <Square size={11} /> : <Square size={12} />}
        </button>
        <button className="win-btn close" onClick={() => window.desktopAPI?.close()} title="隐藏到托盘"><X size={14} /></button>
      </div>
    </header>
  );
}
