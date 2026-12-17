/**
 * 独立桌宠悬浮窗内容
 *
 * 由主进程的透明置顶、鼠标穿透 BrowserWindow 加载（index.html#pet）。
 * 窗口本身由 screen.getCursorScreenPoint() 平滑驱动跟随光标，
 * 这里的小熊再叠加「探身 / 眼神光 / 模仿敲击」等互动细节。
 */
import { useEffect } from 'react';
import RilakkumaSprite from './RilakkumaSprite';

export default function PetOverlay() {
  useEffect(() => {
    document.documentElement.classList.add('pet-mode');
    return () => document.documentElement.classList.remove('pet-mode');
  }, []);

  return (
    <div className="pet-overlay">
      <RilakkumaSprite state="calm" size={138} interactive mode="overlay" />
    </div>
  );
}
