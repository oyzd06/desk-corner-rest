import { useEffect, useState } from 'react';
import { useStore } from '@/store/useStore';
import { durationLabel } from '@/lib/utils';

export default function StatusBar() {
  const s = useStore();
  const [version, setVersion] = useState('1.0.0');

  useEffect(() => {
    window.desktopAPI?.getVersion().then((v) => v && setVersion(v)).catch(() => {});
  }, []);

  const active = s.activeSession();
  const elapsed = active ? s.focusElapsedMs() : 0;
  const dotCls = s.saveStatus === 'saving' ? 'saving' : s.saveStatus === 'error' ? 'error' : '';
  const today = new Date().toISOString().slice(0, 10);
  const moodCount = s.moods.filter((m) => m.at.slice(0, 10) === today).length;

  return (
    <footer className="statusbar">
      <span>
        <i className={`status-dot ${dotCls}`} />
        {s.saveStatus === 'saving' ? '正在保存…' : s.saveStatus === 'error' ? '保存异常' : '已自动保存'}
      </span>
      <span>任务 {s.tasks.filter((t) => t.status !== 'done').length}</span>
      <span>今日聚焦 {s.tasks.filter((t) => t.todayFocus).length}/3</span>
      <span>心境 {moodCount}</span>
      {active && <span style={{ color: 'var(--accent-deep)' }}>专注 {durationLabel(elapsed)}</span>}
      <span className="spacer" />
      {s.settings.focusMode && <span>专注模式 · Esc 退出</span>}
      {s.settings.lowInterference && <span>低干扰</span>}
      <span>静默本地存储</span>
      <span>v{version}</span>
    </footer>
  );
}
