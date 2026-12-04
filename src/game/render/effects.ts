import { HIVE_PLAZA, SPROUT_TIER_BY_ID } from '../catalog';
import { formatNum, getCurrentTool, isBackpackFull } from '../logic';
import { THEME } from '../theme';
import type { GameSaveState } from '../types';
import type {
  AbilityTokenEntity,
  ActiveSproutEntity,
  Butterfly,
  FieldStingerEntity,
  FloatingText,
  FlyingOrb,
  GumdropDropEntity,
  HiveFlowOrb,
  HoneyDropEntity,
  LightningArc,
  MeteorDropEntity,
  Particle,
  Shockwave,
  StickBugEntity,
  StickTotemEntity,
  SwingArc,
  TelegraphStrike,
} from './types';

const INK = '#23170F';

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
  ctx.lineWidth = 2.2;
  ctx.setLineDash([8, 6]);

  if (tool.shape === 'magnet_circle' || tool.shape === 'pulse_ring' || tool.arcDeg >= 360) {
    ctx.beginPath();
    ctx.arc(0, 0, tool.range, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (tool.id === 'rake') {
    ctx.rotate(lookAngle);
    for (let i = -1.5; i <= 1.5; i += 1) {
      const sy = i * 34;
      const laneLen = Math.sqrt(Math.max(1600, tool.range * tool.range - sy * sy));
      ctx.beginPath();
      ctx.roundRect(10, sy - 12, Math.max(24, laneLen - 10), 24, 9);
      ctx.fill();
      ctx.stroke();
    }
  } else if (tool.id === 'clippers') {
    ctx.rotate(lookAngle);
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(tool.range, -(30 + tool.range * 0.22));
    ctx.arc(0, 0, tool.range, -0.45, 0.45);
    ctx.lineTo(0, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tool.id === 'honey_dipper') {
    ctx.rotate(lookAngle);
    ctx.beginPath();
    ctx.arc(tool.range * 0.48, 0, tool.range * 0.54, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (tool.id === 'bubble_wand' || tool.id === 'tide_popper') {
    const halfRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, tool.range * 0.68, lookAngle - halfRad * 0.72, lookAngle + halfRad * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, tool.range, lookAngle - halfRad * 1.18, lookAngle + halfRad * 1.18);
    ctx.arc(0, 0, tool.range * 0.58, lookAngle + halfRad * 1.18, lookAngle - halfRad * 1.18, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tool.shape === 'scythe_arc') {
    const halfRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
    ctx.beginPath();
    ctx.arc(0, 0, tool.range, lookAngle - halfRad, lookAngle + halfRad);
    ctx.arc(0, 0, tool.range * 0.34, lookAngle + halfRad, lookAngle - halfRad, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tool.shape === 'petal_wave') {
    const halfRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const off = -halfRad + (i / steps) * (halfRad * 2);
      const lobe = 0.72 + 0.28 * Math.abs(Math.cos(off * 2.5));
      const r = tool.range * lobe;
      ctx.lineTo(Math.cos(lookAngle + off) * r, Math.sin(lookAngle + off) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tool.id === 'gummyballer') {
    const halfRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, tool.range, lookAngle - halfRad, lookAngle + halfRad);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(
      Math.cos(lookAngle) * tool.range * 0.62,
      Math.sin(lookAngle) * tool.range * 0.62,
      tool.range * 0.44,
      0,
      Math.PI * 2,
    );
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
  const hover = Math.sin(token.pulse) * 4.5;
  ctx.save();
  ctx.translate(token.x, token.y + hover);

  // Soft drop shadow
  ctx.fillStyle = THEME.effects.tokenShadow;
  ctx.beginPath();
  ctx.ellipse(0, 22 - hover, 16, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle BSS ambient rim aura
  ctx.fillStyle = `${token.color}42`;
  ctx.beginPath();
  ctx.roundRect(-22, -22, 44, 44, 11.5);
  ctx.fill();

  // Outer sculpted flat-beveled BSS token tile + bold black border
  ctx.fillStyle = token.color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.roundRect(-19, -19, 38, 38, 9.5);
  ctx.fill();
  ctx.stroke();

  // Crisp top gloss rim + dark contrasting icon well
  ctx.fillStyle = 'rgba(255, 255, 255, 0.44)';
  ctx.beginPath();
  ctx.roundRect(-16.5, -17.5, 33, 6.5, 4);
  ctx.fill();

  ctx.fillStyle = THEME.effects.tokenInnerBg;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-13.8, -13.8, 27.6, 27.6, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = token.color;
  ctx.strokeStyle = THEME.effects.tokenBg;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (token.kind === 'haste') {
    ctx.beginPath();
    ctx.moveTo(-7.5, -6.5);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-7.5, 6.5);
    ctx.moveTo(1.5, -6.5);
    ctx.lineTo(8, 0);
    ctx.lineTo(1.5, 6.5);
    ctx.stroke();
  } else if (token.kind === 'focus') {
    ctx.strokeStyle = '#A3E635';
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#A3E635';
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (token.kind === 'melody') {
    ctx.strokeStyle = '#F472B6';
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.arc(-4.2, 5.2, 3.4, 0, Math.PI * 2);
    ctx.arc(4.2, 3.2, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-1, 5.2);
    ctx.lineTo(-1, -7.5);
    ctx.lineTo(7.5, -9.5);
    ctx.lineTo(7.5, 3.2);
    ctx.stroke();
  } else if (token.kind === 'bomb') {
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.arc(-0.5, 2.5, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FDE047';
    ctx.beginPath();
    ctx.moveTo(2, -4);
    ctx.lineTo(6.5, -9.5);
    ctx.stroke();
  } else if (token.kind === 'honey_mark') {
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.quadraticCurveTo(8.5, 2, 0, 8.5);
    ctx.quadraticCurveTo(-8.5, 2, 0, -8.5);
    ctx.fill();
  } else if (token.kind === 'pollen_mark') {
    ctx.strokeStyle = '#FEF08A';
    ctx.beginPath();
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.arc(Math.cos(a) * 4.5, Math.sin(a) * 4.5, 2.7, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (token.kind === 'inspire') {
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? 9.5 : 4.2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (token.kind === 'tabby_love') {
    // Cat face + heart aura
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.moveTo(-7, -2);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-2, -5);
    ctx.lineTo(2, -5);
    ctx.lineTo(8, -9);
    ctx.lineTo(7, -2);
    ctx.quadraticCurveTo(8, 7, 0, 8.5);
    ctx.quadraticCurveTo(-8, 7, -7, -2);
    ctx.fill();
    ctx.fillStyle = '#1E1B4B';
    ctx.beginPath();
    ctx.arc(-2.6, 0, 1.4, 0, Math.PI * 2);
    ctx.arc(2.6, 0, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (token.kind === 'beamstorm') {
    // Sunburst photon rays
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 3, Math.sin(a) * 3);
      ctx.lineTo(Math.cos(a) * 9.5, Math.sin(a) * 9.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (token.kind === 'impale') {
    // Triple crimson vicious spikes
    ctx.fillStyle = '#F43F5E';
    for (const [ox, h] of [
      [-5.5, 7],
      [0, 10],
      [5.5, 7],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(ox - 2.8, 7);
      ctx.lineTo(ox, 7 - h * 1.6);
      ctx.lineTo(ox + 2.8, 7);
      ctx.closePath();
      ctx.fill();
    }
  } else if (token.kind === 'gumdrop_barrage') {
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.arc(-4.5, 3, 4.2, Math.PI, 0);
    ctx.arc(4.5, 3, 4.2, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#2DD4BF';
    ctx.beginPath();
    ctx.arc(0, -1, 4.5, Math.PI, 0);
    ctx.fill();
  } else if (token.kind === 'red_pulse' || token.kind === 'blue_pulse') {
    const col = token.kind === 'red_pulse' ? '#FB7185' : '#60A5FA';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (token.kind === 'tornado') {
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, -6, 8, 2.5, 0, 0, Math.PI * 2);
    ctx.moveTo(-6, -2);
    ctx.lineTo(6, -2);
    ctx.moveTo(-4, 2.5);
    ctx.lineTo(4, 2.5);
    ctx.moveTo(-1.5, 7);
    ctx.lineTo(1.5, 7);
    ctx.stroke();
  } else if (token.kind === 'festive_gift') {
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-7, -4, 14, 11);
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(-1.8, -4, 3.6, 11);
    ctx.fillRect(-7, 0, 14, 3);
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(-2.5, -6, 2.5, 0, Math.PI * 2);
    ctx.arc(2.5, -6, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (token.kind === 'mind_hack') {
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2;
    ctx.strokeRect(-7, -7, 14, 14);
    ctx.fillStyle = '#E879F9';
    ctx.fillRect(-4, -4, 4, 4);
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(1, 1, 4, 4);
  } else {
    // Blue / Red / White Boost crisp double chevron + dot
    ctx.fillStyle = token.color;
    ctx.beginPath();
    ctx.moveTo(0, -8.8);
    ctx.lineTo(7.8, 1);
    ctx.lineTo(3, 1);
    ctx.lineTo(3, 8.8);
    ctx.lineTo(-3, 8.8);
    ctx.lineTo(-3, 1);
    ctx.lineTo(-7.8, 1);
    ctx.closePath();
    ctx.fill();
  }

  ctx.font = '800 11px "Rubik", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = THEME.effects.tokenLabelStroke;
  ctx.lineWidth = 3.4;
  ctx.strokeText(token.label, 0, -25);
  ctx.fillStyle = THEME.effects.tokenLabel;
  ctx.fillText(token.label, 0, -25);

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

    const r = orb.radius;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.34)';
    ctx.beginPath();
    ctx.arc(ox, oy, r * 1.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = orb.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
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
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ox - r * 0.25, oy - r * 0.25, r * 0.3, 0, Math.PI * 2);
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

    if (sa.shape === 'magnet_circle' || sa.shape === 'pulse_ring') {
      const curR = sa.radius * (0.35 + p * 0.65);
      ctx.globalAlpha = (1 - p) * (sa.shape === 'pulse_ring' ? 0.3 : 0.22);
      ctx.beginPath();
      ctx.arc(0, 0, curR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.lineWidth = sa.shape === 'pulse_ring' ? 6 : 4.8;
      ctx.beginPath();
      ctx.arc(0, 0, curR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = (1 - p) * 0.6;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, curR * 0.65, 0, Math.PI * 2);
      ctx.stroke();
    } else if (sa.shape === 'wide_sector') {
      // 4-prong parallel rake sweep streaks
      ctx.save();
      ctx.rotate(sa.lookAngle);
      const curR = sa.radius * (0.42 + p * 0.58);
      ctx.globalAlpha = (1 - p) * 0.88;
      ctx.lineWidth = 4.6;
      for (let i = -1.5; i <= 1.5; i += 1) {
        const sy = i * 32;
        ctx.beginPath();
        ctx.moveTo(14, sy);
        ctx.lineTo(Math.max(30, curR - Math.abs(i) * 14), sy);
        ctx.stroke();
      }
      ctx.restore();
    } else if (sa.shape === 'long_cone') {
      const halfRad = ((sa.arcDeg * 0.5) * Math.PI) / 180;
      const startA = sa.lookAngle - halfRad;
      const endA = sa.lookAngle + halfRad;
      const curR = sa.radius * (0.45 + p * 0.55);

      ctx.globalAlpha = (1 - p) * 0.25;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, curR, startA, endA);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.lineWidth = 3.8;
      for (const band of [0.55, 0.8, 1.0]) {
        ctx.beginPath();
        ctx.arc(0, 0, curR * band, startA, endA);
        ctx.stroke();
      }
    } else if (sa.shape === 'narrow_fast' || sa.shape === 'scythe_arc') {
      const halfRad = ((sa.arcDeg * 0.5) * Math.PI) / 180;
      const startA = sa.lookAngle - halfRad;
      const endA = sa.lookAngle + halfRad;
      const curR = sa.radius * (0.5 + p * 0.5);

      ctx.globalAlpha = (1 - p) * (sa.shape === 'scythe_arc' ? 0.36 : 0.3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, curR, startA, endA);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = (1 - p) * 0.96;
      ctx.lineWidth = sa.shape === 'scythe_arc' ? 7.5 : 5.8;
      ctx.beginPath();
      ctx.arc(0, 0, curR, startA, endA);
      ctx.stroke();

      if (sa.shape === 'narrow_fast') {
        // Snip X-blades
        ctx.save();
        ctx.rotate(sa.lookAngle);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(8, -22 * (1 - p * 0.6));
        ctx.lineTo(curR * 0.92, 6 * (1 - p));
        ctx.moveTo(8, 22 * (1 - p * 0.6));
        ctx.lineTo(curR * 0.92, -6 * (1 - p));
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.globalAlpha = (1 - p) * 0.7;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.arc(0, 0, curR * 0.72, startA, endA);
        ctx.stroke();
      }
    } else if (sa.shape === 'petal_wave') {
      const halfRad = ((sa.arcDeg * 0.5) * Math.PI) / 180;
      const startA = sa.lookAngle - halfRad;
      const endA = sa.lookAngle + halfRad;
      const curR = sa.radius * (0.4 + p * 0.6);

      ctx.globalAlpha = (1 - p) * 0.3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, curR, startA, endA);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = (1 - p) * 0.92;
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.arc(0, 0, curR, startA, endA);
      ctx.stroke();

      ctx.globalAlpha = (1 - p) * 0.88;
      for (let i = -2; i <= 2; i++) {
        const a = sa.lookAngle + (i * halfRad) / 2.2;
        ctx.beginPath();
        ctx.ellipse(
          Math.cos(a) * curR * 0.88,
          Math.sin(a) * curR * 0.88,
          6.8,
          3.6,
          a,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    } else {
      const halfRad = ((sa.arcDeg * 0.5) * Math.PI) / 180;
      const startA = sa.lookAngle - halfRad;
      const endA = sa.lookAngle + halfRad;
      const curR = sa.radius * (0.45 + p * 0.55);

      ctx.globalAlpha = (1 - p) * 0.28;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, curR, startA, endA);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.lineWidth = sa.shape === 'super_sector' ? 6.5 : 4.8;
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
    ctx.globalAlpha = (sw.life / Math.max(0.01, sw.maxLife)) * 0.85;
    ctx.lineWidth = 4.4;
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
    ctx.lineWidth = 5.4;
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
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(bf.x - 3 * flap, bf.y, 4.2 * flap + 1.2, 2.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(bf.x + 3 * flap, bf.y, 4.2 * flap + 1.2, 2.5, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  for (const p of particles) {
    if (!p.active) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / Math.max(0.01, p.maxLife)));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 0.58, 0, Math.PI * 2);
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
    ctx.lineWidth = 4.2;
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

export function drawBossTelegraphs(
  ctx: CanvasRenderingContext2D,
  strikes: TelegraphStrike[],
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
) {
  for (const s of strikes) {
    if (!s.active) continue;
    const shape = s.shape ?? 'circle';
    const minX = shape === 'line' && s.endX !== undefined ? Math.min(s.x, s.endX) : s.x;
    const maxX = shape === 'line' && s.endX !== undefined ? Math.max(s.x, s.endX) : s.x;
    const minY = shape === 'line' && s.endY !== undefined ? Math.min(s.y, s.endY) : s.y;
    const maxY = shape === 'line' && s.endY !== undefined ? Math.max(s.y, s.endY) : s.y;
    const pad = shape === 'line' ? (s.width ?? 52) * 0.75 + 24 : s.radius + 16;

    if (
      maxX + pad < viewMinX ||
      minX - pad > viewMaxX ||
      maxY + pad < viewMinY ||
      minY - pad > viewMaxY
    ) {
      continue;
    }

    const p = Math.max(0, Math.min(1, s.progress / Math.max(0.05, s.duration)));
    ctx.save();

    if (shape === 'line' && s.endX !== undefined && s.endY !== undefined) {
      const dx = s.endX - s.x;
      const dy = s.endY - s.y;
      const len = Math.max(20, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);
      const w = s.width ?? 52;

      ctx.translate(s.x, s.y);
      ctx.rotate(ang);

      ctx.fillStyle = THEME.effects.telegraphFill;
      ctx.beginPath();
      ctx.roundRect(0, -w * 0.5, len, w, 10);
      ctx.fill();

      ctx.fillStyle = s.color;
      ctx.globalAlpha = 0.34;
      ctx.beginPath();
      ctx.roundRect(0, -w * 0.5, Math.max(10, len * p), w, 10);
      ctx.fill();

      ctx.globalAlpha = 0.94;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.roundRect(0, -w * 0.5, len, w, 10);
      ctx.stroke();
      ctx.setLineDash([]);

      // Directional chevrons inside lane
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 0.75;
      for (let cx = 28; cx < len - 18; cx += 42) {
        ctx.beginPath();
        ctx.moveTo(cx - 7, -8);
        ctx.lineTo(cx + 3, 0);
        ctx.lineTo(cx - 7, 8);
        ctx.stroke();
      }
    } else if (shape === 'cross') {
      ctx.translate(s.x, s.y);
      const arm = s.radius * 0.94;
      const laneW = 26;

      for (const rot of [Math.PI * 0.25, -Math.PI * 0.25]) {
        ctx.save();
        ctx.rotate(rot);
        ctx.fillStyle = THEME.effects.telegraphFill;
        ctx.beginPath();
        ctx.roundRect(-arm, -laneW * 0.5, arm * 2, laneW, 8);
        ctx.fill();

        ctx.fillStyle = s.color;
        ctx.globalAlpha = 0.36;
        ctx.beginPath();
        ctx.roundRect(-arm * p, -laneW * 0.5, arm * 2 * p, laneW, 8);
        ctx.fill();

        ctx.globalAlpha = 0.94;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(-arm, -laneW * 0.5, arm * 2, laneW, 8);
        ctx.stroke();
        ctx.restore();
      }

      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = THEME.effects.telegraphRing;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (shape === 'ring') {
      ctx.translate(s.x, s.y);
      ctx.fillStyle = THEME.effects.telegraphFill;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = s.color;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(8, s.radius * p), 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([9, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 14px "Rubik", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 0);
    } else {
      ctx.translate(s.x, s.y);
      ctx.fillStyle = s.isWind ? THEME.effects.telegraphWindFill : THEME.effects.telegraphFill;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = s.color;
      ctx.globalAlpha = 0.34;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, s.radius * p), 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = s.isWind ? THEME.effects.telegraphWindRing : s.color;
      ctx.lineWidth = 3.2;
      ctx.setLineDash([9, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Subtle inner danger dot
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export function drawFieldStingers(
  ctx: CanvasRenderingContext2D,
  stingers: FieldStingerEntity[],
  elapsedSec: number,
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
) {
  for (const st of stingers) {
    if (
      st.x < viewMinX - 50 ||
      st.x > viewMaxX + 50 ||
      st.y < viewMinY - 50 ||
      st.y > viewMaxY + 50
    ) {
      continue;
    }
    const bob = Math.sin(elapsedSec * 4 + st.pulse) * 4;
    const pulseR = 30 + Math.sin(elapsedSec * 5 + st.pulse) * 4.5;
    ctx.save();
    ctx.translate(st.x, st.y);

    ctx.fillStyle = THEME.effects.stingerGlow;
    ctx.beginPath();
    ctx.ellipse(0, 14, pulseR, pulseR * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);
    ctx.fillStyle = THEME.effects.stingerCore;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12.5, 12);
    ctx.lineTo(0, -34);
    ctx.lineTo(12.5, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = THEME.effects.stingerTip;
    ctx.beginPath();
    ctx.moveTo(-5, -2);
    ctx.lineTo(0, -30);
    ctx.lineTo(5, -2);
    ctx.closePath();
    ctx.fill();

    ctx.font = '800 11px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = THEME.effects.tokenLabelStroke;
    ctx.lineWidth = 3.4;
    ctx.strokeText('Шип! (коснись)', 0, -40);
    ctx.fillStyle = '#FECDD3';
    ctx.fillText('Шип! (коснись)', 0, -40);

    ctx.restore();
  }
}

export function drawActiveSprout(
  ctx: CanvasRenderingContext2D,
  sprout: ActiveSproutEntity | null,
  elapsedSec: number,
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
) {
  if (!sprout) return;
  if (
    sprout.x < viewMinX - 100 ||
    sprout.x > viewMaxX + 100 ||
    sprout.y < viewMinY - 100 ||
    sprout.y > viewMaxY + 100
  ) {
    return;
  }

  const tier = SPROUT_TIER_BY_ID[sprout.tierId];
  const progress = Math.max(
    0,
    Math.min(1, 1 - sprout.pollenRemaining / Math.max(1, sprout.pollenMax)),
  );
  const pulse = 1 + Math.sin(elapsedSec * 4.5 + sprout.pulse) * 0.06 + sprout.popHit * 0.28;

  ctx.save();
  ctx.translate(sprout.x, sprout.y);

  // Glowing field aura ring
  ctx.fillStyle = tier.glowColor;
  ctx.beginPath();
  ctx.ellipse(0, 10, 42 * pulse, 21 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(pulse * 1.15, pulse * 1.15);

  ctx.fillStyle = THEME.characters.shadow;
  ctx.beginPath();
  ctx.ellipse(0, 11, 24, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outlined Sprout stem & curved dual leaves
  ctx.fillStyle = '#16A34A';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-4.5, -24, 9, 32, 4.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.ellipse(-16, -15, 14, 7, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(16, -15, 14, 7, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing sprout bulb with crisp outline, spots & gloss
  const bulbR = 14.5 + progress * 4.5;
  ctx.fillStyle = tier.color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -30, bulbR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.beginPath();
  ctx.arc(-4.5, -35, 5.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  ctx.save();
  ctx.translate(sprout.x, sprout.y - 62);
  const barW = 104;
  ctx.fillStyle = THEME.world.planterBarBg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-barW * 0.5, -6, barW, 11, 5.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = tier.color;
  ctx.beginPath();
  ctx.roundRect(-barW * 0.5 + 1.5, -4.5, Math.max(6, (barW - 3) * progress), 8, 4);
  ctx.fill();

  ctx.font = '800 11px "Rubik", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = THEME.effects.tokenLabelStroke;
  ctx.lineWidth = 3.4;
  const label = `${tier.name}: ${formatNum(Math.ceil(sprout.pollenRemaining))}`;
  ctx.strokeText(label, 0, -13);
  ctx.fillStyle = tier.color;
  ctx.fillText(label, 0, -13);
  ctx.restore();
}

export function drawHoneystormSkyAndDrops(
  ctx: CanvasRenderingContext2D,
  drops: HoneyDropEntity[],
  honeystormActive: boolean,
  elapsedSec: number,
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
) {
  for (const drop of drops) {
    if (
      drop.x < viewMinX - 50 ||
      drop.x > viewMaxX + 50 ||
      drop.y < viewMinY - 140 ||
      drop.y > viewMaxY + 50
    ) {
      continue;
    }

    const yOffset = (1 - drop.fallProgress) * -140;
    const hover = drop.fallProgress >= 1 ? Math.sin(drop.pulse) * 3.5 : 0;

    ctx.save();
    ctx.translate(drop.x, drop.y);

    ctx.fillStyle = THEME.effects.tokenShadow;
    ctx.beginPath();
    ctx.ellipse(0, 11, 11 * drop.fallProgress + 4.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, yOffset + hover);
    ctx.fillStyle = THEME.effects.honeyDropCore;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.quadraticCurveTo(13.5, 2, 0, 13.5);
    ctx.quadraticCurveTo(-13.5, 2, 0, -16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = THEME.effects.honeyDropShine;
    ctx.beginPath();
    ctx.ellipse(-3.2, 0, 2.8, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  if (honeystormActive) {
    ctx.save();
    ctx.strokeStyle = THEME.effects.honeystormStreak;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    const w = viewMaxX - viewMinX;
    const h = viewMaxY - viewMinY;
    for (let i = 0; i < 26; i++) {
      const rx = viewMinX + (((i * 197 + elapsedSec * 120) % w) + w) % w;
      const ry = viewMinY + (((i * 251 + elapsedSec * 460) % h) + h) % h;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 20);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawStickBugAndTotems(
  ctx: CanvasRenderingContext2D,
  stickBug: StickBugEntity | null,
  totems: StickTotemEntity[],
  elapsedSec: number,
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
) {
  for (const t of totems) {
    if (
      t.hp <= 0 ||
      t.x < viewMinX - 60 ||
      t.x > viewMaxX + 60 ||
      t.y < viewMinY - 60 ||
      t.y > viewMaxY + 60
    ) {
      continue;
    }
    const pulse = 1 + Math.sin(t.pulse) * 0.06;
    ctx.save();
    ctx.translate(t.x, t.y);

    ctx.fillStyle = 'rgba(132, 204, 22, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 28 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = t.hitFlash > 0 ? THEME.characters.mobHitFlash : THEME.effects.stickTotemWood;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-12, -33, 24, 43, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = THEME.effects.stickTotemGlow;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -16, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const hpRatio = Math.max(0, Math.min(1, t.hp / Math.max(1, t.maxHp)));
    ctx.fillStyle = THEME.characters.mobHpBg;
    ctx.beginPath();
    ctx.roundRect(-22, -45, 44, 6.5, 3);
    ctx.fill();
    ctx.fillStyle = THEME.effects.stickTotemGlow;
    ctx.beginPath();
    ctx.roundRect(-20.5, -43.5, 41 * hpRatio, 4, 2);
    ctx.fill();

    ctx.font = '800 10px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = THEME.effects.tokenLabelStroke;
    ctx.lineWidth = 3.2;
    ctx.strokeText('Тотем защиты', 0, -51);
    ctx.fillStyle = '#BEF264';
    ctx.fillText('Тотем защиты', 0, -51);

    ctx.restore();
  }

  if (!stickBug || !stickBug.active) return;
  if (
    stickBug.x < viewMinX - 100 ||
    stickBug.x > viewMaxX + 100 ||
    stickBug.y < viewMinY - 100 ||
    stickBug.y > viewMaxY + 100
  ) {
    return;
  }

  const sway = Math.sin(elapsedSec * 5) * 4.5;
  const hasShield = totems.some((t) => t.hp > 0);
  ctx.save();
  ctx.translate(stickBug.x, stickBug.y);

  ctx.fillStyle = THEME.characters.shadow;
  ctx.beginPath();
  ctx.ellipse(0, 20, 34, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  if (hasShield) {
    ctx.strokeStyle = 'rgba(132, 204, 22, 0.8)';
    ctx.lineWidth = 3.4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, -14, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const bodyColor =
    stickBug.hitFlash > 0 ? THEME.characters.mobHitFlash : THEME.effects.stickBugBody;
  const hiColor =
    stickBug.hitFlash > 0 ? THEME.characters.mobHitFlash : THEME.effects.stickBugHighlight;

  // Outlined twig legs
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 6, -4);
    ctx.lineTo(side * 27, 15 + sway * 0.4 * side);
    ctx.moveTo(side * 6, -20);
    ctx.lineTo(side * 29, -4 - sway * 0.4 * side);
    ctx.stroke();
  }
  ctx.strokeStyle = bodyColor;
  ctx.lineWidth = 4.2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 6, -4);
    ctx.lineTo(side * 27, 15 + sway * 0.4 * side);
    ctx.moveTo(side * 6, -20);
    ctx.lineTo(side * 29, -4 - sway * 0.4 * side);
    ctx.stroke();
  }

  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-9.5, -36, 19, 46, 9);
  ctx.fill();
  ctx.stroke();

  // Leaf sprouts on stick body
  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.ellipse(-11, -18, 6, 3, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hiColor;
  ctx.beginPath();
  ctx.roundRect(-6, -48, 12, 18, 5.5);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = hiColor;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-3.2, -46);
  ctx.lineTo(-11, -60 + sway * 0.3);
  ctx.moveTo(3.2, -46);
  ctx.lineTo(11, -60 - sway * 0.3);
  ctx.stroke();

  ctx.fillStyle = THEME.effects.stickBugEye;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(-3.5, -39, 2.5, 0, Math.PI * 2);
  ctx.arc(3.5, -39, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const ratio = Math.max(0, Math.min(1, stickBug.hp / Math.max(1, stickBug.maxHp)));
  ctx.fillStyle = THEME.characters.mobHpBg;
  ctx.beginPath();
  ctx.roundRect(-38, -70, 76, 8.5, 4.2);
  ctx.fill();
  ctx.fillStyle = hasShield ? '#A3E635' : '#84CC16';
  ctx.beginPath();
  ctx.roundRect(-36.5, -68.5, 73 * ratio, 5.5, 2.8);
  ctx.fill();

  ctx.font = '800 11.5px "Rubik", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = THEME.effects.tokenLabelStroke;
  ctx.lineWidth = 3.4;
  const tag = hasShield ? 'Палочник (Щит тотемов!)' : `Жук-палочник · В${stickBug.wave}`;
  ctx.strokeText(tag, 0, -78);
  ctx.fillStyle = '#BEF264';
  ctx.fillText(tag, 0, -78);

  ctx.restore();
}

export function drawMeteorShowerDrops(
  ctx: CanvasRenderingContext2D,
  meteors: MeteorDropEntity[],
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
  elapsedSec: number,
) {
  if (meteors.length === 0) return;
  ctx.save();
  for (const m of meteors) {
    if (
      m.x < viewMinX - 90 ||
      m.x > viewMaxX + 90 ||
      m.y < viewMinY - 240 ||
      m.y > viewMaxY + 90
    ) {
      continue;
    }

    if (!m.landed) {
      const p = Math.max(0, Math.min(1, m.fallProgress));
      ctx.fillStyle = THEME.effects.meteorShadow;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = THEME.effects.meteorRing;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius * (0.35 + p * 0.65), 0, Math.PI * 2);
      ctx.stroke();

      const dropY = m.y - (1 - p) * 260;
      const dropX = m.x + (1 - p) * 60;
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.65)';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(dropX + 20, dropY - 50);
      ctx.lineTo(dropX, dropY);
      ctx.stroke();

      ctx.fillStyle = THEME.effects.meteorCore;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(dropX, dropY, 14.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = THEME.effects.meteorGlow;
      ctx.beginPath();
      ctx.arc(dropX - 3.5, dropY - 3.5, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const bob = Math.sin(elapsedSec * 5 + m.pulse) * 3;
      const fade = Math.min(1, m.collectLife / 1.4);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(m.x, m.y + bob);

      ctx.fillStyle = 'rgba(192, 132, 252, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, 25, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.effects.meteorCore;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(13.5, 0);
      ctx.lineTo(0, 16);
      ctx.lineTo(-13.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = THEME.effects.meteorGlow;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }
  ctx.restore();
}

export function drawGumdropRainDrops(
  ctx: CanvasRenderingContext2D,
  gumdrops: GumdropDropEntity[],
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
) {
  if (gumdrops.length === 0) return;
  ctx.save();
  for (const drop of gumdrops) {
    if (
      drop.x < viewMinX - 50 ||
      drop.x > viewMaxX + 50 ||
      drop.y < viewMinY - 160 ||
      drop.y > viewMaxY + 50
    ) {
      continue;
    }
    const fallOffset = (1 - Math.min(1, drop.fallProgress)) * 130;
    const drawY = drop.y - fallOffset;
    const alpha = drop.fallProgress >= 1 ? Math.min(1, drop.life / 1.5) : 0.94;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = THEME.effects.tokenShadow;
    ctx.beginPath();
    ctx.ellipse(drop.x, drop.y + 8, 11.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = drop.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(drop.x - 10.5, drawY + 6);
    ctx.quadraticCurveTo(drop.x - 9, drawY - 12.5, drop.x, drawY - 12.5);
    ctx.quadraticCurveTo(drop.x + 9, drawY - 12.5, drop.x + 10.5, drawY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.beginPath();
    ctx.ellipse(drop.x - 3.2, drawY - 5, 3.4, 2.2, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawHiveReturnArrow(
  ctx: CanvasRenderingContext2D,
  playerX: number,
  playerY: number,
  elapsedSec: number,
) {
  const dx = HIVE_PLAZA.padX - playerX;
  const dy = HIVE_PLAZA.padY - playerY;
  const dist = Math.hypot(dx, dy);
  if (dist < 130) return;

  const angle = Math.atan2(dy, dx);
  const pulse = 74 + Math.sin(elapsedSec * 7) * 6;
  const ax = playerX + Math.cos(angle) * pulse;
  const ay = playerY + Math.sin(angle) * pulse;

  ctx.save();
  ctx.translate(ax, ay);

  ctx.save();
  ctx.rotate(angle);
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-8, -12);
  ctx.lineTo(-3, -4);
  ctx.lineTo(-16, -4);
  ctx.lineTo(-16, 4);
  ctx.lineTo(-3, 4);
  ctx.lineTo(-8, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.font = '900 10.5px "Rubik", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.strokeText('К УЛЬЮ', 0, -18);
  ctx.fillStyle = '#FEF08A';
  ctx.fillText('К УЛЬЮ', 0, -18);
  ctx.restore();
}
