import { useMemo, useState } from 'react';
import {
  Plus, Search, Star, CalendarDays, Brain, FolderKanban, Target,
  Inbox, MoreHorizontal, Trash2, Pencil, CircleDot, Check,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { fmtDate, loadLabel, priorityColor, todayStr } from '@/lib/utils';
import type { Priority, Task, TaskStatus } from '@/types';

function TaskRow({ task }: { task: Task }) {
  const s = useStore();
  const project = s.projects.find((p) => p.id === task.projectId);
  const goal = s.goals.find((g) => g.id === task.goalId);
  const overdue = task.dueDate && task.dueDate < todayStr() && task.status !== 'done';

  return (
    <div
      className={`task-item ${task.status === 'done' ? 'done' : ''}`}
      draggable
      onDragStart={(e) => { e.dataTransfer.setData('text/task-id', task.id); e.currentTarget.classList.add('dragging'); }}
      onDragEnd={(e) => e.currentTarget.classList.remove('dragging')}
      onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag-over'); }}
      onDragLeave={(e) => e.currentTarget.classList.remove('drag-over')}
      onDrop={(e) => {
        e.preventDefault();
        e.currentTarget.classList.remove('drag-over');
        const id = e.dataTransfer.getData('text/task-id');
        if (id && id !== task.id) s.reorderTask(id, task.id);
      }}
      onDoubleClick={() => s.openModal({ type: 'task-detail', payload: { task } })}
    >
      <button
        className={`check ${task.status === 'done' ? 'checked' : ''}`}
        onClick={() => s.updateTask(task.id, { status: task.status === 'done' ? 'todo' : 'done', progress: task.status === 'done' ? 0 : 100 })}
        title="切换完成"
      >
        <Check size={12} />
      </button>

      <div className="task-main">
        <div className="task-title">{task.title}</div>
        <div className="task-meta">
          <span className="row" style={{ gap: 4 }}><i className="prio-dot" style={{ background: priorityColor(task.priority) }} />{task.priority}</span>
          {task.dueDate && <span className={overdue ? 'overdue' : ''}><CalendarDays size={10} style={{ verticalAlign: -1 }} /> {fmtDate(task.dueDate)}</span>}
          <span title="认知负荷"><Brain size={10} style={{ verticalAlign: -1 }} /> {loadLabel(task.cognitiveLoad)}</span>
          {project && <span><FolderKanban size={10} style={{ verticalAlign: -1 }} /> {project.name}</span>}
          {goal && <span><Target size={10} style={{ verticalAlign: -1 }} /> {goal.name}</span>}
          {task.progress > 0 && task.progress < 100 && (
            <span className="mini-progress"><i style={{ width: `${task.progress}%` }} /></span>
          )}
          {task.tags.slice(0, 2).map((t) => <span key={t} className="chip" style={{ padding: '1px 5px' }}>{t}</span>)}
        </div>
      </div>

      <button className={`star ${task.todayFocus ? 'on' : ''}`} onClick={() => s.toggleTodayFocus(task.id)} title="加入/移出今日聚焦">
        <Star size={14} fill={task.todayFocus ? 'currentColor' : 'none'} />
      </button>
      <div className="row" style={{ gap: 2 }}>
        <button className="nav-icon-btn" style={{ width: 24, height: 24 }} onClick={() => s.openModal({ type: 'task-detail', payload: { task } })} title="编辑"><Pencil size={12} /></button>
        <button className="nav-icon-btn" style={{ width: 24, height: 24 }} onClick={() => s.deleteTask(task.id)} title="删除"><Trash2 size={12} /></button>
      </div>
    </div>
  );
}

export default function TaskView() {
  const s = useStore();
  const [newTitle, setNewTitle] = useState('');
  const f = s.taskFilter;

  const scoped = useMemo(() => {
    let list = [...s.tasks];
    if (f.scope === 'today-focus') list = list.filter((t) => t.todayFocus);
    else if (f.scope === 'done') list = list.filter((t) => t.status === 'done');
    else if (f.scope === 'inbox') list = list.filter((t) => t.layer === 'inbox');
    else if (f.scope.startsWith('project:')) list = list.filter((t) => t.projectId === f.scope.split(':')[1]);
    else if (f.scope.startsWith('goal:')) list = list.filter((t) => t.goalId === f.scope.split(':')[1]);
    else list = list.filter((t) => t.status !== 'done');

    if (f.scope !== 'done') {
      if (f.status === 'done') list = list.filter((t) => t.status === 'done');
      else if (f.status !== 'all') list = list.filter((t) => t.status === f.status);
      else list = list.filter((t) => t.status !== 'done');
    }
    if (f.priority !== 'all') list = list.filter((t) => t.priority === f.priority);
    if (f.search.trim()) {
      const k = f.search.trim().toLowerCase();
      list = list.filter((t) => (t.title + t.notes + t.tags.join('')).toLowerCase().includes(k));
    }
    return list.sort((a, b) => a.order - b.order);
  }, [s.tasks, s.projects, s.goals, f]);

  const focusTasks = s.tasks.filter((t) => t.todayFocus).sort((a, b) => a.focusOrder - b.focusOrder);
  const doneToday = s.tasks.filter((t) => t.status === 'done' && t.completedAt?.slice(0, 10) === todayStr()).length;

  const quickAdd = () => {
    if (!newTitle.trim()) return;
    s.addTask({ title: newTitle.trim() });
    setNewTitle('');
    s.showToast('已加入收件箱', 'success');
  };

  return (
    <>
      <section className="card span-12">
        <div className="card-head">
          <Star size={15} color="var(--warn)" />
          <span className="card-title">今日聚焦</span>
          <span className="card-sub">最多三件事 · 把注意力留给真正重要的</span>
          <span className="spacer" />
          <span className="chip">{focusTasks.length}/3</span>
        </div>
        <div className="focus-strip">
          {[0, 1, 2].map((i) => {
            const t = focusTasks[i];
            return (
              <div key={i} className={`focus-slot ${t ? 'filled' : ''}`}
                onDoubleClick={() => t && s.openModal({ type: 'task-detail', payload: { task: t } })}>
                <span className="n">第 {i + 1} 件</span>
                {t ? (
                  <>
                    <span className="t">{t.title}</span>
                    <span className="row tiny muted" style={{ gap: 6 }}>
                      <i className="prio-dot" style={{ background: priorityColor(t.priority) }} />
                      {t.status === 'done' ? '已完成' : '进行中'}
                      <span style={{ flex: 1 }} />
                      <button className="nav-icon-btn" style={{ width: 20, height: 20 }} onClick={(e) => { e.stopPropagation(); s.toggleTodayFocus(t.id); }}><CircleDot size={11} /></button>
                    </span>
                  </>
                ) : (
                  <button className="btn sm ghost" onClick={() => s.openModal({ type: 'quick-add' })}>
                    <Plus size={12} /> 选择一件事
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="card span-8">
        <div className="card-head">
          <span className="card-title">任务清单</span>
          <span className="card-sub">双击详情 · 拖拽排序 · 星标进入今日聚焦</span>
          <span className="spacer" />
          <button className="btn primary sm" onClick={() => s.openModal({ type: 'quick-add' })}><Plus size={13} /> 新建</button>
        </div>

        <div className="task-toolbar" style={{ marginBottom: 12 }}>
          <div className="row" style={{ flex: 1, minWidth: 180 }}>
            <Search size={13} color="var(--text-3)" />
            <input className="input" style={{ padding: '6px 9px' }} placeholder="搜索任务…"
              value={f.search} onChange={(e) => s.setTaskFilter({ search: e.target.value })} />
          </div>
          {(['all', 'todo', 'doing', 'done'] as (TaskStatus | 'all')[]).map((v) => (
            <button key={v} className={`chip ${f.status === v ? 'active' : ''}`}
              onClick={() => s.setTaskFilter({ status: v })}>
              {{ all: '全部', todo: '待办', doing: '进行中', done: '已完成' }[v]}
            </button>
          ))}
          {(['all', 'P0', 'P1', 'P2'] as (Priority | 'all')[]).map((v) => (
            <button key={v} className={`chip ${f.priority === v ? 'active' : ''}`}
              onClick={() => s.setTaskFilter({ priority: v })}>{v}</button>
          ))}
        </div>

        <div className="row" style={{ marginBottom: 10 }}>
          <input className="input" style={{ flex: 1 }} placeholder="快速添加任务，回车即可…"
            value={newTitle} onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && quickAdd()} />
          <button className="btn" onClick={quickAdd}><Plus size={13} /> 添加</button>
        </div>

        <div className="task-list">
          {scoped.length === 0 && (
            <div className="empty">
              <Inbox size={28} color="var(--text-3)" />
              <div>这里还没有任务</div>
              <div className="tiny">从收件箱开始，先记下来，再慢慢整理</div>
            </div>
          )}
          {scoped.map((t) => <TaskRow key={t.id} task={t} />)}
        </div>
      </section>

      <section className="card span-4">
        <div className="card-head">
          <span className="card-title">三层结构</span>
          <span className="spacer" />
          <button className="btn sm ghost" onClick={() => s.openModal({ type: 'add-goal' })}><Target size={12} /> 目标</button>
          <button className="btn sm ghost" onClick={() => s.openModal({ type: 'add-project' })}><FolderKanban size={12} /> 项目</button>
        </div>

        <div className="muted tiny" style={{ marginBottom: 8 }}>目标 → 项目 → 任务，让每一件小事都有方向。</div>

        {s.goals.map((g) => (
          <div key={g.id} className="card" style={{ boxShadow: 'none', background: 'var(--surface-2)', padding: 10, marginBottom: 8 }}
            onDoubleClick={() => s.openModal({ type: 'task-detail', payload: { task: s.tasks.find((t) => t.goalId === g.id) } })}>
            <div className="row">
              <span className="dot" style={{ width: 8, height: 8, borderRadius: '50%', background: g.color }} />
              <b style={{ flex: 1 }}>{g.name}</b>
              <span className="tiny muted">{s.tasks.filter((t) => t.goalId === g.id).length} 项</span>
            </div>
            {g.description && <div className="tiny muted" style={{ marginTop: 4 }}>{g.description}</div>}
            {g.targetDate && <div className="tiny muted" style={{ marginTop: 2 }}>目标日 {fmtDate(g.targetDate)}</div>}
            <div className="row wrap" style={{ marginTop: 6, gap: 4 }}>
              {s.projects.filter((p) => p.goalId === g.id).map((p) => (
                <button key={p.id} className="chip" onClick={() => s.setTaskFilter({ scope: `project:${p.id}` })}>{p.name}</button>
              ))}
            </div>
          </div>
        ))}

        {s.projects.filter((p) => !p.goalId).map((p) => (
          <div key={p.id} className="card" style={{ boxShadow: 'none', background: 'var(--surface-2)', padding: 10, marginBottom: 8 }}>
            <div className="row">
              <span className="dot" style={{ width: 8, height: 8, borderRadius: '50%', background: p.color }} />
              <b style={{ flex: 1 }}>{p.name}</b>
              <span className="tiny muted">{s.tasks.filter((t) => t.projectId === p.id).length} 项</span>
            </div>
            <button className="chip" style={{ marginTop: 6 }} onClick={() => s.setTaskFilter({ scope: `project:${p.id}` })}>查看任务</button>
          </div>
        ))}

        <div className="row" style={{ marginTop: 14, gap: 8 }}>
          <div className="stat-box" style={{ flex: 1 }}><div className="v">{s.tasks.filter((t) => t.status !== 'done').length}</div><div className="l">进行中任务</div></div>
          <div className="stat-box" style={{ flex: 1 }}><div className="v">{doneToday}</div><div className="l">今日完成</div></div>
        </div>
      </section>
    </>
  );
}
