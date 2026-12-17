/**
 * 生成应用图标（纯 Node 实现，无外部依赖）
 * 输出：build/icon.png (256x256) 与 build/icon.ico (内嵌 PNG)
 * 运行：node scripts/generate-icon.js
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const SIZE = 256;
const OUT_DIR = path.resolve(__dirname, '..', 'build');

function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
function mix(c1, c2, t) { return c1.map((v, i) => Math.round(v + (c2[i] - v) * t)); }

// 圆角矩形距离场
function roundedRectSDF(x, y, w, h, r) {
  const dx = Math.abs(x - w / 2) - (w / 2 - r);
  const dy = Math.abs(y - h / 2) - (h / 2 - r);
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

function pixel(x, y) {
  // 背景渐变：莫兰迪鼠尾草绿 -> 暖褐
  const bg1 = [143, 168, 156];
  const bg2 = [183, 169, 154];
  const t = (x + y) / (SIZE * 2);
  let rgb = mix(bg1, bg2, t);
  let alpha = 255;

  // 圆角外形
  const d = roundedRectSDF(x, y, SIZE, SIZE, 58);
  if (d > 0) return [0, 0, 0, 0];
  if (d > -1.5) alpha = Math.round(255 * clamp(-d / 1.5, 0, 1));

  const cx = SIZE / 2;
  const cy = SIZE / 2;

  // 内侧浅色圆盘（象征小憩的月亮/茶杯）
  const dr = Math.hypot(x - cx + 8, y - cy - 6);
  if (dr < 74) {
    const disc = [250, 247, 241];
    const edge = clamp((74 - dr) / 3, 0, 1);
    rgb = mix(rgb, disc, edge);
  }

  // 叶片形缺口（小憩的绿意）
  const leafDx = (x - (cx + 26)) / 34;
  const leafDy = (y - (cy - 30)) / 16;
  const rot = leafDx * 0.7 - leafDy * 0.7;
  const rot2 = leafDx * 0.7 + leafDy * 0.7;
  const leaf = rot * rot / 1 + rot2 * rot2 / 0.5;
  if (leaf < 1 && dr < 74) {
    rgb = mix(rgb, [111, 139, 126], clamp((1 - leaf) * 1.5, 0, 1));
  }

  // 高光
  const hl = Math.hypot(x - 76, y - 66);
  if (hl < 60) rgb = mix(rgb, [255, 255, 255], clamp((60 - hl) / 60, 0, 1) * 0.12);

  return [rgb[0], rgb[1], rgb[2], alpha];
}

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1));
  }
  return (~c) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function buildPNG() {
  const raw = Buffer.alloc(SIZE * (1 + SIZE * 4));
  for (let y = 0; y < SIZE; y++) {
    const rowStart = y * (1 + SIZE * 4);
    raw[rowStart] = 0; // filter: none
    for (let x = 0; x < SIZE; x++) {
      const p = pixel(x, y);
      const off = rowStart + 1 + x * 4;
      raw[off] = p[0]; raw[off + 1] = p[1]; raw[off + 2] = p[2]; raw[off + 3] = p[3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function buildICO(png) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
  const entry = Buffer.alloc(16);
  entry[0] = 0; entry[1] = 0; entry[2] = 0; entry[3] = 0;
  entry.writeUInt16LE(1, 4); entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(png.length, 8); entry.writeUInt32LE(22, 12);
  return Buffer.concat([header, entry, png]);
}

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
const png = buildPNG();
fs.writeFileSync(path.join(OUT_DIR, 'icon.png'), png);
fs.writeFileSync(path.join(OUT_DIR, 'icon.ico'), buildICO(png));
console.log('generated build/icon.png and build/icon.ico');
