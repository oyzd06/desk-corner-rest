/**
 * 桌宠互动逻辑
 *
 * usePetFollow：把「全局光标位置」换算成小熊相对方向（-1..1），
 *   以 rAF 平滑写入 --look-x / --look-y CSS 变量，驱动探身、倾斜与眼神光。
 *   在 Electron 中优先使用主进程广播的全局坐标；浏览器预览时退化为窗口内 mousemove。
 *
 * usePetAction：把「敲键盘 / 点鼠标」变成小熊的模仿动作。
 *   window 模式监听本地键鼠事件，overlay 模式接收主进程转发的输入事件。
 */
import { useEffect, useRef, useState, type RefObject } from 'react';

export type PetAction = 'key' | 'click' | null;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function usePetFollow(ref: RefObject<HTMLElement>, enabled: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;

    let target = { x: 0, y: 0 };
    let cur = { x: 0, y: 0 };
    let raf = 0;
    let off: (() => void) | undefined;

    const pointTo = (screenX: number, screenY: number) => {
      const node = ref.current;
      if (!node) return;
      const r = node.getBoundingClientRect();
      // Electron：全局屏幕坐标 → 窗口内坐标；浏览器：screenX/screenY 恒为 0
      const inWindowX = screenX - (window.screenX || 0);
      const inWindowY = screenY - (window.screenY || 0);
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      // 归一化：距离越远越接近 1，360px 左右达到上限
      target = {
        x: clamp((inWindowX - cx) / 360, -1, 1),
        y: clamp((inWindowY - cy) / 360, -1, 1),
      };
    };

    const api = window.desktopAPI;
    if (api?.onPetCursor) {
      off = api.onPetCursor((p) => {
        // 主进程已换算好窗口内坐标时优先使用；桌宠窗口用屏幕坐标配合 screenX 换算
        if (typeof p.localX === 'number' && typeof p.localY === 'number') {
          const node = ref.current;
          if (!node) return;
          const r = node.getBoundingClientRect();
          target = {
            x: clamp((p.localX - (r.left + r.width / 2)) / 360, -1, 1),
            y: clamp((p.localY - (r.top + r.height / 2)) / 360, -1, 1),
          };
        } else {
          pointTo(p.x, p.y);
        }
      });
    } else {
      // 纯浏览器预览：用窗口内鼠标坐标
      const onMove = (e: MouseEvent) => pointTo(e.clientX, e.clientY);
      window.addEventListener('mousemove', onMove);
      off = () => window.removeEventListener('mousemove', onMove);
    }

    const tick = () => {
      cur.x += (target.x - cur.x) * 0.12;
      cur.y += (target.y - cur.y) * 0.12;
      const node = ref.current;
      if (node) {
        // 预计算好单位，避免依赖 CSS calc 的乘法支持；百分比随容器尺寸自适应
        node.style.setProperty('--body-x', `${(cur.x * 4).toFixed(2)}%`);
        node.style.setProperty('--body-y', `${(cur.y * 2.6).toFixed(2)}%`);
        node.style.setProperty('--tilt', `${(cur.x * 5).toFixed(2)}deg`);
        node.style.setProperty('--eye-x', `${(cur.x * 1.6).toFixed(2)}%`);
        node.style.setProperty('--eye-y', `${(cur.y * 1.1).toFixed(2)}%`);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      off?.();
      const node = ref.current;
      if (node) {
        ['--body-x', '--body-y', '--tilt', '--eye-x', '--eye-y']
          .forEach((k) => node.style.removeProperty(k));
      }
    };
  }, [enabled, ref]);
}

export interface PetPulse {
  kind: PetAction;
  id: number;
}

export function usePetAction(enabled: boolean, mode: 'window' | 'overlay'): PetPulse {
  const [pulse, setPulse] = useState<PetPulse>({ kind: null, id: 0 });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idRef = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    const trigger = (kind: 'key' | 'click') => {
      idRef.current += 1;
      const id = idRef.current;
      setPulse({ kind, id });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        setPulse((p) => (p.id === id ? { kind: null, id } : p));
      }, 260);
    };

    let off: (() => void) | undefined;
    const api = window.desktopAPI;
    if (mode === 'window') {
      const onKey = (e: KeyboardEvent) => {
        // 忽略纯修饰键与自动重复之外的噪声，避免长按刷屏
        if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return;
        trigger('key');
      };
      const onDown = () => trigger('click');
      window.addEventListener('keydown', onKey);
      window.addEventListener('mousedown', onDown);
      off = () => {
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('mousedown', onDown);
      };
    } else if (api?.onPetInput) {
      off = api.onPetInput((kind) => trigger(kind));
    }

    return () => {
      off?.();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [enabled, mode]);

  return pulse;
}
