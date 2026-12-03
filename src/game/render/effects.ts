import { getCurrentTool, isBackpackFull } from '../logic';
import { THEME } from '../theme';
import type { GameSaveState } from '../types';
import type {
  AbilityTokenEntity,
  Butterfly,
  FloatingText,
  FlyingOrb,
  HiveFlowOrb,
  LightningArc,
  Particle,
  Shockwave,
  SwingArc,
} from './types';

export function drawToolZoneIndicator(
  ctx: CanvasRenderingContext2D,
  save: GameSaveState,
  playerX: number,
  playerY: number,
  lookAngle: number,
) {
  const tool = getCurrentTool(save);
  const full = isBackpackFull(save);
  ctx.save();
  ctx.translate(playerX, playerY);
  ctx.strokeStyle = full ? THEME.effects.toolZoneFullStroke : THEME.effects.toolZoneOkStroke;
  ctx.fillStyle = full ? THEME.effects.toolZoneFullFill : THEME.effects.toolZoneOkFill;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);

  if (tool.shape === 'magnet_circle') {
    ctx.beginPath();
    ctx.arc(0, 0, tool.range, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const halfRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, tool.range, lookAngle - halfRad, lookAngle + halfRad);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawAbilityToken(
  ctx: CanvasRenderingContext2D,
  token: AbilityTokenEntity,
) {
  const hover = Math.sin(token.pulse) * 4;
  ctx.save();
  ctx.translate(token.x, token.y + hover);

  // Soft drop shadow
  ctx.fillStyle = THEME.effects.tokenShadow;
  ctx.beginPath();
  ctx.ellipse(0, 19 - hover, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bright Roblox-plastic outer badge + crisp dark inner icon well
  ctx.fillStyle = token.color;
  ctx.beginPath();
  ctx.roundRect(-17.5, -17.5, 35, 35, 10);
  ctx.fill();

  ctx.fillStyle = THEME.effects.tokenInnerBg;
  ctx.beginPath();
  ctx.roundRect(-14, -14, 28, 28, 7.5);
  ctx.fill();

  ctx.fillStyle = token.color;
  ctx.strokeStyle = THEME.effects.tokenBg;
  ctx.lineWidth = 2.2;
  if (token.kind === 'haste') {
    ctx.beginPath();
    ctx.moveTo(-7, -6);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-7, 6);
    ctx.moveTo(1, -6);
    ctx.lineTo(7, 0);
    ctx.lineTo(1, 6);
    ctx.stroke();
  } else if (token.kind === 'focus') {
    ctx.strokeStyle = '#A3E635';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#A3E635';
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (token.kind === 'melody') {
    ctx.strokeStyle = '#F472B6';
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.arc(-4, 5, 3.2, 0, Math.PI * 2);
    ctx.arc(4, 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-1, 5);
    ctx.lineTo(-1, -7);
    ctx.lineTo(7, -9);
    ctx.lineTo(7, 3);
    ctx.stroke();
  } else if (token.kind === 'bomb') {
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.arc(0, 2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, -4);
    ctx.lineTo(6, -9);
    ctx.stroke();
  } else if (token.kind === 'honey_mark') {
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.quadraticCurveTo(8, 2, 0, 8);
    ctx.quadraticCurveTo(-8, 2, 0, -8);
    ctx.fill();
  } else if (token.kind === 'pollen_mark') {
    ctx.strokeStyle = '#FEF08A';
    ctx.beginPath();
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.arc(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 2.5, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (token.kind === 'inspire') {
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 9 : 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = token.color;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(7, 1);
    ctx.lineTo(2.5, 1);
    ctx.lineTo(2.5, 8);
    ctx.lineTo(-2.5, 8);
    ctx.lineTo(-2.5, 1);
    ctx.lineTo(-7, 1);
    ctx.closePath();
    ctx.fill();
  }

  ctx.font = '800 10.5px "Rubik", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = THEME.effects.tokenLabelStroke;
  ctx.lineWidth = 3.2;
  ctx.strokeText(token.label, 0, -24);
  ctx.fillStyle = THEME.effects.tokenLabel;
  ctx.fillText(token.label, 0, -24);

  ctx.restore();
}

export function drawHiveFlowOrbs(
  ctx: CanvasRenderingContext2D,
  hiveFlowOrbs: HiveFlowOrb[],
) {
  ctx.save();
  for (const orb of hiveFlowOrbs) {
    if (!orb.active) continue;
    const t = orb.progress;
    const inv = 1 - t;
    const ox = inv * inv * orb.startX + 2 * inv * t * orb.ctrlX + t * t * orb.targetX;
    const oy = inv * inv * orb.startY + 2 * inv * t * orb.ctrlY + t * t * orb.targetY;

    // Tiny golden honeycomb / honey drop flying from backpack to hive
    const r = orb.radius;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
    ctx.beginPath();
    ctx.arc(ox, oy, r * 1.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = orb.color;
    ctx.beginPath();
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2 + Math.PI / 6;
      const px = ox + Math.cos(ang) * r;
      const py = oy + Math.sin(ang) * r;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ox - r * 0.25, oy - r * 0.25, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawSwingArcs(
  ctx: CanvasRenderingContext2D,
  swingArcs: SwingArc[],
) {
  for (const sa of swingArcs) {
    if (!sa.active) continue;
    const p = 1 - sa.life / Math.max(0.01, sa.maxLife);
    ctx.save();
    ctx.translate(sa.x, sa.y);
    ctx.strokeStyle = sa.color;
    ctx.fillStyle = sa.color;
    ctx.lineCap = 'round';

    if (sa.shape === 'magnet_circle') {
      // Expanding magnetic circle pulse
      const curR = sa.radius * (0.35 + p * 0.65);
      ctx.globalAlpha = (1 - p) * 0.2;
      ctx.beginPath();
      ctx.arc(0, 0, curR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, curR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = (1 - p) * 0.55;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, curR * 0.65, 0, Math.PI * 2);
      ctx.stroke();
    } else if (sa.shape === 'long_cone') {
      // Suction cone stream pulling inward/along cone
      const halfRad = ((sa.arcDeg * 0.5) * Math.PI) / 180;
      const startA = sa.lookAngle - halfRad;
      const endA = sa.lookAngle + halfRad;
      const curR = sa.radius * (0.45 + p * 0.55);

      ctx.globalAlpha = (1 - p) * 0.24;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, curR, startA, endA);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = (1 - p) * 0.82;
      ctx.lineWidth = 3.5;
      for (const band of [0.55, 0.8, 1.0]) {
        ctx.beginPath();
        ctx.arc(0, 0, curR * band, startA, endA);
        ctx.stroke();
      }
    } else if (sa.shape === 'narrow_fast') {
      // Fast double slash arc for clippers
      const halfRad = ((sa.arcDeg * 0.5) * Math.PI) / 180;
      const startA = sa.lookAngle - halfRad;
      const endA = sa.lookAngle + halfRad;
      const curR = sa.radius * (0.5 + p * 0.5);

      ctx.globalAlpha = (1 - p) * 0.28;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, curR, startA, endA);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = (1 - p) * 0.92;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(0, 0, curR, startA, endA);
      ctx.stroke();

      ctx.globalAlpha = (1 - p) * 0.65;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, curR * 0.72, startA, endA);
      ctx.stroke();
    } else {
      // Sector trail matching small_sector / wide_sector / super_sector
      const halfRad = ((sa.arcDeg * 0.5) * Math.PI) / 180;
      const startA = sa.lookAngle - halfRad;
      const endA = sa.lookAngle + halfRad;
      const curR = sa.radius * (0.45 + p * 0.55);

      ctx.globalAlpha = (1 - p) * 0.26;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, curR, startA, endA);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = (1 - p) * 0.88;
      ctx.lineWidth = sa.shape === 'super_sector' ? 6 : 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, curR, startA, endA);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawShockwaves(
  ctx: CanvasRenderingContext2D,
  shockwaves: Shockwave[],
) {
  for (const sw of shockwaves) {
    if (!sw.active) continue;
    ctx.save();
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = (sw.life / Math.max(0.01, sw.maxLife)) * 0.82;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawLightningArcs(
  ctx: CanvasRenderingContext2D,
  lightningArcs: LightningArc[],
) {
  for (const arc of lightningArcs) {
    if (!arc.active || arc.points.length < 2) continue;
    ctx.save();
    ctx.globalAlpha = arc.life / Math.max(0.01, arc.maxLife);
    ctx.strokeStyle = THEME.effects.lightningStroke;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(arc.points[0].x, arc.points[0].y);
    for (let i = 1; i < arc.points.length; i++) {
      ctx.lineTo(arc.points[i].x, arc.points[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }
}

export function drawButterfliesAndParticles(
  ctx: CanvasRenderingContext2D,
  butterflies: Butterfly[],
  particles: Particle[],
) {
  for (const bf of butterflies) {
    const flap = Math.abs(Math.sin(bf.wingPhase));
    ctx.fillStyle = bf.color;
    ctx.beginPath();
    ctx.roundRect((bf.x - 4 * flap - 1) | 0, (bf.y - 2) | 0, 8 * flap + 2, 4, 2);
    ctx.fill();
  }
  for (const p of particles) {
    if (!p.active) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / Math.max(0.01, p.maxLife)));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawFloatingTexts(
  ctx: CanvasRenderingContext2D,
  floatingTexts: FloatingText[],
) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = THEME.effects.floatStroke;
  for (const ft of floatingTexts) {
    if (!ft.active) continue;
    const lifeRatio = Math.max(0, Math.min(1, ft.life / Math.max(0.01, ft.maxLife)));
    const alpha = lifeRatio < 0.25 ? lifeRatio / 0.25 : 1;
    const basePx =
      ft.priority === 'crit' ? THEME.effects.critFontPx : THEME.effects.routineFontPx;
    const pxSize = Math.round(basePx * (ft.scale || 1));

    ctx.globalAlpha = alpha;
    ctx.font = `900 ${pxSize}px "Rubik", sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeText(ft.text, ft.x | 0, ft.y | 0);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x | 0, ft.y | 0);
  }
  ctx.restore();
}

export function drawScreenHoneyOrbs(
  ctx: CanvasRenderingContext2D,
  orbs: FlyingOrb[],
) {
  for (const orb of orbs) {
    if (!orb.active) continue;
    const t = orb.progress;
    const inv = 1 - t;
    const x = inv * inv * orb.startX + 2 * inv * t * orb.ctrlX + t * t * orb.targetX;
    const y = inv * inv * orb.startY + 2 * inv * t * orb.ctrlY + t * t * orb.targetY;
    ctx.fillStyle = orb.color;
    ctx.beginPath();
    ctx.arc(x, y, orb.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawElectricFlash(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  electricFlash: number,
) {
  if (electricFlash <= 0.02) return;
  ctx.fillStyle = `rgba(${THEME.effects.electricFlashRgb}, ${electricFlash * 0.28})`;
  ctx.fillRect(0, 0, w, h);
}
