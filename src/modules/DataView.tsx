import { useEffect, useState } from 'react';
import {
  Cloud, ShieldCheck, Camera, Download, FileText, Trash2, NotebookPen,
  FolderOpen, Database, RotateCcw, HardDrive, Upload,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { formatDateTime, moodHeatmap, taskCompletionRate, todayStr, weekDays } from '@/lib/utils';
import Heatmap from '@/components/Heatmap';

export default function DataView() {
  const s = useStore();
  const [path, setPath] = useState('加载中…');

  useEffect(() => {
    window.desktopAPI?.getDataPath().then((p) => p && setPath(p)).catch(() => setPath('当前为浏览器预览模式'));
  }, []);

  const rate = taskCompletionRate(s.tasks);
  const days = weekDays(todayStr());
  const moodData = moodHeatmap(s.moods, days[0]);
  const totalMoods = moodData.reduce((a, d) => a + d.entries, 0);

  return (
    <>
      <section className="card span-8">
        <div className="card-head">
          <Cloud size={15} color="var(--accent)" />
          <span className="card-title">本地自动保存</span>
          <span className="card-sub">静默存储 · 不上传 · 不联网</span>
        </div>
        <div className="row wrap" style={{ gap: 14, marginBottom: 12 }}>
          <div className="stat-box" style={{ minWidth: 130, flex: 1 }}>
            <div className="v" style={{ fontSize: 14 }}>{s.saveStatus === 'saving' ? '保存中' : s.saveStatus === 'error' ? '异常' : '正常'}</div>
            <div className="l">存储状态</div>
          </div>
          <div className="stat-box" style={{ minWidth: 130, flex: 1 }}>
            <div className="v" style={{ fontSize: 14 }}>{s.tasks.length}</div>
            <div className="l">任务总数</div>
          </div>
          <div className="stat-box" style={{ minWidth: 130, flex: 1 }}>
            <div className="v" style={{ fontSize: 14 }}>{s.focusSessions.length}</div>
            <div className="l">专注记录</div>
          </div>
          <div className="stat-box" style={{ minWidth: 130, flex: 1 }}>
            <div className="v" style={{ fontSize: 14 }}>{rate}%</div>
            <div className="l">任务完成率</div>
          </div>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <div className="tiny muted" style={{ flex: 1, wordBreak: 'break-all' }}>
            <HardDrive size={11} style={{ verticalAlign: -1 }} /> {path}
          </div>
          <button className="btn sm" onClick={() => window.desktopAPI?.openDataFolder()}><FolderOpen size={12} /> 打开目录</button>
          <button className="btn sm primary" onClick={() => s.flushSave().then(() => s.showToast('已立即保存', 'success'))}>立即保存</button>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <span className="tiny muted">最近保存：{formatDateTime(s.lastSavedAt)}</span>
        </div>
      </section>

      <section className="card span-4">
        <div className="card-head">
          <ShieldCheck size={15} color="var(--good)" />
          <span className="card-title">隐私与静默</span>
        </div>
        <div className="muted" style={{ fontSize: 12, lineHeight: 1.9 }}>
          所有数据保存在本机用户目录，应用不会上传任何内容。关闭窗口时自动收起至托盘，操作变更 500ms 内静默落盘。
          <br /><br />
          可随时导出 JSON 完整备份，或使用快照回滚到任意历史状态。
        </div>
      </section>

      <section className="card span-4">
        <div className="card-head">
          <Camera size={15} color="var(--accent-2)" />
          <span className="card-title">快照</span>
          <span className="spacer" />
          <button className="btn sm" onClick={() => s.createSnapshot()}><Camera size={12} /> 创建</button>
        </div>
        <div className="muted tiny" style={{ marginBottom: 8 }}>最近 {s.snapshots.length} 个 · 最多保留 30 个</div>
        {s.snapshots.slice(0, 4).map((snap) => (
          <div key={snap.id} className="snapshot-row">
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12 }}>{snap.label}</div>
              <div className="tiny muted">{formatDateTime(snap.createdAt)}</div>
            </div>
            <button className="btn sm" onClick={() => s.restoreSnapshot(snap.id)}><RotateCcw size={12} /></button>
          </div>
        ))}
        {s.snapshots.length === 0 && <div className="empty" style={{ padding: 14 }}>暂无快照</div>}
        <button className="btn ghost" style={{ width: '100%', marginTop: 10 }} onClick={() => s.openModal({ type: 'snapshot' })}>管理全部快照</button>
      </section>

      <section className="card span-4">
        <div className="card-head">
          <Download size={15} color="var(--accent-2)" />
          <span className="card-title">导出</span>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn" onClick={() => s.exportJSON()}><Database size={13} /> JSON 数据</button>
          <button className="btn" onClick={() => s.exportMarkdown()}><FileText size={13} /> Markdown 报告</button>
          <button className="btn ghost" onClick={() => s.openModal({ type: 'import' })}><Upload size={13} /> 导入迁移</button>
        </div>
        <div className="muted tiny" style={{ marginTop: 10 }}>导出至“文档”目录，可在保存对话框中选择位置。导入前自动创建快照。</div>
      </section>

      <section className="card span-4">
        <div className="card-head">
          <Trash2 size={15} color="var(--danger)" />
          <span className="card-title">回收站</span>
          <span className="spacer" />
          <span className="chip">{s.recycleBin.length}</span>
        </div>
        <div className="muted tiny" style={{ marginBottom: 10 }}>删除的任务、项目与目标可在这里恢复。</div>
        <button className="btn ghost" style={{ width: '100%' }} onClick={() => s.openModal({ type: 'confirm', payload: { kind: 'recycle' } })}>打开回收站</button>
      </section>

      <section className="card span-8">
        <div className="card-head">
          <NotebookPen size={15} color="var(--accent)" />
          <span className="card-title">周复盘</span>
          <span className="card-sub">理性数据 + 情绪温度，一起回看</span>
          <span className="spacer" />
          <button className="btn sm primary" onClick={() => s.openModal({ type: 'weekly-review' })}>生成周复盘</button>
        </div>
        <div className="card-title" style={{ marginBottom: 8 }}>本周心境热力 · 共 {totalMoods} 条记录</div>
        <Heatmap days={days} moods={s.moods} />
        <div className="row" style={{ marginTop: 12, gap: 8 }}>
          <span className="tiny muted">平静 {s.moods.filter((m) => m.mood === 'calm').length} · 专注 {s.moods.filter((m) => m.mood === 'focus').length} · 疲惫 {s.moods.filter((m) => m.mood === 'tired').length} · 焦虑 {s.moods.filter((m) => m.mood === 'anxious').length}</span>
        </div>
      </section>
    </>
  );
}
