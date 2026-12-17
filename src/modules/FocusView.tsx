import { useMemo, useState } from 'react';
import {
  Play, Pause, Square, Coffee, Timer, BarChart3, Flame,
  CheckCircle2, AlertCircle, RotateCcw,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { computeDailyStats, computeWeeklyStats, durationLabel, fmtDate, formatDateTime, todayStr, weekDays } from '@/lib/utils';

export default function FocusView() {
  const s = useStore();
  const [minutes, setMinutes] = useState(25);
  const [taskId, setTaskId] = useState('');
  const active = s.activeSession();
  const elapsed = active ? s.focusElapsedMs() : 0;
  const progress = active ? Math.min(1, elapsed / (active.plannedDuration * 60000)) : 0;

  const today = todayStr();
  const daily = useMemo(() => computeDailyStats(s.focusSessions, today), [s.focusSessions, today]);
  const weekly = useMemo(() => computeWeeklyStats(s.focusSessions, today), [s.focusSessions, today]);
  const days = weekDays(today);
  const maxMin = Math.max(1, ...weekly.perDay.map((d) => d.totalMinutes));
  const recent = [...s.focusSessions].reverse().slice(0, 8);

  const start = () => {
    s.startFocus(taskId || null, taskId ? (s.tasks.find((t) => t.id === taskId)?.title || '任务专注') : '自由专注', minutes);
  };

  const R = 86;
  const C = 2 * Math.PI * R;

  return (
    <>
      <section className="card span-5">
        <div className="card-head">
          <Timer size={15} color="var(--accent)" />
          <span className="card-title">专注计时</span>
          <span className="card-sub">一次只做一件事</span>
        </div>

        <div className="timer-ring" style={{ height: 230 }}>
          <svg className="timer-svg" width="210" height="210" viewBox="0 0 210 210">
            <circle cx="105" cy="105" r={R} fill="none" stroke="var(--surface-3)" strokeWidth="9" />
            <circle cx="105" cy="105" r={R} fill="none" stroke="var(--accent)" strokeWidth="9"
              strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - progress)}
              style={{ transition: 'stroke-dashoffset 900ms linear' }} />
          </svg>
          <div className="timer-time">{durationLabel(elapsed)}</div>
          <div className="timer-label">{active ? `${active.label} · 目标 ${active.plannedDuration} 分钟` : '准备开始'}</div>
        </div>

        {!active ? (
          <>
            <div className="row wrap" style={{ justifyContent: 'center', margin: '10px 0' }}>
              {[15, 25, 45, 60].map((m) => (
                <button key={m} className={`chip ${minutes === m ? 'active' : ''}`} onClick={() => setMinutes(m)}>{m} 分钟</button>
              ))}
            </div>
            <div className="field" style={{ marginBottom: 12 }}>
              <label>关联任务（可选）</label>
              <select className="select" value={taskId} onChange={(e) => setTaskId(e.target.value)}>
                <option value="">自由专注</option>
                {s.tasks.filter((t) => t.status !== 'done').map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </select>
            </div>
            <button className="btn primary" style={{ width: '100%' }} onClick={start}><Play size={14} /> 开始专注</button>
          </>
        ) : (
          <div className="row" style={{ justifyContent: 'center', gap: 8, marginTop: 12 }}>
            {active.status === 'running' ? (
              <button className="btn" onClick={() => s.pauseFocus()}><Pause size={14} /> 暂停</button>
            ) : (
              <button className="btn primary" onClick={() => s.resumeFocus()}><Play size={14} /> 继续</button>
            )}
            <button className="btn" style={{ color: 'var(--good)' }} onClick={() => s.completeFocus()}><CheckCircle2 size={14} /> 完成</button>
            <button className="btn" onClick={() => s.openModal({ type: 'interruption' })}><Coffee size={14} /> 记录中断</button>
            <button className="btn ghost danger" onClick={() => s.openModal({ type: 'confirm', payload: { message: '放弃本轮专注记录？', onConfirm: () => s.cancelFocus() } })}><RotateCcw size={14} /></button>
          </div>
        )}
        {active?.status === 'paused' && <div className="tiny muted" style={{ textAlign: 'center', marginTop: 8 }}>已暂停，计时不累计</div>}
        {active && active.interruptions.length > 0 && (
          <div className="tiny muted" style={{ textAlign: 'center', marginTop: 6 }}>
            本轮中断 {active.interruptions.length} 次：{active.interruptions.map((i) => i.reason).join('、')}
          </div>
        )}
      </section>

      <section className="card span-7">
        <div className="card-head">
          <BarChart3 size={15} color="var(--accent-2)" />
          <span className="card-title">专注统计</span>
          <span className="card-sub">今日与本周</span>
          <span className="spacer" />
          <span className="chip">{fmtDate(days[0])} — {fmtDate(days[6])}</span>
        </div>
        <div className="stat-grid" style={{ marginBottom: 16 }}>
          <div className="stat-box"><div className="v">{daily.rate}%</div><div className="l">今日完成率</div></div>
          <div className="stat-box"><div className="v">{Math.round(daily.totalMinutes)}</div><div className="l">今日分钟</div></div>
          <div className="stat-box"><div className="v">{daily.interruptions}</div><div className="l">今日中断</div></div>
          <div className="stat-box"><div className="v">{weekly.rate}%</div><div className="l">本周完成率</div></div>
        </div>

        <div className="card-title" style={{ marginBottom: 8 }}>本周时长分布</div>
        <div className="row" style={{ alignItems: 'flex-end', height: 110, gap: 8, marginBottom: 16 }}>
          {weekly.perDay.map((d, i) => (
            <div key={i} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{
                height: `${Math.max(4, (d.totalMinutes / maxMin) * 84)}px`,
                background: d.totalMinutes ? 'var(--accent)' : 'var(--surface-3)',
                borderRadius: '6px 6px 2px 2px', transition: 'height 200ms',
              }} title={`${d.totalMinutes} 分钟`} />
              <div className="tiny muted" style={{ marginTop: 4 }}>{['一', '二', '三', '四', '五', '六', '日'][i]}</div>
            </div>
          ))}
        </div>

        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
          <span className="card-title">最近记录</span>
          <span className="tiny muted">累计 {weekly.totalSessions} 次 · {Math.round(weekly.totalMinutes)} 分钟</span>
        </div>
        <div style={{ maxHeight: 190, overflowY: 'auto' }}>
          {recent.length === 0 && <div className="empty">还没有专注记录，开始第一段吧</div>}
          {recent.map((r) => (
            <div key={r.id} className="session-row">
              <span className={`s-status ${r.status}`}>
                {r.status === 'completed' ? <Flame size={11} /> : <AlertCircle size={11} />}
              </span>
              <span style={{ flex: 1 }}>{r.label}</span>
              <span className="tiny muted">{formatDateTime(r.startTime)}</span>
              <span>{Math.round(r.actualDuration)} 分</span>
              <span className="s-status">{r.status === 'completed' ? '完成' : r.status === 'interrupted' ? '中断' : r.status}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
