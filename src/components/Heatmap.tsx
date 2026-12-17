import { moodMeta } from '@/lib/utils';
import type { MoodEntry } from '@/types';

export default function Heatmap({ days, moods }: { days: string[]; moods: MoodEntry[] }) {
  return (
    <div className="heat-row">
      {days.map((d) => {
        const entries = moods.filter((m) => m.at.slice(0, 10) === d);
        const dominant = entries.length
          ? entries.reduce((acc, m) => { acc[m.mood] = (acc[m.mood] || 0) + 1; return acc; }, {} as Record<string, number>)
          : {};
        const top = Object.entries(dominant).sort((a, b) => b[1] - a[1])[0];
        const color = top ? moodMeta(top[0]).color : 'var(--surface-3)';
        const wd = ['一', '二', '三', '四', '五', '六', '日'][(new Date(`${d}T12:00:00`).getDay() + 6) % 7];
        return (
          <div key={d} className="heat-cell"
            title={`${d} · ${entries.length} 条心境记录`}
            style={{
              background: top ? `color-mix(in srgb, ${color} ${35 + Math.min(entries.length, 4) * 15}%, var(--surface))` : 'var(--surface-3)',
              border: d === new Date().toISOString().slice(0, 10) ? '1px solid var(--accent)' : '1px solid transparent',
            }}>
            {wd}
          </div>
        );
      })}
    </div>
  );
}
