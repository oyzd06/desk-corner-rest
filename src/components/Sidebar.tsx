import {
  ChevronsLeft, ChevronsRight, Inbox, Layers3, Target, FolderKanban,
  Star, CheckCircle2, ListTodo, Plus, CalendarRange, CalendarDays,
  Clock3, LayoutGrid, Timer, BarChart3, Wind, Database, History,
  Trash2, Download, NotebookPen, Cloud, Sun, Upload,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import type { ModuleKey } from '@/types';

function SideItem({
  icon: Icon, label, active, count, color, onClick,
}: {
  icon: any; label: string; active?: boolean; count?: number; color?: string; onClick: () => void;
}) {
  return (
    <button className={`side-item ${active ? 'active' : ''}`} onClick={onClick} title={label}>
      <span className="ico">
        {color ? <span className="dot" style={{ background: color }} /> : <Icon size={14} />}
      </span>
      <span className="txt">{label}</span>
      {count !== undefined && <span className="count">{count}</span>}
    </button>
  );
}

export default function Sidebar() {
  const s = useStore();
  const collapsed = s.settings.sidebarCollapsed;
  const setCollapsed = (v: boolean) => s.updateSettings({ sidebarCollapsed: v });
  const mod = s.settings.activeModule as ModuleKey;
  const scope = s.taskFilter.scope;

  const taskScopes = [
    { id: 'all', label: '全部任务', icon: ListTodo, count: s.tasks.filter((t) => t.status !== 'done').length },
    { id: 'today-focus', label: '今日聚焦', icon: Star, count: s.tasks.filter((t) => t.todayFocus).length },
    { id: 'done', label: '已完成', icon: CheckCircle2, count: s.tasks.filter((t) => t.status === 'done').length },
  ];

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-head">
        {!collapsed && <span className="sidebar-label">工作空间</span>}
        <button className="sidebar-toggle" onClick={() => setCollapsed(!collapsed)} title={collapsed ? '展开侧栏' : '收纳侧栏'}>
          {collapsed ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
        </button>
      </div>

      {mod === 'today' && (
        <div className="sidebar-section">
          {!collapsed && <div className="sidebar-section-title">今日概览</div>}
          <SideItem icon={Sun} label="今日首页" active onClick={() => s.setActiveModule('today')} />
          <SideItem icon={Star} label="今日聚焦" count={s.tasks.filter((t) => t.todayFocus).length}
            onClick={() => { s.setActiveModule('task'); s.setTaskFilter({ scope: 'today-focus' }); }} />
          <SideItem icon={Clock3} label="今日日程" count={s.timeBlocks.filter((b) => b.date === new Date().toISOString().slice(0, 10)).length}
            onClick={() => s.setActiveModule('schedule')} />
          <SideItem icon={Timer} label="今日专注" onClick={() => s.setActiveModule('focus')} />
        </div>
      )}

      {mod === 'task' && (
        <>
          <div className="sidebar-section">
            {!collapsed && <div className="sidebar-section-title">视图</div>}
            {taskScopes.map((x) => (
              <SideItem key={x.id} icon={x.icon} label={x.label} count={x.count}
                active={scope === x.id} onClick={() => s.setTaskFilter({ scope: x.id })} />
            ))}
          </div>
          <div className="sidebar-section">
            {!collapsed && <div className="sidebar-section-title">三层结构</div>}
            <SideItem icon={Inbox} label="收件箱" count={s.tasks.filter((t) => t.layer === 'inbox' && t.status !== 'done').length}
              active={scope === 'inbox'} onClick={() => s.setTaskFilter({ scope: 'inbox' })} />
            {s.projects.map((p) => (
              <SideItem key={p.id} icon={FolderKanban} label={p.name} color={p.color}
                count={s.tasks.filter((t) => t.projectId === p.id && t.status !== 'done').length}
                active={scope === `project:${p.id}`} onClick={() => s.setTaskFilter({ scope: `project:${p.id}` })} />
            ))}
            {s.goals.map((g) => (
              <SideItem key={g.id} icon={Target} label={g.name} color={g.color}
                count={s.tasks.filter((t) => t.goalId === g.id && t.status !== 'done').length}
                active={scope === `goal:${g.id}`} onClick={() => s.setTaskFilter({ scope: `goal:${g.id}` })} />
            ))}
            {!collapsed && (
              <div className="row" style={{ marginTop: 6 }}>
                <button className="btn sm ghost" style={{ flex: 1 }} onClick={() => s.openModal({ type: 'add-project' })}>
                  <Plus size={11} /> 项目
                </button>
                <button className="btn sm ghost" style={{ flex: 1 }} onClick={() => s.openModal({ type: 'add-goal' })}>
                  <Plus size={11} /> 目标
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {mod === 'schedule' && (
        <div className="sidebar-section">
          {!collapsed && <div className="sidebar-section-title">日程视图</div>}
          <SideItem icon={CalendarDays} label="今日时间轴" active={s.scheduleView === 'day'}
            onClick={() => s.setScheduleView('day')} />
          <SideItem icon={CalendarRange} label="本周视图" active={s.scheduleView === 'week'}
            onClick={() => s.setScheduleView('week')} />
          <SideItem icon={Clock3} label="未排期任务池" count={s.tasks.filter((t) => t.status !== 'done' && !s.timeBlocks.some((b) => b.taskId === t.id)).length}
            active={scope === 'unscheduled'} onClick={() => s.setTaskFilter({ scope: 'unscheduled' })} />
        </div>
      )}

      {mod === 'focus' && (
        <div className="sidebar-section">
          {!collapsed && <div className="sidebar-section-title">专注</div>}
          <SideItem icon={Timer} label="专注计时" active onClick={() => s.openModal({ type: 'quick-add' })} />
          <SideItem icon={BarChart3} label="日 / 周统计" active={false} onClick={() => s.setActiveModule('focus')} />
          <SideItem icon={Wind} label="呼吸节奏" active={s.settings.breathingEnabled}
            onClick={() => s.updateSettings({ breathingEnabled: !s.settings.breathingEnabled })} />
        </div>
      )}

      {mod === 'data' && (
        <div className="sidebar-section">
          {!collapsed && <div className="sidebar-section-title">数据</div>}
          <SideItem icon={Cloud} label="本地自动保存" active onClick={() => s.showToast('已开启静默本地存储', 'info')} />
          <SideItem icon={History} label="快照" active={false} onClick={() => s.openModal({ type: 'snapshot' })} />
          <SideItem icon={Trash2} label="回收站" count={s.recycleBin.length}
            active={false} onClick={() => s.openModal({ type: 'confirm', payload: { kind: 'recycle' } })} />
          <SideItem icon={Download} label="导出" active={false} onClick={() => s.openModal({ type: 'confirm', payload: { kind: 'export' } })} />
          <SideItem icon={Upload} label="导入迁移" active={false} onClick={() => s.openModal({ type: 'import' })} />
          <SideItem icon={NotebookPen} label="周复盘" active={false} onClick={() => s.openModal({ type: 'weekly-review' })} />
        </div>
      )}

      <div className="sidebar-spacer" />
      <div className="sidebar-foot">
        {!collapsed ? (
          <div className="foot-text tiny muted">
            <Layers3 size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
            理性主链路 · 情绪副链路<br />
            <span style={{ display: 'inline-block', marginTop: 6 }}><Target size={12} /> 任务为主，心境不抢焦</span>
          </div>
        ) : (
          <div style={{ display: 'grid', placeItems: 'center', color: 'var(--text-3)' }}><Layers3 size={14} /></div>
        )}
      </div>
    </aside>
  );
}
