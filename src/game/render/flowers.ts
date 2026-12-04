import { SPRINKLER_BY_ID } from '../catalog';
import { isPointInToolZone } from '../systems/economy';
import { THEME } from '../theme';
import type { FieldId, FlowerSpecialType, FlowerStyle, PollenColor } from '../types';
import type { FlowerEntity, FlowerPhase, FlowerRenderCtx } from './types';

const FLOWER_INK = 'rgba(35, 23, 15, 0.52)';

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

  // Crisp 2-leaf basal foliage under blooms (skip mushroom/cactus)
  if (style !== 'mushroom' && style !== 'cactus') {
    sctx.fillStyle = isWilted ? '#94A3B8' : '#16A34A';
    sctx.strokeStyle = FLOWER_INK;
    sctx.lineWidth = 1;
    sctx.beginPath();
    sctx.ellipse(cx - radius * 0.62, cy + radius * 0.44, radius * 0.5, radius * 0.25, -0.45, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
    sctx.beginPath();
    sctx.ellipse(cx + radius * 0.62, cy + radius * 0.44, radius * 0.5, radius * 0.25, 0.45, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
  }

  if (style === 'mushroom') {
    // Plump cream mushroom stalk with outline
    sctx.fillStyle = isWilted ? '#CBD5E1' : '#FEF3C7';
    sctx.strokeStyle = FLOWER_INK;
    sctx.lineWidth = 1.2;
    sctx.beginPath();
    sctx.roundRect(cx - radius * 0.28, cy - 1, radius * 0.56, radius * 0.74, 3);
    sctx.fill();
    sctx.stroke();

    // Underside gills shade
    sctx.fillStyle = pal.shade;
    sctx.beginPath();
    sctx.ellipse(cx, cy + 2, radius * 0.96, radius * 0.56, 0, 0, Math.PI * 2);
    sctx.fill();

    // Sculpted mushroom cap with outline
    const grad = sctx.createRadialGradient(
      cx - radius * 0.28,
      cy - radius * 0.4,
      radius * 0.12,
      cx,
      cy,
      radius * 1.04,
    );
    grad.addColorStop(0, pal.highlight);
    grad.addColorStop(0.55, pal.petal);
    grad.addColorStop(1, pal.shade);
    sctx.fillStyle = grad;
    sctx.beginPath();
    sctx.ellipse(cx, cy - 1, radius * 0.98, radius * 0.74, 0, Math.PI, 0);
    sctx.quadraticCurveTo(cx + radius * 0.98, cy + 4.5, cx, cy + 4.5);
    sctx.quadraticCurveTo(cx - radius * 0.98, cy + 4.5, cx - radius * 0.98, cy - 1);
    sctx.closePath();
    sctx.fill();
    sctx.stroke();

    // Polka dots
    sctx.fillStyle = isWilted
      ? pal.highlight
      : pal.petal === '#FFFFFF'
        ? THEME.flowers.specialCores.mushroomDotOnWhite
        : THEME.flowers.specialCores.mushroomDotDefault;
    sctx.beginPath();
    sctx.arc(cx - radius * 0.44, cy - 2.6, radius * 0.21, 0, Math.PI * 2);
    sctx.arc(cx + radius * 0.4, cy - 3.6, radius * 0.19, 0, Math.PI * 2);
    sctx.arc(cx + 0.4, cy - 6.2, radius * 0.17, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (style === 'sunflower') {
    const outerColor = isWilted ? pal.petal : pal.petal === '#FFFFFF' ? '#FDE047' : pal.petal;
    const outerShade = isWilted ? pal.shade : pal.petal === '#FFFFFF' ? '#F59E0B' : pal.shade;
    const petals = 12;
    for (let p = 0; p < petals; p++) {
      const ang = (p / petals) * Math.PI * 2;
      const px = cx + Math.cos(ang) * radius * 0.66;
      const py = cy + Math.sin(ang) * radius * 0.54;
      sctx.fillStyle = outerShade;
      sctx.beginPath();
      sctx.ellipse(px, py + 1.5, radius * 0.34, radius * 0.18, ang, 0, Math.PI * 2);
      sctx.fill();

      sctx.fillStyle = outerColor;
      sctx.strokeStyle = FLOWER_INK;
      sctx.lineWidth = 0.85;
      sctx.beginPath();
      sctx.ellipse(px, py, radius * 0.34, radius * 0.17, ang, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();
    }
    sctx.fillStyle = isWilted ? pal.core : THEME.flowers.specialCores.sunflower;
    sctx.strokeStyle = FLOWER_INK;
    sctx.lineWidth = 1.2;
    sctx.beginPath();
    sctx.ellipse(cx, cy, radius * 0.5, radius * 0.4, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();

    sctx.fillStyle = isWilted ? pal.coreShine : '#B45309';
    sctx.beginPath();
    sctx.arc(cx - radius * 0.16, cy - radius * 0.1, radius * 0.08, 0, Math.PI * 2);
    sctx.arc(cx + radius * 0.16, cy - radius * 0.06, radius * 0.08, 0, Math.PI * 2);
    sctx.arc(cx, cy + radius * 0.12, radius * 0.08, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (style === 'clover') {
    for (let p = 0; p < 4; p++) {
      const ang = (p / 4) * Math.PI * 2 - Math.PI / 4;
      const px = cx + Math.cos(ang) * radius * 0.46;
      const py = cy + Math.sin(ang) * radius * 0.38;
      sctx.fillStyle = pal.shade;
      sctx.beginPath();
      sctx.arc(px, py + 1.6, radius * 0.4, 0, Math.PI * 2);
      sctx.fill();

      sctx.fillStyle = pal.petal;
      sctx.strokeStyle = FLOWER_INK;
      sctx.lineWidth = 1;
      sctx.beginPath();
      sctx.arc(px, py, radius * 0.39, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();

      sctx.fillStyle = pal.highlight;
      sctx.beginPath();
      sctx.arc(px - radius * 0.09, py - radius * 0.09, radius * 0.16, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.fillStyle = coreColor;
    sctx.strokeStyle = FLOWER_INK;
    sctx.lineWidth = 1;
    sctx.beginPath();
    sctx.arc(cx, cy, radius * 0.25, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
    return;
  }

  if (style === 'spider' || style === 'mountain_top') {
    const pts = style === 'mountain_top' ? 12 : 16;
    const innerR = style === 'mountain_top' ? 0.42 : 0.34;
    sctx.fillStyle = pal.shade;
    sctx.beginPath();
    for (let p = 0; p < pts; p++) {
      const ang = (p / pts) * Math.PI * 2 - Math.PI / 2;
      const r = p % 2 === 0 ? radius * 1.02 : radius * innerR;
      const px = cx + Math.cos(ang) * r;
      const py = cy + 1.8 + Math.sin(ang) * r * 0.84;
      if (p === 0) sctx.moveTo(px, py);
      else sctx.lineTo(px, py);
    }
    sctx.closePath();
    sctx.fill();

    sctx.fillStyle = pal.petal;
    sctx.strokeStyle = FLOWER_INK;
    sctx.lineWidth = 1;
    sctx.beginPath();
    for (let p = 0; p < pts; p++) {
      const ang = (p / pts) * Math.PI * 2 - Math.PI / 2;
      const r = p % 2 === 0 ? radius : radius * innerR;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r * 0.84;
      if (p === 0) sctx.moveTo(px, py);
      else sctx.lineTo(px, py);
    }
    sctx.closePath();
    sctx.fill();
    sctx.stroke();

    sctx.fillStyle = coreColor;
    sctx.beginPath();
    sctx.arc(cx, cy, radius * 0.27, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
    sctx.fillStyle = pal.coreShine;
    sctx.beginPath();
    sctx.arc(cx - radius * 0.08, cy - radius * 0.08, radius * 0.1, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (style === 'rose') {
    sctx.fillStyle = pal.shade;
    sctx.strokeStyle = FLOWER_INK;
    sctx.lineWidth = 1.1;
    sctx.beginPath();
    sctx.ellipse(cx, cy + 1.6, radius * 0.94, radius * 0.78, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();

    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2;
      sctx.fillStyle = pal.petal;
      sctx.beginPath();
      sctx.ellipse(
        cx + Math.cos(ang) * radius * 0.28,
        cy + Math.sin(ang) * radius * 0.22,
        radius * 0.64,
        radius * 0.5,
        ang,
        0,
        Math.PI * 2,
      );
      sctx.fill();
      sctx.stroke();
    }

    sctx.fillStyle = pal.highlight;
    sctx.beginPath();
    sctx.ellipse(cx, cy - 1.2, radius * 0.48, radius * 0.38, 0, 0, Math.PI * 2);
    sctx.fill();

    sctx.fillStyle = coreColor;
    sctx.beginPath();
    sctx.arc(cx, cy - 1, radius * 0.22, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (style === 'strawberry') {
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(ang) * radius * 0.46;
      const py = cy + Math.sin(ang) * radius * 0.38;
      sctx.fillStyle = pal.shade;
      sctx.beginPath();
      sctx.arc(px, py + 1.5, radius * 0.39, 0, Math.PI * 2);
      sctx.fill();

      sctx.fillStyle = pal.petal;
      sctx.strokeStyle = FLOWER_INK;
      sctx.lineWidth = 1;
      sctx.beginPath();
      sctx.arc(px, py, radius * 0.38, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();
    }
    sctx.fillStyle = coreColor;
    sctx.beginPath();
    sctx.arc(cx, cy, radius * 0.28, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
    if (!isWilted) {
      sctx.fillStyle = '#E11D48';
      sctx.beginPath();
      sctx.arc(cx + radius * 0.52, cy + radius * 0.36, radius * 0.24, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();
    }
    return;
  }

  if (style === 'bamboo' || style === 'pine_tree') {
    for (const ang of [-2.2, -0.9, 0.35]) {
      const px = cx + Math.cos(ang) * radius * 0.48;
      const py = cy + Math.sin(ang) * radius * 0.38;
      sctx.fillStyle = pal.shade;
      sctx.beginPath();
      sctx.ellipse(px, py + 1.5, radius * 0.46, radius * 0.26, ang, 0, Math.PI * 2);
      sctx.fill();

      sctx.fillStyle = pal.petal;
      sctx.strokeStyle = FLOWER_INK;
      sctx.lineWidth = 1;
      sctx.beginPath();
      sctx.ellipse(px, py, radius * 0.46, radius * 0.26, ang, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();
    }
    sctx.fillStyle = coreColor;
    sctx.beginPath();
    sctx.arc(cx, cy - 0.5, radius * 0.28, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
    return;
  }

  if (style === 'pumpkin' || style === 'pineapple') {
    for (let p = 0; p < 6; p++) {
      const ang = (p / 6) * Math.PI * 2;
      const px = cx + Math.cos(ang) * radius * 0.5;
      const py = cy + Math.sin(ang) * radius * 0.42;
      sctx.fillStyle = pal.shade;
      sctx.beginPath();
      sctx.ellipse(px, py + 1.5, radius * 0.42, radius * 0.3, ang, 0, Math.PI * 2);
      sctx.fill();

      sctx.fillStyle = pal.petal;
      sctx.strokeStyle = FLOWER_INK;
      sctx.lineWidth = 1;
      sctx.beginPath();
      sctx.ellipse(px, py, radius * 0.42, radius * 0.3, ang, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();
    }
    sctx.fillStyle = isWilted
      ? pal.core
      : style === 'pumpkin'
        ? THEME.flowers.specialCores.pumpkin
        : THEME.flowers.specialCores.pineapple;
    sctx.strokeStyle = FLOWER_INK;
    sctx.lineWidth = 1.1;
    sctx.beginPath();
    sctx.ellipse(cx, cy, radius * 0.42, radius * 0.33, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
    sctx.fillStyle = 'rgba(255,255,255,0.35)';
    sctx.beginPath();
    sctx.ellipse(cx - radius * 0.12, cy - radius * 0.08, radius * 0.14, radius * 0.1, 0, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  if (style === 'cactus') {
    sctx.fillStyle = isWilted ? '#94A3B8' : '#15803D';
    sctx.strokeStyle = FLOWER_INK;
    sctx.lineWidth = 1.1;
    sctx.beginPath();
    sctx.ellipse(cx, cy + 2, radius * 0.88, radius * 0.68, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();

    sctx.fillStyle = pal.petal;
    sctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const ang = (p / 10) * Math.PI * 2 - Math.PI / 2;
      const r = p % 2 === 0 ? radius * 0.88 : radius * 0.46;
      const px = cx + Math.cos(ang) * r;
      const py = cy - 0.5 + Math.sin(ang) * r * 0.8;
      if (p === 0) sctx.moveTo(px, py);
      else sctx.lineTo(px, py);
    }
    sctx.closePath();
    sctx.fill();
    sctx.stroke();

    sctx.fillStyle = isWilted ? pal.core : THEME.flowers.specialCores.cactus;
    sctx.beginPath();
    sctx.arc(cx, cy - 0.5, radius * 0.3, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
    return;
  }

  if (style === 'coconut') {
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(ang) * radius * 0.52;
      const py = cy + Math.sin(ang) * radius * 0.42;
      sctx.fillStyle = pal.shade;
      sctx.beginPath();
      sctx.ellipse(px, py + 1.5, radius * 0.48, radius * 0.27, ang, 0, Math.PI * 2);
      sctx.fill();

      sctx.fillStyle = pal.petal;
      sctx.strokeStyle = FLOWER_INK;
      sctx.lineWidth = 1;
      sctx.beginPath();
      sctx.ellipse(px, py, radius * 0.48, radius * 0.27, ang, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();
    }
    sctx.fillStyle = isWilted ? pal.core : THEME.flowers.specialCores.coconut;
    sctx.beginPath();
    sctx.arc(cx, cy, radius * 0.3, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
    return;
  }

  if (style === 'pepper') {
    for (const [dx, dy] of [
      [-radius * 0.44, 0.8],
      [radius * 0.44, 0.8],
      [0, -radius * 0.44],
      [0, radius * 0.44],
    ] as const) {
      sctx.fillStyle = pal.shade;
      sctx.beginPath();
      sctx.ellipse(cx + dx, cy + dy + 1.5, radius * 0.42, radius * 0.3, 0, 0, Math.PI * 2);
      sctx.fill();

      sctx.fillStyle = pal.petal;
      sctx.strokeStyle = FLOWER_INK;
      sctx.lineWidth = 1;
      sctx.beginPath();
      sctx.ellipse(cx + dx, cy + dy, radius * 0.42, radius * 0.3, 0, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();
    }
    sctx.fillStyle = isWilted ? pal.core : THEME.flowers.specialCores.pepper;
    sctx.beginPath();
    sctx.ellipse(cx, cy, radius * 0.34, radius * 0.3, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
    sctx.fillStyle = '#FACC15';
    sctx.beginPath();
    sctx.arc(cx, cy, radius * 0.14, 0, Math.PI * 2);
    sctx.fill();
    return;
  }

  // Smooth sculpted petals with crisp outline for dandelion (8), blue_flower (5), stump (6)
  const petals = style === 'dandelion' ? 8 : style === 'stump' ? 6 : 5;
  const pDist = radius * 0.54;
  const pRad = style === 'dandelion' ? radius * 0.35 : radius * 0.45;
  for (let p = 0; p < petals; p++) {
    const ang = (p / petals) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(ang) * pDist;
    const py = cy + Math.sin(ang) * pDist * 0.8;
    sctx.fillStyle = pal.shade;
    sctx.beginPath();
    sctx.ellipse(px, py + 1.6, pRad, pRad * 0.8, ang, 0, Math.PI * 2);
    sctx.fill();

    sctx.fillStyle = pal.petal;
    sctx.strokeStyle = FLOWER_INK;
    sctx.lineWidth = 1;
    sctx.beginPath();
    sctx.ellipse(px, py, pRad, pRad * 0.8, ang, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
  }
  sctx.fillStyle = coreColor;
  sctx.strokeStyle = FLOWER_INK;
  sctx.lineWidth = 1.1;
  sctx.beginPath();
  sctx.ellipse(cx, cy, radius * 0.36, radius * 0.3, 0, 0, Math.PI * 2);
  sctx.fill();
  sctx.stroke();
  sctx.fillStyle = pal.coreShine;
  sctx.beginPath();
  sctx.ellipse(cx - radius * 0.09, cy - radius * 0.08, radius * 0.14, radius * 0.1, 0, 0, Math.PI * 2);
  sctx.fill();
}

function drawEmptyStub(
  sctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  style: FlowerStyle,
  tier: number,
) {
  // Subtle dark soil mound
  sctx.fillStyle = 'rgba(101, 67, 33, 0.42)';
  sctx.beginPath();
  sctx.ellipse(cx, cy + 12, 8 + tier * 1.4, 3.6, 0, 0, Math.PI * 2);
  sctx.fill();

  sctx.globalAlpha = 0.72;
  sctx.fillStyle = style === 'mushroom' ? '#D6D3D1' : '#859E6E';
  sctx.strokeStyle = FLOWER_INK;
  sctx.lineWidth = 1;
  sctx.beginPath();
  sctx.roundRect(cx - 2.2, cy + 4, 4.4, 8, 2);
  sctx.fill();
  sctx.stroke();

  if (style !== 'cactus') {
    sctx.fillStyle = '#94A3B8';
    sctx.beginPath();
    sctx.ellipse(cx - 4.5, cy + 9, 4.2, 2.0, -0.4, 0, Math.PI * 2);
    sctx.ellipse(cx + 4.5, cy + 9, 4.2, 2.0, 0.4, 0, Math.PI * 2);
    sctx.fill();
    sctx.stroke();
  }
}

function drawSproutStage(
  sctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  style: FlowerStyle,
  tier: number,
) {
  sctx.fillStyle = 'rgba(101, 67, 33, 0.45)';
  sctx.beginPath();
  sctx.ellipse(cx, cy + 12, 9 + tier * 1.4, 3.8, 0, 0, Math.PI * 2);
  sctx.fill();

  // Tender green shoot
  sctx.fillStyle = style === 'cactus' ? '#22C55E' : '#16A34A';
  sctx.strokeStyle = FLOWER_INK;
  sctx.lineWidth = 1;
  sctx.beginPath();
  sctx.roundRect(cx - 2.3, cy + 0.5, 4.6, 12, 2.2);
  sctx.fill();
  sctx.stroke();

  // Twin cotyledon leaves
  const leafSpan = 5.2 + tier * 1.1;
  sctx.fillStyle = '#4ADE80';
  sctx.beginPath();
  sctx.ellipse(cx - leafSpan * 0.78, cy + 3, leafSpan, 3.2, -0.48, 0, Math.PI * 2);
  sctx.fill();
  sctx.stroke();

  sctx.fillStyle = '#22C55E';
  sctx.beginPath();
  sctx.ellipse(cx + leafSpan * 0.78, cy + 3, leafSpan, 3.2, 0.48, 0, Math.PI * 2);
  sctx.fill();
  sctx.stroke();
}

function drawBudHead(
  sctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  r: number,
  style: FlowerStyle,
  pal: { petal: string; highlight: string; shade: string; core: string; coreShine: string },
) {
  // Green calyx cup
  sctx.fillStyle = '#16A34A';
  sctx.strokeStyle = FLOWER_INK;
  sctx.lineWidth = 1;
  sctx.beginPath();
  sctx.ellipse(bx, by + r * 0.42, r * 0.62, r * 0.34, 0, 0, Math.PI * 2);
  sctx.fill();
  sctx.stroke();

  // Closed swelling colored bud
  sctx.fillStyle = style === 'mushroom' ? pal.petal : pal.shade;
  sctx.beginPath();
  sctx.ellipse(bx, by, r * 0.58, r * 0.76, 0, 0, Math.PI * 2);
  sctx.fill();
  sctx.stroke();

  sctx.fillStyle = pal.petal;
  sctx.beginPath();
  sctx.ellipse(bx - r * 0.08, by - r * 0.14, r * 0.38, r * 0.54, -0.12, 0, Math.PI * 2);
  sctx.fill();

  sctx.fillStyle = pal.highlight;
  sctx.beginPath();
  sctx.ellipse(bx - r * 0.16, by - r * 0.28, r * 0.16, r * 0.24, -0.2, 0, Math.PI * 2);
  sctx.fill();
}

function createFlowerStamp(
  style: FlowerStyle,
  pColor: PollenColor,
  tier: number,
  special?: 'golden' | 'rich' | 'buff',
  phase: FlowerPhase = 'full',
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = THEME.scales.flowerStampWidth;
  c.height = THEME.scales.flowerStampHeight;
  const sctx = c.getContext('2d');
  if (!sctx) return c;

  const effectiveStyle: FlowerStyle = special === 'golden' ? 'dandelion' : style;
  const cx = c.width * 0.5;
  const cy = c.height * 0.54;

  if (phase === 'empty') {
    drawEmptyStub(sctx, cx, cy, effectiveStyle, tier);
    return c;
  }

  if (phase === 'sprout') {
    drawSproutStage(sctx, cx, cy, effectiveStyle, tier);
    return c;
  }

  const pal =
    special === 'golden'
      ? THEME.flowers.palettes.golden
      : THEME.flowers.palettes[pColor];

  // Sculpted green stem with subtle outline
  sctx.fillStyle = '#16A34A';
  sctx.strokeStyle = FLOWER_INK;
  sctx.lineWidth = 1;
  sctx.beginPath();
  sctx.roundRect(cx - 2.6, cy - 2, 5.2, 15, 2.5);
  sctx.fill();
  sctx.stroke();

  if (phase === 'bud') {
    // Basal leaves + colored swelling buds
    if (effectiveStyle !== 'mushroom' && effectiveStyle !== 'cactus') {
      sctx.fillStyle = '#16A34A';
      sctx.beginPath();
      sctx.ellipse(cx - 6.5, cy + 5, 5.8, 2.8, -0.42, 0, Math.PI * 2);
      sctx.ellipse(cx + 6.5, cy + 5, 5.8, 2.8, 0.42, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();
    }
    if (tier === 0) {
      drawBudHead(sctx, cx, cy - 1.5, 11.2, effectiveStyle, pal);
    } else if (tier === 1) {
      drawBudHead(sctx, cx - 5.0, cy + 1.5, 9.4, effectiveStyle, pal);
      drawBudHead(sctx, cx + 4.8, cy - 4.5, 10.4, effectiveStyle, pal);
    } else {
      drawBudHead(sctx, cx - 7.4, cy + 2.0, 8.8, effectiveStyle, pal);
      drawBudHead(sctx, cx + 7.4, cy + 2.0, 8.8, effectiveStyle, pal);
      drawBudHead(sctx, cx, cy - 6.5, 11.6, effectiveStyle, pal);
    }
    return c;
  }

  const phaseScale =
    phase === 'low' ? 0.68 : phase === 'mid' ? 0.86 : phase === 'bloomPop' ? 1.05 : 1.0;

  if (phase === 'low') {
    sctx.globalAlpha = 0.88;
  }

  if (tier === 0) {
    drawBlossomShape(sctx, cx, cy, 13.8 * phaseScale, effectiveStyle, pal, special, false);
  } else if (tier === 1) {
    drawBlossomShape(sctx, cx - 5.5, cy + 3, 11.4 * phaseScale, effectiveStyle, pal, special, false);
    drawBlossomShape(sctx, cx + 5.2, cy - 5, 12.6 * phaseScale, effectiveStyle, pal, special, false);
  } else {
    drawBlossomShape(sctx, cx - 8.2, cy + 3.5, 10.6 * phaseScale, effectiveStyle, pal, special, false);
    drawBlossomShape(sctx, cx + 8.2, cy + 3.5, 10.6 * phaseScale, effectiveStyle, pal, special, false);
    drawBlossomShape(sctx, cx, cy - 7.5, 14.2 * phaseScale, effectiveStyle, pal, special, false);
  }

  if (phase === 'bloomPop') {
    sctx.strokeStyle = 'rgba(254, 240, 138, 0.82)';
    sctx.lineWidth = 1.6;
    sctx.beginPath();
    sctx.ellipse(cx, cy - 1, 22, 16, 0, 0, Math.PI * 2);
    sctx.stroke();

    sctx.fillStyle = '#FEF9C3';
    for (const [sx, sy, sr] of [
      [10, 11, 3.2],
      [54, 13, 2.8],
      [13, 48, 2.4],
      [51, 47, 2.6],
    ] as const) {
      sctx.beginPath();
      sctx.arc(sx, sy, sr * 0.72, 0, Math.PI * 2);
      sctx.fill();
    }
  }

  return c;
}

export function getFlowerPhase(f: FlowerEntity): FlowerPhase {
  if (f.pollen > 0.5 && f.layers > 0) {
    if (f.bloomPop > 0.01) return 'bloomPop';
    const ratio = Math.max(
      f.pollen / Math.max(1, f.maxPollen),
      f.maxLayers > 0 ? f.layers / f.maxLayers : 1,
    );
    if (ratio >= 0.67) return 'full';
    if (ratio >= 0.34) return 'mid';
    return 'low';
  }
  const regrowProgress =
    1 - Math.max(0, Math.min(1, f.regrowTimer / Math.max(0.1, f.regrowDuration)));
  if (regrowProgress < 0.32) return 'empty';
  if (regrowProgress < 0.68) return 'sprout';
  return 'bud';
}

export function getFlowerPhaseSpriteKey(
  style: FlowerStyle,
  pollenColor: PollenColor,
  tier: 0 | 1 | 2,
  specialType: FlowerSpecialType,
  phase: FlowerPhase,
): string {
  const effectiveStyle = specialType === 'golden' ? 'dandelion' : style;
  if (phase === 'empty' || phase === 'sprout') {
    return `${phase}_${effectiveStyle}_k${tier}`;
  }
  const effectiveColor = specialType === 'golden' ? 'white' : pollenColor;
  return `${phase}_${specialType}_${effectiveStyle}_${effectiveColor}_k${tier}`;
}

export function getOrCreateFlowerSprite(
  cache: Map<string, HTMLCanvasElement>,
  f: FlowerEntity,
  phase: FlowerPhase,
): HTMLCanvasElement | null {
  const key = getFlowerPhaseSpriteKey(f.style, f.pollenColor, f.tier, f.specialType, phase);
  const existing = cache.get(key);
  if (existing) return existing;
  if (typeof document === 'undefined') return null;

  const special = f.specialType === 'normal' ? undefined : f.specialType;
  const stamp = createFlowerStamp(f.style, f.pollenColor, f.tier, special, phase);
  cache.set(key, stamp);
  return stamp;
}

export function buildFlowerSpriteCache(): Map<string, HTMLCanvasElement> {
  // Lazy cache: sprites are generated on demand keyed by (phase, special, style, color, tier).
  return new Map<string, HTMLCanvasElement>();
}

function drawStarSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  if (r <= 0.3) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.45);
  ctx.lineTo(x + r * 0.42, y - r * 0.42);
  ctx.lineTo(x + r * 1.45, y);
  ctx.lineTo(x + r * 0.42, y + r * 0.42);
  ctx.lineTo(x, y + r * 1.45);
  ctx.lineTo(x - r * 0.42, y + r * 0.42);
  ctx.lineTo(x - r * 1.45, y);
  ctx.lineTo(x - r * 0.42, y - r * 0.42);
  ctx.closePath();
  ctx.fill();
}

const visSprinklersBuf: Array<{ fieldId: FieldId; x: number; y: number; rSq: number }> = [];

export function drawVisibleFlowersAndPlayer(rc: FlowerRenderCtx) {
  const {
    ctx,
    activeFlowers,
    sprites,
    viewMinX,
    viewMaxX,
    viewMinY,
    viewMaxY,
    playerY,
    elapsedSec,
    drawPlayerFn,
    placedSprinklers,
    boostedFieldIds,
    toolHighlight,
  } = rc;

  let visSprinklerCount = 0;
  if (placedSprinklers && placedSprinklers.length > 0) {
    for (let s = 0; s < placedSprinklers.length; s++) {
      const sp = placedSprinklers[s];
      const def = SPRINKLER_BY_ID[sp.sprinklerId];
      if (!def) continue;
      if (
        sp.x + def.radius < viewMinX ||
        sp.x - def.radius > viewMaxX ||
        sp.y + def.radius < viewMinY ||
        sp.y - def.radius > viewMaxY
      ) {
        continue;
      }
      if (visSprinklerCount < visSprinklersBuf.length) {
        const entry = visSprinklersBuf[visSprinklerCount];
        entry.fieldId = sp.fieldId;
        entry.x = sp.x;
        entry.y = sp.y;
        entry.rSq = def.radius * def.radius;
      } else {
        visSprinklersBuf.push({
          fieldId: sp.fieldId,
          x: sp.x,
          y: sp.y,
          rSq: def.radius * def.radius,
        });
      }
      visSprinklerCount++;
    }
  }

  const toolActive = Boolean(toolHighlight?.active);
  const tx = toolHighlight?.playerX ?? 0;
  const ty = toolHighlight?.playerY ?? 0;
  const tAngle = toolHighlight?.lookAngle ?? 0;
  const tDef = toolHighlight?.tool;
  const tRange = tDef?.range ?? 0;
  const tFull = Boolean(toolHighlight?.backpackFull);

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

    const phase = getFlowerPhase(f);
    const sp = getOrCreateFlowerSprite(sprites, f, phase);
    if (!sp) continue;

    const active = phase === 'full' || phase === 'mid' || phase === 'low' || phase === 'bloomPop';
    let scale = 1;
    if (phase === 'bloomPop') {
      scale = 1 + Math.sin(Math.min(1, f.bloomPop) * Math.PI) * 0.24;
    } else if (active) {
      const ratio = Math.max(0.25, Math.min(1, f.pollen / Math.max(1, f.maxPollen)));
      const layerRatio = f.maxLayers > 0 ? Math.max(0.32, f.layers / f.maxLayers) : 1;
      scale = 0.78 + 0.22 * Math.max(ratio, layerRatio);
    } else if (phase === 'empty') {
      scale = 0.68;
    } else if (phase === 'sprout') {
      scale = 0.78;
    } else {
      scale = 0.88;
    }

    const isToolTarget =
      active &&
      toolActive &&
      tDef !== undefined &&
      Math.abs(f.x - tx) <= tRange &&
      Math.abs(f.y - ty) <= tRange &&
      isPointInToolZone(tx, ty, tAngle, tDef, f.x, f.y);

    if (isToolTarget) {
      scale *= 1.045;
    }

    let underSprinkler = false;
    for (let s = 0; s < visSprinklerCount; s++) {
      const spk = visSprinklersBuf[s];
      if (spk.fieldId !== f.fieldId) continue;
      const dx = f.x - spk.x;
      const dy = f.y - spk.y;
      if (dx * dx + dy * dy <= spk.rSq) {
        underSprinkler = true;
        break;
      }
    }

    const isFieldBoosted = active && Boolean(boostedFieldIds?.has(f.fieldId));

    const bounce = f.bounce > 0.01 ? f.bounce : 0;
    const hopY = bounce * -5.8;
    scale *= 1 + bounce * 0.16;

    const swayAngle = Math.sin(elapsedSec * 2.1 + f.id * 0.67) * (active ? 0.085 : 0.04);

    // Soft ground shadow directly on bright lawn
    ctx.fillStyle = THEME.flowers.shadow;
    ctx.beginPath();
    ctx.ellipse(f.x, f.y + 8, 13 * scale, 5.4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Overlay: Tool zone flower target highlight
    if (isToolTarget) {
      ctx.fillStyle = tFull ? 'rgba(239, 68, 68, 0.20)' : 'rgba(250, 204, 21, 0.22)';
      ctx.strokeStyle = tFull ? 'rgba(239, 68, 68, 0.65)' : 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y + 5.5, 15 * scale, 6.8 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Overlay: Sprinkler moisture ring + bluish ground tint
    if (underSprinkler) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.52)';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y + 4.5, 13.8 * scale, 6.2 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Overlay: field_boost green aura glow
    if (isFieldBoosted) {
      const boostPulse = 0.32 + 0.18 * Math.sin(elapsedSec * 3.8 + f.id * 0.5);
      ctx.save();
      ctx.globalAlpha = boostPulse;
      ctx.fillStyle = 'rgba(74, 222, 128, 0.42)';
      ctx.strokeStyle = '#4ADE80';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y + 3.8, 15.2 * scale, 7.0 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Subtle multi-layer halo when >= 3 layers remain
    if (active && f.layers >= 3) {
      ctx.strokeStyle =
        f.pollenColor === 'blue'
          ? 'rgba(59, 130, 246, 0.34)'
          : f.pollenColor === 'red'
            ? 'rgba(239, 68, 68, 0.34)'
            : 'rgba(250, 204, 21, 0.38)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y + 3, 14.5 * scale, 7.2 * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const dw = f.drawSize * scale;
    const dh = dw;

    ctx.save();
    ctx.translate(f.x, f.y + hopY);
    ctx.rotate(swayAngle);
    ctx.drawImage(sp, -dw * 0.5, -dh * THEME.scales.flowerAnchorYRatio, dw, dh);
    if (underSprinkler && active) {
      ctx.fillStyle = 'rgba(125, 211, 252, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, -5 * scale, 11.5 * scale, 8.2 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Overlay: Live time-based shimmer on special flowers (golden / rich / buff)
    if (active && f.specialType !== 'normal') {
      const sparkleColor = THEME.flowers.sparkles[f.specialType];
      const basePhase = elapsedSec * 3.2 + f.id * 1.17;
      for (let k = 0; k < 3; k++) {
        const p = basePhase + k * 2.094;
        const pulse = 0.5 + 0.5 * Math.sin(p * 1.9);
        const sr = (k === 0 ? 2.1 : 1.5) + 1.25 * pulse;
        const sx = f.x + Math.cos(p + k * 0.7) * (8.5 + k * 1.6) * scale;
        const sy = f.y + hopY - (8.5 + k * 2.2) * scale + Math.sin(p * 1.3) * 3.0;
        drawStarSparkle(ctx, sx, sy, sr, sparkleColor);
      }
    }

    // Overlay: Sprinkler water droplets & dew glint
    if (underSprinkler) {
      const dropPhase = (elapsedSec * 1.9 + f.id * 0.37) % 1;
      const dx = f.x + (((f.id % 3) - 1) * 5.2);
      const dy = f.y + hopY - 12 * scale + dropPhase * 10;
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
      ctx.fill();
      if ((f.id + Math.floor(elapsedSec * 4)) % 2 === 0) {
        const dropPhase2 = (elapsedSec * 2.3 + f.id * 0.61 + 0.45) % 1;
        const dx2 = f.x - (((f.id % 3) - 1) * 4.5);
        const dy2 = f.y + hopY - 10 * scale + dropPhase2 * 9;
        ctx.fillStyle = '#E0F2FE';
        ctx.beginPath();
        ctx.arc(dx2, dy2, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Overlay: field_boost rising green sparkle
    if (isFieldBoosted && ((f.id + Math.floor(elapsedSec * 3)) % 3 === 0)) {
      const risePhase = (elapsedSec * 1.35 + f.id * 0.29) % 1;
      const gx = f.x + Math.sin(risePhase * Math.PI * 2 + f.id) * 4.5;
      const gy = f.y + hopY - 4 - risePhase * 14;
      drawStarSparkle(ctx, gx, gy, 2.2 * (1 - risePhase * 0.45), '#86EFAC');
    }

    // Crisp remaining layer pips when flower has multiple layers
    if (active && f.maxLayers > 1 && f.layers > 0) {
      const pipCount = Math.min(5, f.layers);
      const spacing = 4.2;
      const startX = f.x - ((pipCount - 1) * spacing) * 0.5;
      const pipY = f.y + 9.2;
      for (let p = 0; p < pipCount; p++) {
        ctx.fillStyle =
          f.specialType === 'golden'
            ? '#FDE047'
            : f.pollenColor === 'blue'
              ? '#93C5FD'
              : f.pollenColor === 'red'
                ? '#FCA5A5'
                : '#FEF3C7';
        ctx.strokeStyle = 'rgba(30, 22, 15, 0.65)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(startX + p * spacing, pipY, 1.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  if (!playerDrawn) {
    drawPlayerFn();
  }
}
