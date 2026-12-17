/**
 * 轻松熊桌面陪伴精灵（立体桌宠形象）
 *
 * 课程概念设计与非商业演示用 · IP 融合原型角色。
 * 使用 AI 生成的立体黏土质感小熊（暖棕圆头 / 奶油黄内耳口鼻 / 豆眼 / 抱黄色零食袋坐姿），
 * 经 scripts/process-bear-image.py 抠为透明背景，融入莫兰迪低饱和界面。
 *
 * 状态：idle | calm | focus | tired | anxious | done | sleep
 * 动效由 CSS 类驱动（180—220ms cubic-bezier 缓动），状态符号用轻量 SVG 叠加。
 */
import { memo } from 'react';
import bearImg from '@/assets/bear.png';

export type SpriteState = 'idle' | 'calm' | 'focus' | 'tired' | 'anxious' | 'done' | 'sleep';

interface Props {
  state?: SpriteState;
  size?: number;
  className?: string;
  title?: string;
}

function RilakkumaSprite({ state = 'idle', size = 56, className = '', title }: Props) {
  const closed = state === 'tired' || state === 'sleep';
  const offering = state === 'anxious';

  return (
    <div
      className={`rilla rilla--${state} ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={title || '轻松熊陪伴精灵'}
    >
      {/* 柔光氛围层（完成/安抚态显现） */}
      <span className="rilla-glow" aria-hidden="true" />

      {/* 立体小熊主体，动效作用于图片 */}
      <img className="rilla-body" src={bearImg} alt="" draggable={false} />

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
