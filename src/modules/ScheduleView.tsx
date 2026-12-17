import { useEffect, useMemo, useRef } from 'react';
import {
  CalendarDays, ChevronLeft, ChevronRight, List, Columns3, Plus,
  AlertTriangle, Clock3, GripVertical, X,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import {
  clamp, detectConflict, fmtDate, fmtTime, shiftDate, todayStr, weekDays,
} from '@/lib/utils';
import type { TimeBlock } from '@/types';

export default function ScheduleView() {
  const s = useStore();
  const timelineRef = useRef<HTMLDivElement>(null);
  const date = s.selectedDate;
  const view = s.scheduleView;
  const dayBlocks = useMemo(
    () => s.timeBlocks.filter((b) => b.date === date).sort((a, b) => a.start - b.start),
    [s.timeBlocks, date],
  );
  const scheduledTaskIds = new Set(dayBlocks.map((b) => b.taskId));
  const pool = s.tasks.filter((t) => t.status !== 'done' && !scheduledTaskIds.has(t.id));

  useEffect(() => {
    if (view === 'day' && timelineRef.current) timelineRef.current.scrollTop = 6 * 60;
  }, [view, date]);

  const conflictIds = useMemo(() => {
    const ids = new Set<string>();
    dayBlocks.forEach((b) => {
      if (detectConflict(dayBlocks, b).length) { ids.add(b.id); detectConflict(dayBlocks, b).forEach((c) => ids.add(c.id)); }
    });
    return ids;
  }, [dayBlocks]);

  const dropToTimeline = (e: React.DragEvent) => {
    e.preventDefault();
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const y = e.clientY - rect.top + timelineRef.current.scrollTop;
    const start = clamp(Math.round(y / 15) * 15, 0, 1380);

    const blockId = e.dataTransfer.getData('text/block-id');
    if (blockId) {
      const b = s.timeBlocks.find((x) => x.id === blockId);
      if (b) s.updateTimeBlock(blockId, { start: Math.min(start, 1440 - b.duration) });
      return;
    }
    const taskId = e.dataTransfer.getData('text/pool-task-id');
    if (taskId) {
      s.scheduleTask(taskId, date, start, 50);
      s.showToast('已排期，可拖动块调整时间', 'success');
    }
  };

  const taskTitle = (id: string) => s.tasks.find((t) => t.id === id)?.title || '已删除的任务';

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const showNow = date === todayStr() && view === 'day';

  return (
    <>
      <section className="card span-12">
        <div className="card-head">
          <CalendarDays size={15} color="var(--accent)" />
          <span className="card-title">日程排期</span>
          <span className="card-sub">任务与时间块双向绑定 · 拖拽排期 · 冲突提示</span>
          <span className="spacer" />
          <div className="schedule-toolbar">
            <button className="btn sm ghost" onClick={() => s.setSelectedDate(shiftDate(date, -1))}><ChevronLeft size={13} /></button>
            <button className="btn sm" onClick={() => s.setSelectedDate(todayStr())}>今天</button>
            <button className="btn sm ghost" onClick={() => s.setSelectedDate(shiftDate(date, 1))}><ChevronRight size={13} /></button>
            <span style={{ margin: '0 6px', fontWeight: 600 }}>{fmtDate(date)}</span>
            <button className={`chip ${view === 'day' ? 'active' : ''}`} onClick={() => s.setScheduleView('day')}><List size={12} /> 今日</button>
            <button className={`chip ${view === 'week' ? 'active' : ''}`} onClick={() => s.setScheduleView('week')}><Columns3 size={12} /> 周</button>
          </div>
        </div>

        {view === 'day' ? (
          <div className="timeline" ref={timelineRef} onDragOver={(e) => e.preventDefault()} onDrop={dropToTimeline}>
            <div className="timeline-inner" style={{ position: 'relative' }}>
              {Array.from({ length: 25 }, (_, h) => (
                <div key={h} className="time-line" style={{ top: h * 60 }}>
                  <span className="time-label">{String(h).padStart(2, '0')}:00</span>
                </div>
              ))}
              <div className="time-col" style={{ height: 1440 }}>
                {dayBlocks.map((b) => {
                  const conflict = conflictIds.has(b.id);
                  return (
                    <div key={b.id}
                      className={`block ${conflict ? 'conflict' : ''}`}
                      style={{ top: b.start, height: Math.max(b.duration, 24) }}
                      draggable
                      onDragStart={(e) => { e.dataTransfer.setData('text/block-id', b.id); e.currentTarget.classList.add('dragging'); }}
                      onDragEnd={(e) => e.currentTarget.classList.remove('dragging')}
                      onDoubleClick={() => {
                        const t = s.tasks.find((x) => x.id === b.taskId);
                        if (t) s.openModal({ type: 'task-detail', payload: { task: t } });
                      }}
                      title="拖拽调整时间，双击查看任务"
                    >
                      <div className="b-time row" style={{ gap: 4 }}>
                        <GripVertical size={10} />
                        {fmtTime(b.start)} – {fmtTime(b.start + b.duration)}
                        <span style={{ flex: 1 }} />
                        <button className="nav-icon-btn" style={{ width: 18, height: 18 }}
                          onClick={(e) => { e.stopPropagation(); s.deleteTimeBlock(b.id); }}><X size={10} /></button>
                      </div>
                      <div className="b-title">{taskTitle(b.taskId)}</div>
                      {conflict && <div className="row tiny" style={{ color: 'var(--danger)', gap: 3 }}><AlertTriangle size={10} /> 时间冲突</div>}
                      <div className="b-resize" onPointerDown={(e) => startResize(e, b)} />
                    </div>
                  );
                })}
              </div>
              {showNow && <div className="now-line" style={{ top: nowMinutes }} />}
            </div>
          </div>
        ) : (
          <div className="week-grid">
            {weekDays(date).map((d) => {
              const blocks = s.timeBlocks.filter((b) => b.date === d).sort((a, b) => a.start - b.start);
              return (
                <div key={d} className={`week-col ${d === todayStr() ? 'today' : ''}`}>
                  <div className="week-day">{fmtDate(d)} {d === todayStr() ? '· 今天' : ''}</div>
                  {blocks.map((b) => (
                    <div key={b.id} className="week-block" title={`${fmtTime(b.start)} ${taskTitle(b.taskId)}`}
                      onDoubleClick={() => {
                        const t = s.tasks.find((x) => x.id === b.taskId);
                        if (t) s.openModal({ type: 'task-detail', payload: { task: t } });
                      }}>
                      {fmtTime(b.start)} {taskTitle(b.taskId)}
                    </div>
                  ))}
                  {blocks.length === 0 && <div className="tiny muted" style={{ textAlign: 'center', padding: 20 }}>空闲</div>}
                  <button className="btn sm ghost" style={{ width: '100%', marginTop: 6 }}
                    onClick={() => { s.setSelectedDate(d); s.setScheduleView('day'); }}><Plus size={11} /> 排期</button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="card span-12">
        <div className="card-head">
          <Clock3 size={15} color="var(--accent-2)" />
          <span className="card-title">未排期任务池</span>
          <span className="card-sub">拖入上方时间轴即可安排；已排期任务会自动移除</span>
          <span className="spacer" />
          <span className="chip">{pool.length} 项</span>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          {pool.length === 0 && <div className="empty" style={{ width: '100%' }}>全部任务都已排期，很棒</div>}
          {pool.map((t) => (
            <div key={t.id} className="pool-item" draggable
              onDragStart={(e) => e.dataTransfer.setData('text/pool-task-id', t.id)}
              onDoubleClick={() => s.openModal({ type: 'task-detail', payload: { task: t } })}>
              <GripVertical size={12} color="var(--text-3)" />
              <span>{t.title}</span>
              <span className="tiny muted">{t.priority}</span>
              <button className="btn sm" onClick={() => s.scheduleTask(t.id, date, 9 * 60, 50)}>排到 09:00</button>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function startResize(e: React.PointerEvent, block: TimeBlock) {
  e.preventDefault();
  e.stopPropagation();
  const s = useStore.getState();
  const startY = e.clientY;
  const startDuration = block.duration;
  const onMove = (ev: PointerEvent) => {
    const delta = ev.clientY - startY;
    const next = clamp(Math.round((startDuration + delta) / 5) * 5, 15, 1440 - block.start);
    s.updateTimeBlock(block.id, { duration: next });
  };
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
}
