#!/usr/bin/env python3
"""把 AI 生成的立体小熊图抠成透明背景 PNG，供桌面精灵使用。

用法：
  python scripts/process-bear-image.py <输入图> <输出图>

算法：
  1) GrabCut 以中央矩形初始化，自动把白底（含淡水印）判为背景；
  2) 形态学清理 + 最大连通域保留（只留小熊本体）；
  3) 边缘轻微羽化 + 高斯模糊 alpha，避免锯齿；
  4) 裁到 alpha 包围盒并补齐成正方形，留出呼吸/点头动效所需边距。
"""
import sys
import cv2
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
# 用字节流读取，兼容中文路径
img = cv2.imdecode(np.fromfile(src, dtype=np.uint8), cv2.IMREAD_COLOR)
if img is None:
    raise SystemExit(f"cannot read: {src}")
h, w = img.shape[:2]

# --- 1) GrabCut：中央矩形为前景概率区，四周为背景 ---
mask = np.zeros((h, w), np.uint8)
bgd = np.zeros((1, 65), np.float64)
fgd = np.zeros((1, 65), np.float64)
rect = (int(w*0.045), int(h*0.02), int(w*0.91), int(h*0.96))
cv2.grabCut(img, mask, rect, bgd, fgd, 6, cv2.GC_INIT_WITH_RECT)
fg = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)

# --- 2) 只保留最大连通域（去掉背景上残留的水印碎块） ---
n, labels, stats, _ = cv2.connectedComponentsWithStats(fg, 8)
if n > 1:
    largest = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
    fg = np.where(labels == largest, 255, 0).astype(np.uint8)

# --- 3) 消除白边：腐蚀 2px 把边缘残留的浅色背景吃掉 ---
kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
fg = cv2.erode(fg, kernel, iterations=1)

# 填内部小孔 + 去掉孤立小碎块（如脸颊旁的白色高光残块）
ff = fg.copy()
contours, _ = cv2.findContours(fg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
cv2.drawContours(ff, contours, -1, 255, thickness=cv2.FILLED)
# 保留最大连通域，清掉其余碎块
n, labels, stats, _ = cv2.connectedComponentsWithStats(ff, 8)
if n > 1:
    largest = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
    ff = np.where(labels == largest, 255, 0).astype(np.uint8)
fg = ff

# 羽化 alpha（轻微平滑，避免锯齿）
alpha = cv2.GaussianBlur(fg, (0, 0), 1.0)

# --- 4) 裁到包围盒 + 补正方形 + 留边距 ---
ys, xs = np.where(alpha > 12)
x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
pad = int(max(x1-x0, y1-y0) * 0.06)
x0, y0 = max(0, x0-pad), max(0, y0-pad)
x1, y1 = min(w, x1+pad), min(h, y1+pad)
crop = img[y0:y1, x0:x1]
acrop = alpha[y0:y1, x0:x1]

ch, cw = acrop.shape
side = max(ch, cw)
canvas = np.zeros((side, side, 3), np.uint8)
acanvas = np.zeros((side, side), np.uint8)
ox, oy = (side-cw)//2, (side-ch)//2
canvas[oy:oy+ch, ox:ox+cw] = crop
acanvas[oy:oy+ch, ox:ox+cw] = acrop

# 输出 1024 方图（透明背景）
canvas = cv2.resize(canvas, (1024, 1024), interpolation=cv2.INTER_AREA)
acanvas = cv2.resize(acanvas, (1024, 1024), interpolation=cv2.INTER_AREA)
bgra = cv2.cvtColor(canvas, cv2.COLOR_BGR2BGRA)
bgra[:, :, 3] = acanvas
cv2.imencode('.png', bgra)[1].tofile(dst)
print(f"saved {dst}  size={bgra.shape[1]}x{bgra.shape[0]}  opaque_ratio={(acanvas>128).mean():.3f}")
