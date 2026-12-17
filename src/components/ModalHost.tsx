import { useEffect, useState } from 'react';
import {
  X, Trash2, RotateCcw, Camera, Download, FileText, Copy, Check,
  Coffee, Bell, Smartphone, Users, Moon, Sun, Upload, Palette, Keyboard,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import {
  computeWeeklyStats, formatDateTime, moodMeta, taskCompletionRate, weekDays,
  moodHeatmap,
} from '@/lib/utils';
import Heatmap from '@/components/Heatmap';
import type { CognitiveLoad, Layer, Priority, Task, TaskStatus } from '@/types';

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return <div className={`field ${full ? 'full' : ''}`}><label>{label}</label>{children}</div>;
}

function TaskForm({ task, onDone }: { task?: Task; onDone: () => void }) {
  const s = useStore();
  const [form, setForm] = useState<Partial<Task>>(task ? { ...task } : {
    title: '', notes: '', layer: 'inbox', projectId: null, goalId: null,
    priority: 'P1', dueDate: null, cognitiveLoad: 2, progress: 0, status: 'todo', tags: [],
  });
  const [tagText, setTagText] = useState((task?.tags || []).join('、'));

  useEffect(() => { if (task) setForm({ ...task }); }, [task?.id]);

  const patch = (p: Partial<Task>) => setForm((f) => ({ ...f, ...p }));

  const save = () => {
    if (!form.title?.trim()) { s.showToast('请填写任务标题', 'warn'); return; }
    const payload: Partial<Task> = {
      ...form,
      tags: tagText.split(/[、,，\s]+/).filter(Boolean),
      layer: form.layer as Layer,
      priority: form.priority as Priority,
      cognitiveLoad: Number(form.cognitiveLoad) as CognitiveLoad,
      status: form.status as TaskStatus,
      progress: Number(form.progress) || 0,
    };
    if (task) { s.updateTask(task.id, payload); s.showToast('任务已更新', 'success'); }
    else { s.addTask(payload); s.showToast('任务已创建', 'success'); }
    onDone();
  };

  return (
    <div className="form-grid">
      <Field label="任务标题" full>
        <input className="input" value={form.title || ''} onChange={(e) => patch({ title: e.target.value })} autoFocus />
      </Field>
      <Field label="备注" full>
        <textarea className="textarea" value={form.notes || ''} onChange={(e) => patch({ notes: e.target.value })} placeholder="补充细节、下一步动作…" />
      </Field>
      <Field label="层级">
        <select className="select" value={form.layer || 'inbox'} onChange={(e) => patch({ layer: e.target.value as Layer })}>
          <option value="inbox">收件箱</option><option value="project">项目</option><option value="goal">目标</option>
        </select>
      </Field>
      <Field label="优先级">
        <select className="select" value={form.priority || 'P1'} onChange={(e) => patch({ priority: e.target.value as Priority })}>
          <option value="P0">P0 · 紧急重要</option><option value="P1">P1 · 重要</option><option value="P2">P2 · 常规</option>
        </select>
      </Field>
      <Field label="所属项目">
        <select className="select" value={form.projectId || ''} onChange={(e) => {
          const id = e.target.value || null;
          patch({ projectId: id, layer: id ? 'project' : (form.goalId ? 'goal' : 'inbox') });
        }}>
          <option value="">无</option>
          {s.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>
      <Field label="所属目标">
        <select className="select" value={form.goalId || ''} onChange={(e) => {
          const id = e.target.value || null;
          patch({ goalId: id, layer: id && !form.projectId ? 'goal' : (form.projectId ? 'project' : 'inbox') });
        }}>
          <option value="">无</option>
          {s.goals.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </Field>
      <Field label="截止日期">
        <input type="date" className="input" value={form.dueDate || ''} onChange={(e) => patch({ dueDate: e.target.value || null })} />
      </Field>
      <Field label="认知负荷">
        <select className="select" value={form.cognitiveLoad || 2} onChange={(e) => patch({ cognitiveLoad: Number(e.target.value) as CognitiveLoad })}>
          <option value={1}>轻 · 低耗</option><option value={2}>中 · 常规</option><option value={3}>重 · 高耗</option>
        </select>
      </Field>
      <Field label="状态">
        <select className="select" value={form.status || 'todo'} onChange={(e) => patch({ status: e.target.value as TaskStatus })}>
          <option value="todo">待办</option><option value="doing">进行中</option><option value="done">已完成</option>
        </select>
      </Field>
      <Field label={`进度 ${form.progress || 0}%`}>
        <input type="range" min="0" max="100" step="5" value={form.progress || 0} onChange={(e) => patch({ progress: Number(e.target.value) })} />
      </Field>
      <Field label="标签（顿号分隔）" full>
        <input className="input" value={tagText} onChange={(e) => setTagText(e.target.value)} placeholder="备考、英语、上午" />
      </Field>
      <div className="full modal-foot">
        <button className="btn ghost" onClick={onDone}>取消</button>
        <button className="btn primary" onClick={save}>保存任务</button>
      </div>
    </div>
  );
}

function SnapshotPanel() {
  const s = useStore();
  const [label, setLabel] = useState('');
  return (
    <div>
      <div className="row" style={{ marginBottom: 12 }}>
        <input className="input" placeholder="快照备注（可选）" value={label} onChange={(e) => setLabel(e.target.value)} />
        <button className="btn primary" onClick={() => { s.createSnapshot(label || undefined); setLabel(''); }}>
          <Camera size={13} /> 创建快照
        </button>
      </div>
      <div className="muted tiny" style={{ marginBottom: 6 }}>最近 30 个快照，覆盖保存前状态，可一键恢复。</div>
      <div style={{ maxHeight: 260, overflowY: 'auto' }}>
        {s.snapshots.length === 0 && <div className="empty">暂无快照</div>}
        {s.snapshots.map((snap) => (
          <div key={snap.id} className="snapshot-row">
            <Camera size={13} color="var(--accent)" />
            <div style={{ flex: 1 }}>
              <div>{snap.label}</div>
              <div className="tiny muted">{formatDateTime(snap.createdAt)}</div>
            </div>
            <button className="btn sm" onClick={() => s.restoreSnapshot(snap.id)}><RotateCcw size={12} /> 恢复</button>
            <button className="btn sm danger" onClick={() => s.removeSnapshot(snap.id)}><Trash2 size={12} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function RecyclePanel() {
  const s = useStore();
  return (
    <div>
      <div className="row" style={{ marginBottom: 10 }}>
        <span className="muted tiny">回收站保留最近删除的任务、项目与目标，可恢复。</span>
        <span style={{ flex: 1 }} />
        <button className="btn sm danger" onClick={() => { s.emptyRecycleBin(); s.showToast('回收站已清空'); }}>清空回收站</button>
      </div>
      <div style={{ maxHeight: 300, overflowY: 'auto' }}>
        {s.recycleBin.length === 0 && <div className="empty">回收站是空的</div>}
        {s.recycleBin.map((item) => (
          <div key={item.id} className="recycle-row">
            <Trash2 size={12} color="var(--text-3)" />
            <div style={{ flex: 1 }}>
              <div>{item.data?.title || item.data?.name || '未命名'}</div>
              <div className="tiny muted">{item.type} · {formatDateTime(item.deletedAt)}</div>
            </div>
            <button className="btn sm" onClick={() => { s.restoreRecycleItem(item.id); s.showToast('已恢复', 'success'); }}>
              <RotateCcw size={12} /> 恢复
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function WeeklyReview() {
  const s = useStore();
  const days = weekDays(new Date().toISOString().slice(0, 10));
  const focus = computeWeeklyStats(s.focusSessions, days[0]);
  const done = s.tasks.filter((t) => t.status === 'done' && t.completedAt && t.completedAt.slice(0, 10) >= days[0]);
  const moods = s.moods.filter((m) => m.at.slice(0, 10) >= days[0]);
  const counts = moods.reduce((acc, m) => { acc[m.mood] = (acc[m.mood] || 0) + 1; return acc; }, {} as Record<string, number>);
  const rate = taskCompletionRate(s.tasks);
  const text = [
    `【桌角小憩 · 周复盘 ${days[0]} ~ ${days[6]}】`,
    `完成任务 ${done.length} 项，整体完成率 ${rate}%。`,
    `专注 ${focus.totalSessions} 次，累计 ${Math.round(focus.totalMinutes)} 分钟，完成率 ${focus.rate}%，中断 ${focus.interruptions} 次。`,
    `心境记录 ${moods.length} 条：平静 ${counts.calm || 0} / 专注 ${counts.focus || 0} / 疲惫 ${counts.tired || 0} / 焦虑 ${counts.anxious || 0}。`,
    `一句话总结：保持节奏，允许波动，继续向前。`,
  ].join('\n');

  const copy = async () => {
    try { await navigator.clipboard.writeText(text); s.showToast('周复盘已复制', 'success'); }
    catch { s.showToast('复制失败，请手动选择', 'warn'); }
  };

  return (
    <div>
      <div className="stat-grid" style={{ marginBottom: 14 }}>
        <div className="stat-box"><div className="v">{done.length}</div><div className="l">完成任务</div></div>
        <div className="stat-box"><div className="v">{rate}%</div><div className="l">完成率</div></div>
        <div className="stat-box"><div className="v">{Math.round(focus.totalMinutes)}</div><div className="l">专注分钟</div></div>
        <div className="stat-box"><div className="v">{focus.interruptions}</div><div className="l">中断次数</div></div>
      </div>
      <div className="card" style={{ boxShadow: 'none', background: 'var(--surface-2)', marginBottom: 12 }}>
        <div className="card-title" style={{ marginBottom: 8 }}>本周心境热力</div>
        <Heatmap days={days} moods={s.moods} />
      </div>
      <textarea className="textarea" style={{ minHeight: 130 }} readOnly value={text} />
      <div className="modal-foot">
        <button className="btn ghost" onClick={copy}><Copy size={13} /> 复制周复盘</button>
        <button className="btn" onClick={() => s.exportMarkdown()}><Download size={13} /> 导出 Markdown</button>
      </div>
    </div>
  );
}

function SettingsPanel() {
  const s = useStore();
  const st = s.settings;
  const rows: { key: keyof typeof st; label: string; desc: string }[] = [
    { key: 'lowInterference', label: '低干扰模式', desc: '降低饱和度并隐藏装饰信息' },
    { key: 'focusMode', label: '专注模式', desc: '隐藏侧栏与情绪浮卡，仅保留工作区' },
    { key: 'breathingEnabled', label: '呼吸引导', desc: '4-4-6 节奏，点击遮罩退出' },
    { key: 'whiteNoiseEnabled', label: '白噪音', desc: '浏览器本地合成，无网络请求' },
  ];
  const themes = [
    { id: 'sage', label: '灰绿', color: '#8FA99B' },
    { id: 'sand', label: '米棕', color: '#C9B8A8' },
    { id: 'mist', label: '雾蓝', color: '#9FAEB8' },
  ];
  return (
    <div>
      {rows.map((r) => (
        <div key={String(r.key)} className="row" style={{ padding: '10px 0', borderBottom: '1px solid var(--border-soft)' }}>
          <div style={{ flex: 1 }}>
            <div>{r.label}</div>
            <div className="tiny muted">{r.desc}</div>
          </div>
          <div className={`switch ${st[r.key] ? 'on' : ''}`}
            onClick={() => s.updateSettings({ [r.key]: !st[r.key] } as any)} />
        </div>
      ))}

      {/* P2: 主题自定义 */}
      <div style={{ padding: '12px 0', borderBottom: '1px solid var(--border-soft)' }}>
        <div className="row" style={{ marginBottom: 8 }}><Palette size={13} /> <b>主题配色</b></div>
        <div className="row" style={{ gap: 8 }}>
          {themes.map((t) => (
            <button key={t.id} className={`chip ${st.theme === t.id ? 'active' : ''}`}
              style={{ padding: '6px 12px', borderLeft: `4px solid ${t.color}` }}
              onClick={() => s.updateSettings({ theme: t.id as any })}>{t.label}</button>
          ))}
        </div>
      </div>

      {/* P2: 快捷键自定义 */}
      <div style={{ padding: '12px 0', borderBottom: '1px solid var(--border-soft)' }}>
        <div className="row" style={{ marginBottom: 8 }}><Keyboard size={13} /> <b>命令面板快捷键</b></div>
        <div className="row" style={{ gap: 8 }}>
          <span className="tiny muted">Ctrl / Cmd +</span>
          {['K', 'J', 'P', ';'].map((k) => (
            <button key={k} className={`chip ${st.commandPaletteKey === k ? 'active' : ''}`}
              onClick={() => s.updateSettings({ commandPaletteKey: k })}>{k}</button>
          ))}
        </div>
      </div>

      <div className="modal-foot">
        <button className="btn primary" onClick={() => s.closeModal()}>完成</button>
      </div>
    </div>
  );
}

function ImportPanel({ onDone }: { onDone: () => void }) {
  const s = useStore();
  return (
    <div>
      <div className="muted" style={{ fontSize: 12, lineHeight: 1.9, marginBottom: 14 }}>
        从 JSON 备份导入数据，用于迁移或在另一台设备恢复。导入前会<b>自动创建快照</b>，出问题可一键回滚。
        导入将<b>覆盖</b>当前全部数据，请确认已保存需要保留的内容。
      </div>
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn primary" onClick={async () => { await s.importData(); onDone(); }}>
          <Upload size={14} /> 选择 JSON 文件并导入
        </button>
        <button className="btn ghost" onClick={onDone}>取消</button>
      </div>
    </div>
  );
}

export default function ModalHost() {
  const modal = useStore((s) => s.modal);
  const close = useStore((s) => s.closeModal);
  if (!modal) return null;

  let title = '';
  let content: React.ReactNode = null;

  if (modal.type === 'task-detail') {
    title = '任务详情';
    content = <TaskForm task={modal.payload?.task} onDone={close} />;
  } else if (modal.type === 'quick-add') {
    title = '快速新建任务';
    content = <TaskForm onDone={close} />;
  } else if (modal.type === 'add-project') {
    title = '新建项目';
    const [name, goalId, color] = [modal.payload?.name || '', modal.payload?.goalId || '', modal.payload?.color || '#9FB3A8'];
    content = <ProjectGoalForm kind="project" initial={{ name, goalId, color }} onDone={close} />;
  } else if (modal.type === 'add-goal') {
    title = '新建目标';
    content = <ProjectGoalForm kind="goal" initial={{ name: modal.payload?.name || '', targetDate: modal.payload?.targetDate || '', color: '#C6A9A3' }} onDone={close} />;
  } else if (modal.type === 'interruption') {
    title = '记录中断';
    content = <InterruptionForm onDone={close} />;
  } else if (modal.type === 'snapshot') {
    title = '快照管理';
    content = <SnapshotPanel />;
  } else if (modal.type === 'weekly-review') {
    title = '周复盘';
    content = <WeeklyReview />;
  } else if (modal.type === 'settings') {
    title = '偏好设置';
    content = <SettingsPanel />;
  } else if (modal.type === 'import') {
    title = '导入迁移';
    content = <ImportPanel onDone={close} />;
  } else if (modal.type === 'confirm') {
    const kind = modal.payload?.kind;
    title = kind === 'recycle' ? '回收站' : kind === 'export' ? '导出数据' : '操作确认';
    content = kind === 'recycle' ? <RecyclePanel /> : kind === 'export' ? (
      <div className="row wrap">
        <button className="btn" onClick={() => useStore.getState().exportJSON()}><Download size={13} /> JSON 完整数据</button>
        <button className="btn" onClick={() => useStore.getState().exportMarkdown()}><FileText size={13} /> Markdown 报告</button>
      </div>
    ) : (
      <div>
        <div style={{ marginBottom: 16 }}>{modal.payload?.message || '确认执行此操作？'}</div>
        <div className="modal-foot">
          <button className="btn ghost" onClick={close}>取消</button>
          <button className="btn danger" onClick={() => { modal.payload?.onConfirm?.(); close(); }}>确认</button>
        </div>
      </div>
    );
  }

  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="modal-card">
        <div className="row" style={{ marginBottom: 6 }}>
          <h3 style={{ flex: 1 }}>{title}</h3>
          <button className="nav-icon-btn" onClick={close}><X size={15} /></button>
        </div>
        {content}
      </div>
    </div>
  );
}

function ProjectGoalForm({ kind, initial, onDone }: {
  kind: 'project' | 'goal'; initial: any; onDone: () => void;
}) {
  const s = useStore();
  const [name, setName] = useState(initial.name || '');
  const [color, setColor] = useState(initial.color || '#9FB3A8');
  const [goalId, setGoalId] = useState(initial.goalId || '');
  const [targetDate, setTargetDate] = useState(initial.targetDate || '');

  const save = () => {
    if (!name.trim()) { s.showToast('请输入名称', 'warn'); return; }
    if (kind === 'project') s.addProject({ name, color, goalId: goalId || null });
    else s.addGoal({ name, color, targetDate: targetDate || null });
    s.showToast(`${kind === 'project' ? '项目' : '目标'}已创建`, 'success');
    onDone();
  };

  return (
    <div className="form-grid">
      <Field label="名称" full><input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
      {kind === 'project' && (
        <Field label="关联目标">
          <select className="select" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
            <option value="">无</option>
            {s.goals.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </Field>
      )}
      {kind === 'goal' && (
        <Field label="目标日期"><input type="date" className="input" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} /></Field>
      )}
      <Field label="标记色">
        <input type="color" className="input" style={{ padding: 2, height: 34 }} value={color} onChange={(e) => setColor(e.target.value)} />
      </Field>
      <div className="full modal-foot">
        <button className="btn ghost" onClick={onDone}>取消</button>
        <button className="btn primary" onClick={save}>创建</button>
      </div>
    </div>
  );
}

const interruptionReasons = [
  { label: '临时消息', icon: Bell }, { label: '同事/家人打断', icon: Users },
  { label: '身体需要', icon: Coffee }, { label: '手机分心', icon: Smartphone },
  { label: '环境噪声', icon: Moon }, { label: '其他', icon: Sun },
];

function InterruptionForm({ onDone }: { onDone: () => void }) {
  const s = useStore();
  const [custom, setCustom] = useState('');
  const submit = (reason: string) => {
    s.interruptFocus(reason || '其他');
    onDone();
  };
  return (
    <div>
      <div className="muted tiny" style={{ marginBottom: 12 }}>选择原因即可结束本轮专注，记录会进入统计。</div>
      <div className="row wrap" style={{ marginBottom: 12 }}>
        {interruptionReasons.map((r) => {
          const Icon = r.icon;
          return <button key={r.label} className="btn sm" onClick={() => submit(r.label)}><Icon size={12} /> {r.label}</button>;
        })}
      </div>
      <div className="row">
        <input className="input" placeholder="自定义原因" value={custom} onChange={(e) => setCustom(e.target.value)} />
        <button className="btn primary" onClick={() => submit(custom)}>提交</button>
      </div>
    </div>
  );
}
