import { useState } from 'react';
import {
  Sun, Star, Sparkles, Plus, CalendarDays, Timer, CloudSun, Wind,
  Play, Check, ChevronRight, Smile, Quote,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import {
  computeDailyStats, fmtDate, fmtTime, moodMeta, priorityColor, todayStr,
  taskCompletionRate, durationLabel,
} from '@/lib/utils';
import Heatmap from '@/components/Heatmap';
import type { MoodType } from '@/types';

const greetings = [
  '慢慢来，比较快。',
  '把注意力留给真正重要的事。',
  '一次只做一件事，就是最好的节奏。',
  '允许波动，也允许自己休息。',
  '今天的三件事，做好了就够了。',
];

export default function TodayView() {
  const s = useStore();
  const [capture, setCapture] = useState('');
  const today = todayStr();
  const now = new Date();
  const hour = now.getHours();
  const greet = hour < 6 ? '夜深了' : hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好';
  const quote = greetings[now.getDate() % greetings.length];

  const focusTasks = s.tasks.filter((t) => t.todayFocus).sort((a, b) => a.focusOrder - b.focusOrder);
  const todayBlocks = s.timeBlocks.filter((b) => b.date === today).sort((a, b) => a.start - b.start);
  const daily = computeDailyStats(s.focusSessions, today);
  const todayMoods = s.moods.filter((m) => m.at.slice(0, 10) === today);
  const active = s.activeSession();

  const quickAdd = () => {
    if (!capture.trim()) return;
    s.addTask({ title: capture.trim(), dueDate: today });
    setCapture('');
    s.showToast('已捕获到收件箱', 'success');
  };

  const recordMood = (m: MoodType) => {
    s.addMood(m);
    s.showToast(`已记录：${moodMeta(m).label}`, 'success');
  };

  return (
    <>
      {/* 欢迎区：主链路起点 */}
      <section className="card span-12" style={{
        background: 'linear-gradient(120deg, var(--accent-soft), var(--surface-glass) 55%)',
        display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap',
      }}>
        <div style={{
          width: 44, height: 44, borderRadius: 14,
          background: 'var(--accent)', color: '#fff', display: 'grid', placeItems: 'center',
          boxShadow: 'var(--shadow-2)',
        }}><Sun size={22} /></div>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{greet}，今天想先做点什么？</div>
          <div className="muted row" style={{ gap: 6, marginTop: 3 }}>
            <Quote size={12} /> {quote}
          </div>
        </div>
        <div className="row" style={{ gap: 8, flex: 1, minWidth: 260 }}>
          <input className="input" style={{ flex: 1 }} placeholder="快速捕获一个想法，回车放入收件箱…"
            value={capture} onChange={(e) => setCapture(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && quickAdd()} />
          <button className="btn primary" onClick={quickAdd}><Plus size={14} /> 捕获</button>
        </div>
      </section>

      {/* 今日聚焦三件事 */}
      <section className="card span-7">
        <div className="card-head">
          <Star size={15} color="var(--warn)" />
          <span className="card-title">今日聚焦 · 三件事</span>
          <span className="spacer" />
          <span className="chip">{focusTasks.length}/3</span>
          <button className="btn sm ghost" onClick={() => s.setActiveModule('task')}>管理 <ChevronRight size={12} /></button>
        </div>
        <div className="focus-strip" style={{ gridTemplateColumns: '1fr', gap: 8 }}>
          {[0, 1, 2].map((i) => {
            const t = focusTasks[i];
            return (
              <div key={i} className={`focus-slot ${t ? 'filled' : ''}`}
                style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 10 }}
                onDoubleClick={() => t && s.openModal({ type: 'task-detail', payload: { task: t } })}>
                <span className="n" style={{
                  width: 24, height: 24, borderRadius: 8, display: 'grid', placeItems: 'center',
                  background: t ? 'var(--accent)' : 'var(--surface-3)', color: t ? '#fff' : 'var(--text-2)', fontWeight: 700,
                }}>{i + 1}</span>
                {t ? (
                  <>
                    <span className="t" style={{ flex: 1, fontSize: 13 }}>
                      {t.status === 'done' && <Check size={12} style={{ verticalAlign: -1, marginRight: 4, color: 'var(--good)' }} />}
                      {t.title}
                    </span>
                    <i className="prio-dot" style={{ background: priorityColor(t.priority) }} />
                    <button className="btn sm" onClick={() => s.updateTask(t.id, {
                      status: t.status === 'done' ? 'todo' : 'done',
                      progress: t.status === 'done' ? 0 : 100,
                    })}>{t.status === 'done' ? '重开' : '完成'}</button>
                  </>
                ) : (
                  <>
                    <button className="btn sm ghost" style={{ flex: 1, justifyContent: 'flex-start' }}
                      onClick={() => s.openModal({ type: 'quick-add' })}>
                      <Plus size={12} /> 选择一件重要的事
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 今日专注 */}
      <section className="card span-5">
        <div className="card-head">
          <Timer size={15} color="var(--accent)" />
          <span className="card-title">今日专注</span>
          <span className="spacer" />
          <button className="btn sm ghost" onClick={() => s.setActiveModule('focus')}>统计 <ChevronRight size={12} /></button>
        </div>
        <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 12 }}>
          <div className="stat-box"><div className="v" style={{ fontSize: 17 }}>{daily.rate}%</div><div className="l">完成率</div></div>
          <div className="stat-box"><div className="v" style={{ fontSize: 17 }}>{Math.round(daily.totalMinutes)}</div><div className="l">分钟</div></div>
          <div className="stat-box"><div className="v" style={{ fontSize: 17 }}>{daily.interruptions}</div><div className="l">中断</div></div>
        </div>
        {active ? (
          <div className="row">
            <div style={{ flex: 1 }}>
              <div className="tiny muted">{active.label}</div>
              <div style={{ fontSize: 20, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{durationLabel(s.focusElapsedMs())}</div>
            </div>
            {active.status === 'running'
              ? <button className="btn" onClick={() => s.pauseFocus()}>暂停</button>
              : <button className="btn primary" onClick={() => s.resumeFocus()}>继续</button>}
            <button className="btn" onClick={() => s.completeFocus()}>完成</button>
          </div>
        ) : (
          <button className="btn primary" style={{ width: '100%' }} onClick={() => {
            s.startFocus(null, '今日专注', 25);
            s.showToast('专注已开始', 'success');
          }}><Play size={14} /> 开始 25 分钟专注</button>
        )}
      </section>

      {/* 今日时间轴摘要 */}
      <section className="card span-6">
        <div className="card-head">
          <CalendarDays size={15} color="var(--accent-2)" />
          <span className="card-title">今日时间轴</span>
          <span className="spacer" />
          <button className="btn sm ghost" onClick={() => s.setActiveModule('schedule')}>排期 <ChevronRight size={12} /></button>
        </div>
        {todayBlocks.length === 0 ? (
          <div className="empty" style={{ padding: 18 }}>
            <CalendarDays size={24} />
            <div>今天还没有安排时间块</div>
            <button className="btn sm" onClick={() => s.setActiveModule('schedule')}>去排期</button>
          </div>
        ) : (
          <div className="task-list">
            {todayBlocks.slice(0, 6).map((b) => {
              const t = s.tasks.find((x) => x.id === b.taskId);
              return (
                <div key={b.id} className="row" style={{ padding: '6px 8px', background: 'var(--surface-2)', borderRadius: 8 }}>
                  <span className="tiny" style={{ fontVariantNumeric: 'tabular-nums', minWidth: 92 }}>{fmtTime(b.start)} – {fmtTime(b.start + b.duration)}</span>
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t?.title || '已删除的任务'}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 今日心境 */}
      <section className="card span-6">
        <div className="card-head">
          <CloudSun size={15} color="var(--accent-2)" />
          <span className="card-title">此刻心境</span>
          <span className="card-sub">情绪副链路 · 温柔记录</span>
          <span className="spacer" />
          <button className="btn sm ghost" onClick={() => s.updateSettings({ moodCardCollapsed: false })}>
            <Smile size={12} /> 打开浮卡
          </button>
        </div>
        <div className="mood-btns" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {(['calm', 'focus', 'tired', 'anxious'] as MoodType[]).map((m) => {
            const meta = moodMeta(m);
            return (
              <button key={m} className="mood-btn" style={{ flexDirection: 'column', gap: 3, borderBottom: `2px solid ${meta.color}` }}
                onClick={() => recordMood(m)}>
                <span className="em" style={{ fontSize: 18 }}>{meta.emoji}</span>
                <span>{meta.label}</span>
              </button>
            );
          })}
        </div>
        <div className="row wrap" style={{ marginTop: 12, gap: 8 }}>
          <span className="chip"><Wind size={11} /> 呼吸</span>
          <button className={`chip ${s.settings.breathingEnabled ? 'active' : ''}`}
            onClick={() => s.updateSettings({ breathingEnabled: !s.settings.breathingEnabled })}>
            {s.settings.breathingEnabled ? '已开启' : '开启'}
          </button>
          <button className={`chip ${s.settings.lowInterference ? 'active' : ''}`}
            onClick={() => s.updateSettings({ lowInterference: !s.settings.lowInterference })}>低干扰</button>
          <span className="spacer" style={{ flex: 1 }} />
          <span className="tiny muted">今日 {todayMoods.length} 条记录</span>
        </div>
      </section>

      {/* 底部概览 */}
      <section className="card span-12">
        <div className="card-head">
          <Sparkles size={15} color="var(--accent)" />
          <span className="card-title">这一周的你</span>
          <span className="card-sub">理性数据与情绪温度，一起回看</span>
          <span className="spacer" />
          <button className="btn sm" onClick={() => s.setActiveModule('data')}>前往归档 <ChevronRight size={12} /></button>
        </div>
        <div className="row" style={{ gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div className="tiny muted" style={{ marginBottom: 6 }}>心境热力</div>
            <Heatmap days={Array.from({ length: 7 }, (_, i) => {
              const d = new Date(); d.setDate(d.getDate() - 6 + i);
              return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            })} moods={s.moods} />
          </div>
          <div className="stat-box" style={{ minWidth: 110 }}><div className="v">{taskCompletionRate(s.tasks)}%</div><div className="l">任务完成率</div></div>
          <div className="stat-box" style={{ minWidth: 110 }}><div className="v">{s.focusSessions.filter((x) => x.status === 'completed').length}</div><div className="l">累计专注</div></div>
        </div>
      </section>
    </>
  );
}
