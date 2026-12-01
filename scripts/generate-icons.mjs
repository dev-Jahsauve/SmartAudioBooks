import zlib from 'zlib';
import fs from 'fs';

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0;
    rgba.copy(raw, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

const BG = [41, 122, 116];
const WHITE = [255, 255, 255];
const GOLD = [205, 170, 110];

function inRoundedRect(x, y, size, radius) {
  if (x < 0 || y < 0 || x > size || y > size) return false;
  const cx = Math.min(Math.max(x, radius), size - radius);
  const cy = Math.min(Math.max(y, radius), size - radius);
  return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2;
}

function coverage(px, py, size, maskable, radius) {
  let hits = 0;
  for (const dx of [0.25, 0.75]) {
    for (const dy of [0.25, 0.75]) {
      if (maskable || inRoundedRect(px + dx, py + dy, size, radius)) hits++;
    }
  }
  return hits / 4;
}

function drawIcon(size, maskable) {
  const radius = maskable ? 0 : size * 0.22;
  const buf = Buffer.alloc(size * size * 4);

  const scale = maskable ? 0.62 : 1;
  const barW = size * 0.075 * scale;
  const gap = size * 0.06 * scale;
  const heights = [0.42, 0.58, 0.42].map((h) => h * size * scale);
  const cy = size * (maskable ? 0.5 : 0.46);
  const barXs = [-gap - barW * 1.5, -barW / 2, gap + barW * 0.5].map((o) => size / 2 + o);
  const dotR = size * 0.032 * scale;
  const dotY = size * (maskable ? 0.66 : 0.74);

  const inBar = (x, y) => {
    for (let i = 0; i < 3; i++) {
      const h = heights[i];
      if (x >= barXs[i] && x <= barXs[i] + barW && y >= cy - h / 2 && y <= cy + h / 2) return true;
    }
    return false;
  };
  const inDot = (x, y) => (x - size / 2) ** 2 + (y - dotY) ** 2 <= dotR ** 2;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const cov = coverage(px, py, size, maskable, radius);
      const idx = (py * size + px) * 4;
      let color = null;
      const sx = px + 0.5;
      const sy = py + 0.5;
      if (inDot(sx, sy)) color = GOLD;
      else if (inBar(sx, sy)) color = WHITE;
      if (!cov) continue;
      const base = color || BG;
      buf[idx] = base[0];
      buf[idx + 1] = base[1];
      buf[idx + 2] = base[2];
      buf[idx + 3] = Math.round(cov * 255);
    }
  }
  return encodePng(size, size, buf);
}

const out = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true],
  ['icon-180.png', 180, false]
];
for (const [name, size, maskable] of out) {
  fs.writeFileSync(`public/${name}`, drawIcon(size, maskable));
  console.log('wrote public/' + name);
}
