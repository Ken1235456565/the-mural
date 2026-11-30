import { CanvasTexture, SRGBColorSpace } from 'three';
import { gridSize, tileRoute } from './puzzle.js';

const glyphPaths = {
  water: 'M-17 -6 Q-13 -12 -8 -6 T1 -6 T10 -6 T18 -6 M-17 3 Q-13 -3 -8 3 T1 3 T10 3 T18 3 M-17 12 Q-13 6 -8 12 T1 12 T10 12 T18 12',
  lamp: 'M-18 4 Q-15 15 0 16 Q14 16 18 4 Z M-9 19 H9 M0 1 C-12 -4 1 -14 3 -21 C4 -11 15 -6 0 1 Z',
  bird: 'M-19 9 C-13 8 -8 3 -5 0 L-15 -14 Q-3 -13 3 -4 Q6 -10 13 -8 L20 -5 L13 -2 Q12 8 5 12 Q-2 16 -19 14 Z',
  coffin: 'M-10 -18 H10 L15 -9 L11 18 H-11 L-15 -9 Z M0 -10 V9 M-6 -3 H6',
  portal: 'M-14 17 V-4 A14 14 0 0 1 14 -4 V17 Z M-7 17 V-4 A7 7 0 0 1 7 -4 V17',
};

export const glyphNames = { water: '水波', lamp: '油灯', bird: '飞鸟' };

function canvasTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function pigment(ctx, width, height, base, seed) {
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);
  for (let index = 0; index < 1700; index += 1) {
    ctx.fillStyle = index % 2 === 0 ? '#f5d09712' : '#18101020';
    ctx.fillRect(random() * width, random() * height, 1 + random() * 7, 1 + random() * 3);
  }
}

function drawGlyph(ctx, glyph, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(new Path2D(glyphPaths[glyph]));
  ctx.restore();
}

function track(ctx, points, lit) {
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = '#2b1c17';
  ctx.lineWidth = 23;
  ctx.stroke();
  ctx.strokeStyle = lit ? '#ffda8b' : '#d39853';
  ctx.lineWidth = 13;
  if (lit) {
    ctx.shadowColor = '#ffb751';
    ctx.shadowBlur = 15;
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function seal(ctx, glyph, x, y, radius, lit) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = lit ? '#67411f' : '#3c3028';
  ctx.fill();
  ctx.strokeStyle = lit ? '#ffdb92' : '#c8a574';
  ctx.lineWidth = 3;
  ctx.stroke();
  drawGlyph(ctx, glyph, x, y, radius / 26, lit ? '#fff1c6' : '#e8d0a3');
}

export function tileTexture(tile, lit) {
  return canvasTexture(256, 256, (ctx) => {
    pigment(ctx, 256, 256, lit ? '#735338' : '#5c4737', tile.left * 29);
    ctx.strokeStyle = '#a9865d';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 248, 248);
    ctx.strokeStyle = '#362b26';
    ctx.strokeRect(10, 10, 236, 236);
    track(ctx, tileRoute(tile).map((point) => point.map((axis) => axis * 32)), lit);
    seal(ctx, tile.glyph, 128, 128, 44, lit);
  });
}

export function endTexture(height, isEntry, lit) {
  return canvasTexture(208, 256, (ctx) => {
    pigment(ctx, 208, 256, '#504137', 37);
    ctx.strokeStyle = '#ae8d60';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 200, 248);
    const y = height / gridSize * 256;
    track(ctx, [[103, 128], [145, y], [208, y]].map(([x, y]) => [isEntry ? x : 208 - x, y]), lit);
    seal(ctx, isEntry ? 'coffin' : 'portal', 104, 128, 37, lit);
  });
}

export function buttonTexture(glyph) {
  return canvasTexture(192, 192, (ctx) => {
    pigment(ctx, 192, 192, '#38332d', 81);
    seal(ctx, glyph, 96, 96, 71, false);
  });
}

export function stoneTexture() {
  return canvasTexture(512, 256, (ctx) => {
    pigment(ctx, 512, 256, '#858178', 92);
    ctx.strokeStyle = '#3e3b39';
    ctx.lineWidth = 5;
    ctx.strokeRect(0, 0, 512, 256);
    ctx.strokeStyle = '#aaa49a';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, 502, 246);
  });
}
