/**
 * 轻松熊桌面陪伴精灵（立体桌宠形象 · 可动态跟随）
 *
 * 课程概念设计与非商业演示用 · IP 融合原型角色。
 * 使用 AI 生成的立体黏土质感小熊（暖棕圆头 / 奶油黄内耳口鼻 / 豆眼 / 抱黄色零食袋坐姿），
 * 经 scripts/process-bear-image.py 抠为透明背景，融入莫兰迪低饱和界面。
 *
 * 状态：idle | calm | focus | tired | anxious | done | sleep
 * 原有的 7 态动效由 CSS 类驱动（180—220ms cubic-bezier 缓动），状态符号用轻量 SVG 叠加。
 *
 * interactive 模式额外叠加两层互动，且与原状态动效分层互不干扰：
 *   .rilla-follow  跟随光标探身/倾斜（JS rAF 驱动 CSS 变量）
 *   .rilla-bob     敲键盘 / 点鼠标时的模仿敲击
 *   .rilla-eyes    豆眼上的眼神光随光标游走
 */
import { memo, useRef } from 'react';
import bearImg from '@/assets/bear.png';
import { usePetAction, usePetFollow } from '@/lib/petInteraction';

export type SpriteState = 'idle' | 'calm' | 'focus' | 'tired' | 'anxious' | 'done' | 'sleep';

interface Props {
  state?: SpriteState;
  size?: number;
  className?: string;
  title?: string;
  /** 开启后跟随全局光标、模仿键鼠敲击 */
  interactive?: boolean;
  /** window：主窗口内精灵；overlay：独立桌宠悬浮窗 */
  mode?: 'window' | 'overlay';
}

function RilakkumaSprite({
  state = 'idle', size = 56, className = '', title,
  interactive = false, mode = 'window',
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  usePetFollow(ref, interactive);
  const pulse = usePetAction(interactive, mode);

  const closed = state === 'tired' || state === 'sleep';
  const offering = state === 'anxious';

  const cls = [
    'rilla',
    `rilla--${state}`,
    interactive ? 'rilla--interactive' : '',
    pulse.kind ? `rilla--${pulse.kind === 'key' ? 'typing' : 'clicking'}` : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div ref={ref} className={cls} style={{ width: size, height: size }} role="img" aria-label={title || '轻松熊陪伴精灵'}>
      {/* 柔光氛围层（完成/安抚态显现） */}
      <span className="rilla-glow" aria-hidden="true" />

      {/* 跟随层 → 敲击层 → 立体小熊主体，三层变换互不覆盖 */}
      <div className="rilla-follow" aria-hidden="true">
        <div className="rilla-bob">
          <img className="rilla-body" src={bearImg} alt="" draggable={false} />
          {interactive && (
            <span className="rilla-eyes">
              <i /><i />
            </span>
          )}
        </div>
      </div>

      {/* 敲击反馈符号：key 变化强制重播动画 */}
      {interactive && pulse.kind && (
        <span key={pulse.id} className={`rilla-fx rilla-fx--${pulse.kind}`} aria-hidden="true">
          {pulse.kind === 'key' ? (
            <svg className="rilla-key-badge" viewBox="0 0 20 14" width="20" height="14">
              <rect x="1" y="1" width="18" height="12" rx="2.5" fill="var(--surface-glass, #FBF9F4)" stroke="var(--border, #DED8CD)" />
              <g fill="var(--rilla-line, #5E554C)">
                <rect x="3.5" y="4" width="2" height="2" rx=".5" /><rect x="7" y="4" width="2" height="2" rx=".5" />
                <rect x="10.5" y="4" width="2" height="2" rx=".5" /><rect x="14" y="4" width="2" height="2" rx=".5" />
                <rect x="5" y="8" width="10" height="2" rx="1" />
              </g>
            </svg>
          ) : (
            <i className="rilla-ripple" />
          )}
        </span>
      )}

      {/* 状态符号层 */}
      {closed && (
        <svg className="rilla-z" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <text x="12" y="17" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--rilla-line, #5E554C)">z</text>
        </svg>
      )}
      {state === 'done' && (
        <svg className="rilla-heart" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M12 21 C6 16 3 12.5 3 9 A4.5 4.5 0 0 1 12 7 A4.5 4.5 0 0 1 21 9 C21 12.5 18 16 12 21 Z" fill="var(--rilla-heart, #C98B7A)" />
        </svg>
      )}
      {offering && (
        <span className="rilla-spark" aria-hidden="true">
          <i /><i /><i />
        </span>
      )}
    </div>
  );
}

export default memo(RilakkumaSprite);
