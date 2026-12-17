import * as THREE from 'three';
import { tileToGrid } from '../game/boardData';
import type { GameMode, MapTheme, WildCard } from '../game/types';
import { MAP_THEME_PRESETS } from './mapThemes';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 18, 28, 0.55)');
  grad.addColorStop(0.55, 'rgba(10, 18, 28, 0.25)');
  grad.addColorStop(1, 'rgba(10, 18, 28, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTileTexture(args: {
  tileNumber: number;
  baseColor: string;
  accentColor: string;
  isWild: boolean;
  isStart: boolean;
  isFinish: boolean;
  maxAnisotropy: number;
}): THREE.CanvasTexture {
  const { tileNumber, baseColor, accentColor, isWild, isStart, isFinish, maxAnisotropy } = args;
  const [canvas, ctx] = makeCanvas(256, 256);

  // Warm base fill
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle recessed inner bevel
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 240);

  ctx.strokeStyle = 'rgba(15,23,42,0.12)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 252);

  if (isFinish) {
    // Golden checkered finish glow
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#FDE047');
    grad.addColorStop(0.5, '#F59E0B');
    grad.addColorStop(1, '#FBBF24');
    ctx.fillStyle = grad;
    ctx.fillRect(10, 10, 236, 236);

    ctx.fillStyle = '#78350F';
    ctx.font = '800 74px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('100', 128, 118);

    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('FINISH', 128, 184);
  } else if (isStart) {
    ctx.fillStyle = '#065F46';
    ctx.font = '800 72px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1', 128, 112);

    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('START', 128, 182);
  } else if (isWild) {
    // Mystic star burst on Wild tiles
    ctx.save();
    ctx.translate(128, 138);
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? 74 : 34;
      const a = (i * Math.PI) / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = accentColor;
    ctx.font = '800 44px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(String(tileNumber), 22, 20);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 76px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 128, 145);

    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('WILD', 128, 218);
  } else {
    ctx.fillStyle = accentColor;
    ctx.font = '800 78px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(tileNumber), 128, 132);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createBoardAtlasTexture(args: {
  mode: GameMode;
  wildTiles: number[];
  tilePalette: Array<{ bg: string; text: string }>;
  maxAnisotropy: number;
}): THREE.CanvasTexture {
  const { mode, wildTiles, tilePalette, maxAnisotropy } = args;
  const size = 1600;
  const cell = size / 10; // 160px per tile
  const [canvas, ctx] = makeCanvas(size, size);
  const wildSet = new Set(mode === 'classic' ? [] : wildTiles);

  for (let tile = 1; tile <= 100; tile++) {
    const { row, col } = tileToGrid(tile);
    // row 9 (tiles 91..100) sits at top of canvas (y = 0); row 0 (1..10) at bottom (y = 9*cell)
    const x = col * cell;
    const y = (9 - row) * cell;
    const isWild = wildSet.has(tile);
    const isStart = tile === 1;
    const isFinish = tile === 100;
    const swatch = tilePalette[(row * 3 + col) % tilePalette.length];

    ctx.fillStyle = isWild ? '#7C3AED' : isStart ? '#A7F3D0' : swatch.bg;
    ctx.fillRect(x, y, cell, cell);

    // Inner bevel & tile divider
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = 6;
    ctx.strokeRect(x + 5, y + 5, cell - 10, cell - 10);

    ctx.strokeStyle = 'rgba(15,23,42,0.16)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 1.5, y + 1.5, cell - 3, cell - 3);

    const cx = x + cell * 0.5;
    const cy = y + cell * 0.5;

    if (isFinish) {
      const grad = ctx.createLinearGradient(x, y, x + cell, y + cell);
      grad.addColorStop(0, '#FDE047');
      grad.addColorStop(0.5, '#F59E0B');
      grad.addColorStop(1, '#FBBF24');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 6, y + 6, cell - 12, cell - 12);

      ctx.fillStyle = '#78350F';
      ctx.font = '800 46px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('100', cx, cy - 10);

      ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('FINISH', cx, cy + 32);
    } else if (isStart) {
      ctx.fillStyle = '#065F46';
      ctx.font = '800 46px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('1', cx, cy - 12);

      ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('START', cx, cy + 32);
    } else if (isWild) {
      ctx.save();
      ctx.translate(cx, cy + 8);
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 46 : 21;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#FDE047';
      ctx.font = '800 28px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(String(tile), x + 12, y + 12);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 48px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', cx, cy + 10);

      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('WILD', cx, y + cell - 20);
    } else {
      ctx.fillStyle = swatch.text;
      ctx.font = '800 48px "Bricolage Grotesque", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(tile), cx, cy + 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWoodTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const [canvas, ctx] = makeCanvas(256, 256);
  const [bumpCanvas, bumpCtx] = makeCanvas(256, 256);

  ctx.fillStyle = '#7C4A27';
  ctx.fillRect(0, 0, 256, 256);
  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * 256;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(55, 30, 14, 0.35)' : 'rgba(166, 108, 62, 0.25)';
    ctx.lineWidth = 2 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + Math.sin(i) * 8, 170, y - Math.cos(i) * 8, 256, y);
    ctx.stroke();

    bumpCtx.strokeStyle = i % 2 === 0 ? '#555555' : '#aaaaaa';
    bumpCtx.lineWidth = 2;
    bumpCtx.beginPath();
    bumpCtx.moveTo(0, y);
    bumpCtx.bezierCurveTo(85, y + Math.sin(i) * 8, 170, y - Math.cos(i) * 8, 256, y);
    bumpCtx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

