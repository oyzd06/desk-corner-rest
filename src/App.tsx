import { useEffect, useRef, useState } from 'react';
import TopNav from '@/components/TopNav';
import Sidebar from '@/components/Sidebar';
import StatusBar from '@/components/StatusBar';
import MoodFloatingCard from '@/components/MoodFloatingCard';
import CommandPalette from '@/components/CommandPalette';
import ModalHost from '@/components/ModalHost';
import Toast from '@/components/Toast';
import TodayView from '@/modules/TodayView';
import TaskView from '@/modules/TaskView';
import ScheduleView from '@/modules/ScheduleView';
import FocusView from '@/modules/FocusView';
import DataView from '@/modules/DataView';
import { useStore } from '@/store/useStore';
import { startWhiteNoise, stopWhiteNoise, setWhiteNoiseVolume, breathingPhase } from '@/lib/audio';

function App() {
  const s = useStore();
  const [breathOpen, setBreathOpen] = useState(false);
  const [breathSec, setBreathSec] = useState(0);
  const mounted = useRef(false);

  /* 计时器：专注计时 + 呼吸相位 */
  useEffect(() => {
    const id = setInterval(() => {
      useStore.getState().tickFocus();
      setBreathSec((v) => v + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  /* 全局快捷键 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const paletteKey = (useStore.getState().settings.commandPaletteKey || 'K').toLowerCase();
      if (mod && e.key.toLowerCase() === paletteKey) {
        e.preventDefault();
        useStore.getState().toggleCommandPalette();
      }
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        useStore.getState().flushSave().then(() => useStore.getState().showToast('已保存', 'success'));
      }
      if (e.key === 'Escape') {
        const st = useStore.getState();
        if (st.commandPaletteOpen) st.closeCommandPalette();
        else if (st.modal) st.closeModal();
        else if (breathOpen) setBreathOpen(false);
        else if (st.settings.focusMode) st.toggleFocusMode();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [breathOpen]);

  /* 主进程事件 */
  useEffect(() => {
    const api = window.desktopAPI;
    if (!api) return;
    api.onCommandPalette(() => useStore.getState().toggleCommandPalette());
    api.onQuickMood(() => {
      useStore.getState().updateSettings({ moodCardCollapsed: false });
    });
    api.onToggleFocusMode(() => useStore.getState().toggleFocusMode());
    return () => {
      api.removeListeners('app:command-palette');
      api.removeListeners('app:quick-mood');
      api.removeListeners('app:toggle-focus-mode');
    };
  }, []);

  /* 把主窗口内的键鼠动作转发给桌宠悬浮窗，让桌面上跟随的小熊同步"敲击" */
  useEffect(() => {
    const api = window.desktopAPI;
    const send = api?.sendPetInput;
    if (!send) return;
    let last = 0;
    const forward = (kind: 'key' | 'click') => {
      const now = Date.now();
      if (now - last < 70) return; // 连续打字时节流
      last = now;
      send(kind);
    };
    const onKey = (e: KeyboardEvent) => {
      if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return;
      forward('key');
    };
    const onDown = () => forward('click');
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onDown);
    };
  }, []);

  /* 自动保存提示：卸载前 flush */
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; useStore.getState().flushSave(); };
  }, []);

  /* 白噪音跟随设置 */
  useEffect(() => {
    const { whiteNoiseEnabled, whiteNoiseType, whiteNoiseVolume } = s.settings;
    if (whiteNoiseEnabled) {
      startWhiteNoise(whiteNoiseType, whiteNoiseVolume);
    } else {
      stopWhiteNoise();
    }
    return () => { /* 交给下一次 effect 处理 */ };
  }, [s.settings.whiteNoiseEnabled, s.settings.whiteNoiseType]);

  useEffect(() => {
    setWhiteNoiseVolume(s.settings.whiteNoiseVolume);
  }, [s.settings.whiteNoiseVolume]);

  /* 关闭呼吸引导时同步设置 */
  useEffect(() => {
    if (s.settings.breathingEnabled) setBreathOpen(true);
    else setBreathOpen(false);
  }, [s.settings.breathingEnabled]);

  const phase = breathingPhase(breathSec);
  const shellCls = [
    'app-shell',
    s.settings.sidebarCollapsed ? 'sidebar-collapsed' : '',
    s.settings.lowInterference ? 'low-interference' : '',
    s.settings.focusMode ? 'focus-mode' : '',
  ].filter(Boolean).join(' ');

  // 主题通过 data-theme 应用到根节点，驱动 CSS 令牌切换
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', s.settings.theme || 'sage');
  }, [s.settings.theme]);

  if (!s.hydrated) {
    return <div className="app-shell"><div className="empty" style={{ height: '100%' }}>正在整理你的桌面空间…</div></div>;
  }

  return (
    <div className={shellCls}>
      <TopNav />
      <div className="body-row">
        <Sidebar />
        <main className="workspace">
          {s.settings.activeModule === 'today' && <TodayView />}
          {s.settings.activeModule === 'task' && <TaskView />}
          {s.settings.activeModule === 'schedule' && <ScheduleView />}
          {s.settings.activeModule === 'focus' && <FocusView />}
          {s.settings.activeModule === 'data' && <DataView />}
        </main>
      </div>
      <StatusBar />
      <MoodFloatingCard />
      <CommandPalette />
      <ModalHost />
      <Toast />
      {breathOpen && (
        <div className="breath-overlay" onClick={() => useStore.getState().updateSettings({ breathingEnabled: false })}>
          <div style={{ display: 'grid', placeItems: 'center', gap: 22 }}>
            <div
              className="breath-big"
              style={{
                transform: `scale(${phase.phase === 'inhale' ? 0.75 + phase.progress * 0.35 : phase.phase === 'exhale' ? 1.1 - phase.progress * 0.35 : 1.1})`,
                transitionDuration: '200ms',
              }}
            >
              {phase.label}
            </div>
            <div className="muted" style={{ fontSize: 11 }}>跟随圆圈呼吸 · 点击任意处退出</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
