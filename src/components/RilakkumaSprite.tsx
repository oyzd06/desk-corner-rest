/**
 * 轻松熊桌面陪伴精灵（SVG 原创绘制）
 *
 * 课程概念设计与非商业演示用 · IP 融合原型角色。
 * 以莫兰迪低饱和语言转译参考形象：深暖灰棕描边、低饱和奶油棕黄，
 * 保留暖棕圆头 / 奶油黄内耳 / 白色口鼻 / 豆眼 / 松弛抱零食袋坐姿的识别特征。
 *
 * 状态：idle | calm | focus | tired | anxious | done | sleep
 * 所有动效由 CSS 类驱动（180—220ms cubic-bezier 缓动）。
 */
import { memo } from 'react';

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
  const hidden = state === 'focus';

  return (
    <svg
      className={`rilla rilla--${state} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title || '轻松熊陪伴精灵'}
    >
      {/* 柔光氛围层（仅完成/安抚态显现） */}
      <ellipse className="rilla-glow" cx="60" cy="70" rx="46" ry="44" fill="var(--rilla-glow, #E8DCC4)" opacity="0" />

      <g className="rilla-body">
        {/* 耳朵 */}
        <g className="rilla-ear">
          <circle cx="34" cy="30" r="14" fill="var(--rilla-fur, #B9A184)" stroke="var(--rilla-line, #5E554C)" strokeWidth="2.4" />
          <circle cx="34" cy="30" r="8" fill="var(--rilla-inner, #E3CE9B)" />
          <circle cx="86" cy="30" r="14" fill="var(--rilla-fur, #B9A184)" stroke="var(--rilla-line, #5E554C)" strokeWidth="2.4" />
          <circle cx="86" cy="30" r="8" fill="var(--rilla-inner, #E3CE9B)" />
        </g>

        {/* 坐姿身体 */}
        <ellipse cx="60" cy="86" rx="31" ry="27" fill="var(--rilla-fur, #B9A184)" stroke="var(--rilla-line, #5E554C)" strokeWidth="2.4" />
        {/* 脚掌 */}
        <ellipse cx="42" cy="105" rx="12" ry="8" fill="var(--rilla-fur, #B9A184)" stroke="var(--rilla-line, #5E554C)" strokeWidth="2.2" />
        <ellipse cx="78" cy="105" rx="12" ry="8" fill="var(--rilla-fur, #B9A184)" stroke="var(--rilla-line, #5E554C)" strokeWidth="2.2" />
        <ellipse cx="42" cy="105" rx="6" ry="4" fill="var(--rilla-inner, #E3CE9B)" />
        <ellipse cx="78" cy="105" rx="6" ry="4" fill="var(--rilla-inner, #E3CE9B)" />

        {/* 头 */}
        <circle cx="60" cy="52" r="31" fill="var(--rilla-fur, #B9A184)" stroke="var(--rilla-line, #5E554C)" strokeWidth="2.4" />

        {/* 口鼻区（白色） */}
        <ellipse cx="60" cy="62" rx="15" ry="12" fill="var(--rilla-muzzle, #F3EEE3)" stroke="var(--rilla-line, #5E554C)" strokeWidth="1.6" />

        {/* 眼睛 */}
        {closed ? (
          <g className="rilla-eyes-closed" fill="none" stroke="var(--rilla-line, #5E554C)" strokeWidth="2.6" strokeLinecap="round">
            <path d="M44 50 q5 5 10 0" />
            <path d="M66 50 q5 5 10 0" />
          </g>
        ) : (
          <g className="rilla-eyes" fill="var(--rilla-eye, #3A332D)">
            <ellipse cx="49" cy="50" rx="4.4" ry="5.4" />
            <ellipse cx="71" cy="50" rx="4.4" ry="5.4" />
          </g>
        )}

        {/* 鼻子 + 嘴 */}
        <path d="M56 58 q4 -3 8 0 q-4 4 -8 0 z" fill="var(--rilla-line, #5E554C)" />
        <path d="M60 61 v3 M60 64 q-4 4 -7 1 M60 64 q4 4 7 1" fill="none" stroke="var(--rilla-line, #5E554C)" strokeWidth="1.6" strokeLinecap="round" />

        {/* 腮红（低饱和） */}
        <ellipse cx="40" cy="60" rx="5" ry="3" fill="var(--rilla-blush, #C9A08C)" opacity="0.5" />
        <ellipse cx="80" cy="60" rx="5" ry="3" fill="var(--rilla-blush, #C9A08C)" opacity="0.5" />

        {/* 零食袋（抱在身前） */}
        <g className="rilla-snack">
          <path d="M52 78 q8 -6 16 0 l3 24 q-11 6 -22 0 z" fill="var(--rilla-snack, #D9BE84)" stroke="var(--rilla-line, #5E554C)" strokeWidth="2" strokeLinejoin="round" />
          <path d="M52 78 q8 -5 16 0" fill="none" stroke="var(--rilla-line, #5E554C)" strokeWidth="1.8" />
          <path className="rilla-leaf" d="M60 76 q2 -8 8 -8 q-1 7 -8 8 z" fill="var(--rilla-leaf, #8FA99B)" />
          {/* 袋身小标记（避免文案，抽象为圆点纹理） */}
          <circle cx="60" cy="90" r="4.2" fill="none" stroke="var(--rilla-line, #5E554C)" strokeWidth="1.4" opacity="0.7" />
          <path d="M56 96 h8" stroke="var(--rilla-line, #5E554C)" strokeWidth="1.4" opacity="0.5" strokeLinecap="round" />
        </g>

        {/* 手臂（抱袋 / 递零食） */}
        <path className="rilla-arm rilla-arm-l" d="M40 74 q-6 12 12 18" fill="none" stroke="var(--rilla-line, #5E554C)" strokeWidth="7" strokeLinecap="round" />
        <path className="rilla-arm rilla-arm-r" d="M80 74 q6 12 -12 18" fill="none" stroke="var(--rilla-line, #5E554C)" strokeWidth="7" strokeLinecap="round" />
      </g>

      {/* 状态符号：打盹 z / 完成爱心 / 安抚小arka */}
      {state === 'tired' && (
        <text className="rilla-z" x="92" y="34" fontSize="15" fontWeight="700" fill="var(--rilla-line, #5E554C)">z</text>
      )}
      {state === 'done' && (
        <g className="rilla-heart" fill="var(--rilla-heart, #C98B7A)">
          <path d="M96 34 c-3 -4 -9 -1 -9 4 c0 4 6 7 9 10 c3 -3 9 -6 9 -10 c0 -5 -6 -8 -9 -4 z" />
        </g>
      )}
      {offering && (
        <g className="rilla-spark" fill="var(--rilla-leaf, #8FA99B)">
          <circle cx="30" cy="20" r="2" /><circle cx="94" cy="16" r="2" /><circle cx="20" cy="52" r="1.6" />
        </g>
      )}
      {hidden && <ellipse className="rilla-veil" cx="60" cy="60" rx="52" ry="52" fill="var(--rilla-veil, #F6F4EF)" opacity="0" />}
    </svg>
  );
}

export default memo(RilakkumaSprite);