export function createSnakeScaleTexture(
  primaryColor: string,
  stripeColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = primaryColor;
  ctx.fillRect(0, 0, 256, 128);

  // Sleek venomous viper chevron-diamond markings
  ctx.fillStyle = stripeColor;
  for (let x = 0; x < 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x + 32, 4);
    ctx.lineTo(x + 56, 64);
    ctx.lineTo(x + 32, 124);
    ctx.lineTo(x + 8, 64);
    ctx.closePath();
    ctx.fill();
  }
  // Dark dorsal spine stripe
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.fillRect(0, 58, 256, 12);

  // Subtle overlapping scale highlights
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let x = 0; x < 256; x += 20) {
    for (let y = 0; y < 128; y += 18) {
      ctx.beginPath();
      ctx.arc(x + ((y / 18) % 2) * 10, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createDiceFaceTexture(value: number, maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle recessed border
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 236);

  const pipPositions: Record<number, Array<[number, number]>> = {
    1: [[128, 128]],
    2: [
      [72, 72],
      [184, 184],
    ],
    3: [
      [72, 72],
      [128, 128],
      [184, 184],
    ],
    4: [
      [72, 72],
      [184, 72],
      [72, 184],
      [184, 184],
    ],
    5: [
      [72, 72],
      [184, 72],
      [128, 128],
      [72, 184],
      [184, 184],
    ],
    6: [
      [72, 64],
      [184, 64],
      [72, 128],
      [184, 128],
      [72, 192],
      [184, 192],
    ],
  };

  const pips = pipPositions[value] ?? pipPositions[1];
  for (const [px, py] of pips) {
    ctx.fillStyle = value === 1 ? '#E11D48' : '#0F172A';
    ctx.beginPath();
    ctx.arc(px, py, value === 1 ? 30 : 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(px - 5, py - 5, value === 1 ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWildCardBackTexture(
  style: 'sunburst' | 'serpent' | 'prism',
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 384);

  if (style === 'sunburst') {
    const grad = ctx.createLinearGradient(0, 0, 256, 384);
    grad.addColorStop(0, '#1E1B4B');
    grad.addColorStop(1, '#312E81');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 384);

    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 228, 356);

    ctx.save();
    ctx.translate(128, 192);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.fillRect(-6, -120, 12, 240);
    }
    ctx.restore();

    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(128, 192, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1E1B4B';
    ctx.font = '800 54px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 128, 194);
  } else if (style === 'serpent') {
    const grad = ctx.createLinearGradient(0, 0, 256, 384);
    grad.addColorStop(0, '#064E3B');
    grad.addColorStop(1, '#0F172A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 384);

    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 228, 356);

    // Coiled geometric rings
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(128, 192, 82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 192, 54, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#A7F3D0';
    ctx.font = '800 60px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 128, 194);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 256, 384);
    grad.addColorStop(0, '#4C1D95');
    grad.addColorStop(1, '#1E293B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 384);

    ctx.strokeStyle = '#F472B6';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 228, 356);

    ctx.strokeStyle = 'rgba(244, 114, 182, 0.38)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(128, 54);
    ctx.lineTo(206, 192);
    ctx.lineTo(128, 330);
    ctx.lineTo(50, 192);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#FBCFE8';
    ctx.font = '800 60px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 128, 194);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WILD CARD', 128, 334);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWildCardFrontTexture(
  card: WildCard,
  blockedByShield: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(384, 576);
  const isGood = card.polarity === 'good';

  const grad = ctx.createLinearGradient(0, 0, 0, 576);
  if (blockedByShield) {
    grad.addColorStop(0, '#FEF3C7');
    grad.addColorStop(1, '#F59E0B');
  } else if (isGood) {
    grad.addColorStop(0, '#065F46');
    grad.addColorStop(1, '#047857');
  } else {
    grad.addColorStop(0, '#7F1D1D');
    grad.addColorStop(1, '#18181B');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 384, 576);

  ctx.strokeStyle = blockedByShield ? '#FFFFFF' : isGood ? '#FDE047' : '#F87171';
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, 348, 540);

  // Header badge
  ctx.fillStyle = blockedByShield ? '#78350F' : isGood ? '#FDE047' : '#EF4444';
  ctx.fillRect(46, 48, 292, 58);
  ctx.fillStyle = blockedByShield ? '#FFFFFF' : isGood ? '#064E3B' : '#FFFFFF';
  ctx.font = '800 30px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(blockedByShield ? 'SHIELDED!' : card.badgeText, 192, 78);

  // Card Title
  ctx.fillStyle = blockedByShield ? '#451A03' : '#FFFFFF';
  ctx.font = '800 42px "Bricolage Grotesque", sans-serif';
  const words = card.name.split(' ');
  if (words.length <= 2) {
    ctx.fillText(card.name, 192, 198);
  } else {
    ctx.fillText(words.slice(0, 2).join(' '), 192, 178);
    ctx.fillText(words.slice(2).join(' '), 192, 226);
  }

  // Wrapped description
  ctx.fillStyle = blockedByShield ? '#78350F' : 'rgba(255,255,255,0.94)';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  const text = blockedByShield ? 'Golden Shield blocked this curse!' : card.description;
  const descWords = text.split(' ');
  let line = '';
  let y = 312;
  for (const w of descWords) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 304) {
      ctx.fillText(line, 192, y);
      line = w;
      y += 40;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 192, y);

  ctx.fillStyle = blockedByShield ? '#451A03' : isGood ? '#A7F3D0' : '#FCA5A5';
  ctx.font = '800 25px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(isGood ? 'GOOD WILD CARD' : 'BAD WILD CARD', 192, 514);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSkyDomeTexture(theme: MapTheme = 'summer'): THREE.CanvasTexture {
  const cfg = MAP_THEME_PRESETS[theme];
  const [canvas, ctx] = makeCanvas(64, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, cfg.skyStops[0]);
  grad.addColorStop(0.32, cfg.skyStops[1]);
  grad.addColorStop(0.56, cfg.skyStops[2]);
  grad.addColorStop(0.72, cfg.skyStops[3]);
  grad.addColorStop(1.0, cfg.skyStops[4]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createOceanTexture(
  maxAnisotropy: number,
  theme: MapTheme = 'summer'
): THREE.CanvasTexture {
  const cfg = MAP_THEME_PRESETS[theme];
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = cfg.oceanBase;
  ctx.fillRect(0, 0, 256, 256);

  // Shimmering water mottling & wave crests
  for (let i = 0; i < 65; i++) {
    const x = (i * 53) % 256;
    const y = (i * 89) % 256;
    ctx.fillStyle = i % 2 === 0 ? cfg.oceanCrestA : cfg.oceanCrestB;
    ctx.beginPath();
    ctx.ellipse(x, y, 28 + (i % 16), 9 + (i % 6), 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.22)';
  ctx.lineWidth = 2;
  for (let y = 12; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(64, y - 6, 192, y + 6, 256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

