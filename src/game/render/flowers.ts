import { FIELDS } from '../catalog';
import { THEME } from '../theme';
import type { FlowerStyle, PollenColor } from '../types';
import type { FlowerEntity } from './types';

function drawBlossomShape(
  sctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  style: FlowerStyle,
  pal: { petal: string; highlight: string; shade: string; core: string; coreShine: string },
  special?: 'golden' | 'rich' | 'buff',
  isWilted = false,
) {
  const coreColor = isWilted
    ? pal.core
    : special === 'rich'
      ? THEME.flowers.specialCores.rich
      : special === 'buff'
        ? THEME.flowers.specialCores.buff
        : pal.core;

  // Soft plastic underside shade for subtle 2.5D depth (no dark outlines)
  if (style === 'mushroom') {
    sctx.fillStyle = pal.shade;
    sctx.beginPath();
    sctx.ellipse(cx, cy + 2, radius * 0.92, radius * 0.56, 0, 0, Math.PI * 2);
    sctx.fill();

    const grad = sctx.createRadialGradient(
      cx - radius * 0.25,
      cy - radius * 0.35,
      radius * 0.1,
      cx,
      cy,
      radius,
    );
    grad.addColorStop(0, pal.highlight);
    grad.addColorStop(0.55, pal.petal);
    grad.addColorStop(1, pal.shade);
    sctx.fillStyle = grad;
    sctx.beginPath();
    sctx.ellipse(cx, cy - 1, radius * 0.94, radius * 0.68, 0, Math.PI, 0);
    sctx.quadraticCurveTo(cx + radius * 0.94, cy + 4, cx, cy + 4);
    sctx.quadraticCurveTo(cx - radius * 0.94, cy + 4, cx - radius * 0.94, cy - 1);
    sctx.closePath();
    sctx.fill();

    sctx.fillStyle = isWilted
      ? pal.highlight
      : pal.petal === '#FFFFFF'
        ? THEME.flowers.specialCores.mushroomDotOnWhite
        : THEME.flowers.specialCores.mushroomDotDefault;
    sctx.beginPath();
    sctx.arc(cx - radius * 0.38, cy - 2.2, radius * 0.19, 0, Math.PI * 2);
    sctx.arc(cx + radius * 0.36, cy - 3.2, radius * 0.17, 0, Math.PI * 2);
    sctx.arc(cx, cy - 5.2, radius * 0.16, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (style === 'sunflower') {
    // Sunny yellow outer halo petals + distinct brown seed disc
    const outerColor = isWilted ? pal.petal : pal.petal === '#FFFFFF' ? '#FDE047' : pal.petal;
    const outerShade = isWilted ? pal.shade : pal.petal === '#FFFFFF' ? '#F59E0B' : pal.shade;
    for (let p = 0; p < 8; p++) {
      const ang = (p / 8) * Math.PI * 2;
      const px = cx + Math.cos(ang) * radius * 0.62;
      const py = cy + Math.sin(ang) * radius * 0.5;
      sctx.fillStyle = outerShade;
      sctx.beginPath();
      sctx.arc(px, py + 1.4, radius * 0.36, 0, Math.PI * 2);
      sctx.fill();

      sctx.fillStyle = outerColor;
      sctx.beginPath();
      sctx.arc(px, py, radius * 0.35, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.fillStyle = isWilted ? pal.core : THEME.flowers.specialCores.sunflower;
    sctx.beginPath();
    sctx.ellipse(cx, cy, radius * 0.48, radius * 0.38, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.fillStyle = isWilted ? pal.coreShine : 'rgba(255, 255, 255, 0.22)';
    sctx.beginPath();
    sctx.ellipse(cx - radius * 0.12, cy - radius * 0.1, radius * 0.18, radius * 0.12, 0, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (style === 'clover') {
    for (let p = 0; p < 3; p++) {
      const ang = (p / 3) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(ang) * radius * 0.44;
      const py = cy + Math.sin(ang) * radius * 0.37;
      sctx.fillStyle = pal.shade;
      sctx.beginPath();
      sctx.arc(px, py + 1.5, radius * 0.44, 0, Math.PI * 2);
      sctx.fill();

      sctx.fillStyle = pal.petal;
      sctx.beginPath();
      sctx.arc(px, py, radius * 0.43, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.fillStyle = coreColor;
    sctx.beginPath();
    sctx.arc(cx, cy, radius * 0.27, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (style === 'spider' || style === 'mountain_top') {
    sctx.fillStyle = pal.shade;
    sctx.beginPath();
    for (let p = 0; p < 12; p++) {
      const ang = (p / 12) * Math.PI * 2 - Math.PI / 2;
      const r = p % 2 === 0 ? radius * 0.98 : radius * 0.42;
      const px = cx + Math.cos(ang) * r;
      const py = cy + 1.6 + Math.sin(ang) * r * 0.84;
      if (p === 0) sctx.moveTo(px, py);
      else sctx.lineTo(px, py);
    }
    sctx.closePath();
    sctx.fill();

    sctx.fillStyle = pal.petal;
    sctx.beginPath();
    for (let p = 0; p < 12; p++) {
      const ang = (p / 12) * Math.PI * 2 - Math.PI / 2;
      const r = p % 2 === 0 ? radius * 0.96 : radius * 0.42;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r * 0.84;
      if (p === 0) sctx.moveTo(px, py);
      else sctx.lineTo(px, py);
    }
    sctx.closePath();
    sctx.fill();

    sctx.fillStyle = coreColor;
    sctx.beginPath();
    sctx.arc(cx, cy, radius * 0.28, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (style === 'rose' || style === 'strawberry') {
    sctx.fillStyle = pal.shade;
    sctx.beginPath();
    sctx.ellipse(cx, cy + 1.4, radius * 0.9, radius * 0.74, 0, 0, Math.PI * 2);
    sctx.fill();

    sctx.fillStyle = pal.petal;
    sctx.beginPath();
    sctx.ellipse(cx, cy - 0.5, radius * 0.86, radius * 0.7, 0, 0, Math.PI * 2);
    sctx.fill();

    sctx.fillStyle = pal.highlight;
    sctx.beginPath();
    sctx.ellipse(cx, cy - 1.5, radius * 0.56, radius * 0.44, 0, 0, Math.PI * 2);
    sctx.fill();

    sctx.fillStyle = coreColor;
    sctx.beginPath();
    sctx.arc(cx, cy - 1, radius * 0.24, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (style === 'bamboo' || style === 'pine_tree') {
    for (const [dx, dy] of [
      [-radius * 0.42, 1.2],
      [radius * 0.42, 1.2],
      [0, -radius * 0.44],
    ] as const) {
      sctx.fillStyle = pal.shade;
      sctx.beginPath();
      sctx.ellipse(cx + dx, cy + dy + 1.5, radius * 0.42, radius * 0.34, 0, 0, Math.PI * 2);
      sctx.fill();

      sctx.fillStyle = pal.petal;
      sctx.beginPath();
      sctx.ellipse(cx + dx, cy + dy, radius * 0.42, radius * 0.34, 0, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.fillStyle = coreColor;
    sctx.beginPath();
    sctx.arc(cx, cy - 0.8, radius * 0.26, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (style === 'pumpkin' || style === 'pineapple') {
    for (let p = 0; p < 6; p++) {
      const ang = (p / 6) * Math.PI * 2;
      const px = cx + Math.cos(ang) * radius * 0.48;
      const py = cy + Math.sin(ang) * radius * 0.4;
      sctx.fillStyle = pal.shade;
      sctx.beginPath();
      sctx.ellipse(px, py + 1.5, radius * 0.42, radius * 0.32, ang, 0, Math.PI * 2);
      sctx.fill();

      sctx.fillStyle = pal.petal;
      sctx.beginPath();
      sctx.ellipse(px, py, radius * 0.42, radius * 0.32, ang, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.fillStyle = isWilted
      ? pal.core
      : style === 'pumpkin'
        ? THEME.flowers.specialCores.pumpkin
        : THEME.flowers.specialCores.pineapple;
    sctx.beginPath();
    sctx.ellipse(cx, cy, radius * 0.4, radius * 0.32, 0, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (style === 'cactus') {
    sctx.fillStyle = pal.shade;
    sctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const ang = (p / 10) * Math.PI * 2 - Math.PI / 2;
      const r = p % 2 === 0 ? radius * 0.96 : radius * 0.52;
      const px = cx + Math.cos(ang) * r;
      const py = cy + 1.5 + Math.sin(ang) * r * 0.82;
      if (p === 0) sctx.moveTo(px, py);
      else sctx.lineTo(px, py);
    }
    sctx.closePath();
    sctx.fill();

    sctx.fillStyle = pal.petal;
    sctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const ang = (p / 10) * Math.PI * 2 - Math.PI / 2;
      const r = p % 2 === 0 ? radius * 0.94 : radius * 0.52;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r * 0.82;
      if (p === 0) sctx.moveTo(px, py);
      else sctx.lineTo(px, py);
    }
    sctx.closePath();
    sctx.fill();

    sctx.fillStyle = isWilted ? pal.core : THEME.flowers.specialCores.cactus;
    sctx.beginPath();
    sctx.arc(cx, cy, radius * 0.3, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (style === 'coconut') {
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(ang) * radius * 0.52;
      const py = cy + Math.sin(ang) * radius * 0.42;
      sctx.fillStyle = pal.shade;
      sctx.beginPath();
      sctx.ellipse(px, py + 1.4, radius * 0.48, radius * 0.24, ang, 0, Math.PI * 2);
      sctx.fill();

      sctx.fillStyle = pal.petal;
      sctx.beginPath();
      sctx.ellipse(px, py, radius * 0.48, radius * 0.24, ang, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.fillStyle = isWilted ? pal.core : THEME.flowers.specialCores.coconut;
    sctx.beginPath();
    sctx.arc(cx, cy, radius * 0.3, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (style === 'pepper') {
    for (const [dx, dy] of [
      [-radius * 0.42, 0.8],
      [radius * 0.42, 0.8],
      [0, -radius * 0.42],
      [0, radius * 0.42],
    ] as const) {
      sctx.fillStyle = pal.shade;
      sctx.beginPath();
      sctx.ellipse(cx + dx, cy + dy + 1.4, radius * 0.4, radius * 0.3, 0, 0, Math.PI * 2);
      sctx.fill();

      sctx.fillStyle = pal.petal;
      sctx.beginPath();
      sctx.ellipse(cx + dx, cy + dy, radius * 0.4, radius * 0.3, 0, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.fillStyle = isWilted ? pal.core : THEME.flowers.specialCores.pepper;
    sctx.beginPath();
    sctx.ellipse(cx, cy, radius * 0.32, radius * 0.28, 0, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  // Smooth rounded plastic petals (dandelion, blue_flower, stump)
  const petals = style === 'dandelion' ? 7 : 5;
  const pDist = radius * 0.52;
  const pRad = style === 'dandelion' ? radius * 0.37 : radius * 0.45;
  for (let p = 0; p < petals; p++) {
    const ang = (p / petals) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(ang) * pDist;
    const py = cy + Math.sin(ang) * pDist * 0.78;
    sctx.fillStyle = pal.shade;
    sctx.beginPath();
    sctx.ellipse(px, py + 1.5, pRad, pRad * 0.82, ang, 0, Math.PI * 2);
    sctx.fill();

    sctx.fillStyle = pal.petal;
    sctx.beginPath();
    sctx.ellipse(px, py, pRad, pRad * 0.82, ang, 0, Math.PI * 2);
    sctx.fill();
  }
  sctx.fillStyle = coreColor;
  sctx.beginPath();
  sctx.ellipse(cx, cy, radius * 0.34, radius * 0.28, 0, 0, Math.PI * 2);
  sctx.fill();
  sctx.fillStyle = pal.coreShine;
  sctx.beginPath();
  sctx.ellipse(cx - radius * 0.08, cy - radius * 0.07, radius * 0.14, radius * 0.1, 0, 0, Math.PI * 2);
  sctx.fill();
}

function createFlowerStamp(
  style: FlowerStyle,
  pColor: PollenColor,
  tier: number,
  special?: 'golden' | 'rich' | 'buff',
  isWilted = false,
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = THEME.scales.flowerStampWidth;
  c.height = THEME.scales.flowerStampHeight;
  const sctx = c.getContext('2d');
  if (!sctx) return c;

  if (isWilted) {
    sctx.globalAlpha = 0.72;
  }

  const pal = isWilted
    ? THEME.flowers.wiltedPalette
    : special === 'golden'
      ? THEME.flowers.palettes.golden
      : THEME.flowers.palettes[pColor];

  const cx = c.width * 0.5;
  const cy = c.height * 0.54;

  // Soft stem stub for taller flowers, zero dark outlines
  sctx.fillStyle = isWilted ? '#94A3B8' : '#22C55E';
  sctx.beginPath();
  sctx.roundRect(cx - 2, cy - 2, 4, 11, 2);
  sctx.fill();

  if (tier === 0) {
    drawBlossomShape(sctx, cx, cy, 10.6, style, pal, special, isWilted);
  } else if (tier === 1) {
    drawBlossomShape(sctx, cx - 4, cy + 2, 8.8, style, pal, special, isWilted);
    drawBlossomShape(sctx, cx + 3.8, cy - 4, 9.6, style, pal, special, isWilted);
  } else {
    drawBlossomShape(sctx, cx - 6, cy + 2.5, 8.0, style, pal, special, isWilted);
    drawBlossomShape(sctx, cx + 6, cy + 2.5, 8.0, style, pal, special, isWilted);
    drawBlossomShape(sctx, cx, cy - 5.5, 10.6, style, pal, special, isWilted);
  }

  if (special && !isWilted) {
    sctx.fillStyle = THEME.flowers.sparkles[special];
    sctx.beginPath();
    sctx.arc(6.5, 7.5, 2.2, 0, Math.PI * 2);
    sctx.arc(36.5, 9.5, 1.8, 0, Math.PI * 2);
    sctx.fill();
  }

  return c;
}

export function buildFlowerSpriteCache(): Map<string, HTMLCanvasElement> {
  const cache = new Map<string, HTMLCanvasElement>();
  if (typeof document === 'undefined') return cache;

  const colors: PollenColor[] = ['white', 'blue', 'red'];
  const styles = new Set(FIELDS.map((f) => f.flowerStyle));

  for (const style of styles) {
    for (let k = 0; k < 3; k++) {
      cache.set(`wilted_${style}_k${k}`, createFlowerStamp(style, 'white', k, undefined, true));
      for (const c of colors) {
        cache.set(`${style}_${c}_k${k}`, createFlowerStamp(style, c, k));
        cache.set(`rich_${style}_${c}_k${k}`, createFlowerStamp(style, c, k, 'rich'));
        cache.set(`buff_${style}_${c}_k${k}`, createFlowerStamp(style, c, k, 'buff'));
      }
    }
  }

  for (let k = 0; k < 3; k++) {
    cache.set(`golden_k${k}`, createFlowerStamp('dandelion', 'white', k, 'golden'));
  }

  return cache;
}

export function drawVisibleFlowersAndPlayer(
  ctx: CanvasRenderingContext2D,
  activeFlowers: FlowerEntity[],
  sprites: Map<string, HTMLCanvasElement>,
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
  playerY: number,
  elapsedSec: number,
  drawPlayerFn: () => void,
) {
  let playerDrawn = false;

  for (let i = 0; i < activeFlowers.length; i++) {
    const f = activeFlowers[i];
    if (!playerDrawn && f.y > playerY) {
      drawPlayerFn();
      playerDrawn = true;
    }
    if (f.x < viewMinX || f.x > viewMaxX || f.y < viewMinY || f.y > viewMaxY) {
      continue;
    }

    const active = f.pollen > 0.5;
    const spKey = active ? f.spriteKey : f.wiltedKey;
    const sp = sprites.get(spKey);
    if (!sp) continue;

    let scale = 1;
    if (active) {
      const ratio = Math.max(0.25, Math.min(1, f.pollen / Math.max(1, f.maxPollen)));
      scale = 0.82 + 0.18 * ratio;
    } else {
      const regrowProgress =
        1 - Math.max(0, Math.min(1, f.regrowTimer / Math.max(0.1, f.regrowDuration)));
      scale = 0.46 + 0.44 * regrowProgress;
    }

    const bounce = f.bounce > 0.01 ? f.bounce : 0;
    const hopY = bounce * -5.5;
    scale *= 1 + bounce * 0.16;

    // Cheap per-flower wind sway (only computed for flowers inside camera frustum)
    const swayAngle = Math.sin(elapsedSec * 2.1 + f.id * 0.67) * (active ? 0.085 : 0.04);

    // Soft ground shadow directly on bright lawn (no dark cushion pad)
    ctx.fillStyle = THEME.flowers.shadow;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + 7, 11.5 * scale, 4.8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    const dw = f.drawSize * scale;
    const dh = dw;

    ctx.save();
    ctx.translate(f.x, f.y + hopY);
    ctx.rotate(swayAngle);
    ctx.drawImage(sp, -dw * 0.5, -dh * THEME.scales.flowerAnchorYRatio, dw, dh);
    ctx.restore();
  }

  if (!playerDrawn) {
    drawPlayerFn();
  }
}
