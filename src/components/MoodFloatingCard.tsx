import { useEffect, useRef, useState } from 'react';
import { Wind, Volume2, EyeOff, Heart, ChevronDown, X, MousePointer2 } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { moodMeta } from '@/lib/utils';
import type { MoodType, WhiteNoiseType } from '@/types';
import RilakkumaSprite, { type SpriteState } from './RilakkumaSprite';

const moods: MoodType[] = ['calm', 'focus', 'tired', 'anxious'];
const noiseLabels: Record<WhiteNoiseType, string> = {
  rain: '雨声', ocean: '海浪', forest: '林间', cafe: '咖啡馆',
};

export default function MoodFloatingCard() {
  const s = useStore();
  const collapsed = s.settings.moodCardCollapsed;
  const st = s.settings;

  // 精灵状态：由最近心境 + 低干扰/专注模式 + 任务完成庆祝共同决定
  const [celebrate, setCelebrate] = useState(false);
  const celebrateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastMood = s.moods.length ? s.moods[s.moods.length - 1].mood : null;

  // 桌宠跟随开关：状态由主进程持有（托盘菜单也会切换），这里做双向同步
  const [petOn, setPetOn] = useState(true);
  useEffect(() => {
    const api = window.desktopAPI;
    if (!api?.getPetEnabled) return;
    api.getPetEnabled().then(setPetOn).catch(() => {});
    const off = api.onPetEnabled?.(setPetOn);
    return () => off?.();
  }, []);
  const togglePet = () => {
    const next = !petOn;
    setPetOn(next);
    window.desktopAPI?.setPetEnabled?.(next);
  };

  // 监听任务完成数上升 → 触发点头/微光庆祝
  const doneCount = s.tasks.filter((t) => t.status === 'done').length;
  const prevDone = useRef(doneCount);
  useEffect(() => {
    if (doneCount > prevDone.current) {
      setCelebrate(true);
      if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
      celebrateTimer.current = setTimeout(() => setCelebrate(false), 2600);
    }
    prevDone.current = doneCount;
  }, [doneCount]);
  useEffect(() => () => { if (celebrateTimer.current) clearTimeout(celebrateTimer.current); }, []);

  let spriteState: SpriteState = 'idle';
  if (st.lowInterference) spriteState = 'sleep';
  else if (celebrate) spriteState = 'done';
  else if (lastMood === 'calm' || lastMood === 'focus' || lastMood === 'tired' || lastMood === 'anxious') {
    spriteState = lastMood;
  }

  const stateCaption: Record<SpriteState, string> = {
    idle: '轻松熊在桌角陪你',
    calm: '端坐抱零食，陪你慢慢平静',
    focus: '安静旁坐，不打扰你的专注',
    tired: '闭眼小憩，和你一起歇一歇',
    anxious: '递来零食，轻轻安抚你',
    done: '为你高兴，任务又完成一件',
    sleep: '低干扰中，安静陪着你',
  };

  const record = (m: MoodType) => {
    s.addMood(m);
    const meta = moodMeta(m);
    s.showToast(`已记录：${meta.label} ${meta.emoji} · 轻松熊陪着你`, 'success');
  };

  return (
    <div className="mood-fab">
      {!collapsed && (
        <div className="mood-panel">
          <div className="rilla-stage">
            <RilakkumaSprite state={spriteState} size={76} interactive />
            <div className="rilla-caption">{stateCaption[spriteState]}</div>
          </div>

          <div className="row">
            <Heart size={13} color="var(--accent-deep)" />
            <h4 style={{ margin: 0 }}>此刻心境</h4>
            <span className="spacer" style={{ flex: 1 }} />
            <button className="nav-icon-btn" style={{ width: 22, height: 22 }} onClick={() => s.updateSettings({ moodCardCollapsed: true })}>
              <X size={13} />
            </button>
          </div>
          <p>轻轻一点，记录当下，不必解释。</p>

          <div className="mood-btns">
            {moods.map((m) => {
              const meta = moodMeta(m);
              return (
                <button key={m} className="mood-btn" onClick={() => record(m)} style={{ borderLeft: `2px solid ${meta.color}` }}>
                  <span className="em">{meta.emoji}</span>
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mood-extra">
            <div className="mood-toggle">
              <EyeOff size={12} /> <span>低干扰模式</span>
              <span className="spacer" />
              <div className={`switch ${st.lowInterference ? 'on' : ''}`}
                onClick={() => s.updateSettings({ lowInterference: !st.lowInterference })} />
            </div>
            <div className="mood-toggle">
              <Wind size={12} /> <span>呼吸节奏</span>
              <span className="spacer" />
              <div className={`switch ${st.breathingEnabled ? 'on' : ''}`}
                onClick={() => s.updateSettings({ breathingEnabled: !st.breathingEnabled })} />
            </div>
            <div className="mood-toggle">
              <Volume2 size={12} /> <span>白噪音</span>
              <span className="spacer" />
              <div className={`switch ${st.whiteNoiseEnabled ? 'on' : ''}`}
                onClick={() => s.updateSettings({ whiteNoiseEnabled: !st.whiteNoiseEnabled })} />
            </div>
            <div className="mood-toggle">
              <MousePointer2 size={12} /> <span>桌宠跟随鼠标</span>
              <span className="spacer" />
              <div className={`switch ${petOn ? 'on' : ''}`} onClick={togglePet} />
            </div>
            {st.whiteNoiseEnabled && (
              <>
                <select className="select" value={st.whiteNoiseType}
                  onChange={(e) => s.updateSettings({ whiteNoiseType: e.target.value as WhiteNoiseType })}>
                  {Object.entries(noiseLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <input type="range" min="0" max="1" step="0.05" value={st.whiteNoiseVolume}
                  onChange={(e) => s.updateSettings({ whiteNoiseVolume: Number(e.target.value) })} />
              </>
            )}
          </div>
        </div>
      )}

      {/* 收起态：右下角贴边小团 / 半隐坐姿，点击展开 */}
      <button
        className={`mood-fab-trigger rilla-trigger rilla-trigger--${spriteState}`}
        onClick={() => s.updateSettings({ moodCardCollapsed: !collapsed })}
        title={collapsed ? `轻松熊 · ${stateCaption[spriteState]}（点击展开）` : '收起心境浮卡'}
      >
        <RilakkumaSprite state={spriteState} size={54} interactive />
        {collapsed && <ChevronDown size={11} className="rilla-chevron" />}
      </button>
    </div>
  );
}
