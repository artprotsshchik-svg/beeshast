import { SPROUT_TIER_BY_ID } from '../catalog';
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

  if (tool.shape === 'magnet_circle' || tool.shape === 'pulse_ring') {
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

    if (sa.shape === 'magnet_circle' || sa.shape === 'pulse_ring') {
      // Expanding circle / pulse wave
      const curR = sa.radius * (0.35 + p * 0.65);
      ctx.globalAlpha = (1 - p) * (sa.shape === 'pulse_ring' ? 0.28 : 0.2);
      ctx.beginPath();
      ctx.arc(0, 0, curR, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = (1 - p) * 0.88;
      ctx.lineWidth = sa.shape === 'pulse_ring' ? 5.5 : 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, curR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = (1 - p) * 0.58;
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
    } else if (sa.shape === 'narrow_fast' || sa.shape === 'scythe_arc') {
      // Fast crescent slash arc for clippers & scythes
      const halfRad = ((sa.arcDeg * 0.5) * Math.PI) / 180;
      const startA = sa.lookAngle - halfRad;
      const endA = sa.lookAngle + halfRad;
      const curR = sa.radius * (0.5 + p * 0.5);

      ctx.globalAlpha = (1 - p) * (sa.shape === 'scythe_arc' ? 0.34 : 0.28);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, curR, startA, endA);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = (1 - p) * 0.94;
      ctx.lineWidth = sa.shape === 'scythe_arc' ? 7 : 5.5;
      ctx.beginPath();
      ctx.arc(0, 0, curR, startA, endA);
      ctx.stroke();

      ctx.globalAlpha = (1 - p) * 0.68;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, curR * 0.72, startA, endA);
      ctx.stroke();
    } else if (sa.shape === 'petal_wave') {
      // Petal wave + spinning blossom arcs
      const halfRad = ((sa.arcDeg * 0.5) * Math.PI) / 180;
      const startA = sa.lookAngle - halfRad;
      const endA = sa.lookAngle + halfRad;
      const curR = sa.radius * (0.4 + p * 0.6);

      ctx.globalAlpha = (1 - p) * 0.28;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, curR, startA, endA);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, curR, startA, endA);
      ctx.stroke();

      ctx.globalAlpha = (1 - p) * 0.85;
      for (let i = -2; i <= 2; i++) {
        const a = sa.lookAngle + (i * halfRad) / 2.2;
        ctx.beginPath();
        ctx.ellipse(
          Math.cos(a) * curR * 0.88,
          Math.sin(a) * curR * 0.88,
          6,
          3.2,
          a,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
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
    if (
      s.x + s.radius < viewMinX ||
      s.x - s.radius > viewMaxX ||
      s.y + s.radius < viewMinY ||
      s.y - s.radius > viewMaxY
    ) {
      continue;
    }
    const p = Math.max(0, Math.min(1, s.progress / Math.max(0.05, s.duration)));
    ctx.save();
    ctx.translate(s.x, s.y);

    ctx.fillStyle = s.isWind ? THEME.effects.telegraphWindFill : THEME.effects.telegraphFill;
    ctx.beginPath();
    ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = s.color;
    ctx.globalAlpha = 0.26;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, s.radius * p), 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = s.isWind ? THEME.effects.telegraphWindRing : THEME.effects.telegraphRing;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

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
      st.x < viewMinX - 40 ||
      st.x > viewMaxX + 40 ||
      st.y < viewMinY - 40 ||
      st.y > viewMaxY + 40
    ) {
      continue;
    }
    const bob = Math.sin(elapsedSec * 4 + st.pulse) * 3.5;
    const pulseR = 26 + Math.sin(elapsedSec * 5 + st.pulse) * 4;
    ctx.save();
    ctx.translate(st.x, st.y);

    ctx.fillStyle = THEME.effects.stingerGlow;
    ctx.beginPath();
    ctx.ellipse(0, 12, pulseR, pulseR * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);
    ctx.fillStyle = THEME.effects.stingerCore;
    ctx.beginPath();
    ctx.moveTo(-10, 10);
    ctx.lineTo(0, -28);
    ctx.lineTo(10, 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = THEME.effects.stingerTip;
    ctx.beginPath();
    ctx.moveTo(-4.5, -2);
    ctx.lineTo(0, -26);
    ctx.lineTo(4.5, -2);
    ctx.closePath();
    ctx.fill();

    ctx.font = '800 10.5px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = THEME.effects.tokenLabelStroke;
    ctx.lineWidth = 3.2;
    ctx.strokeText('Шип! (коснись)', 0, -34);
    ctx.fillStyle = '#FECDD3';
    ctx.fillText('Шип! (коснись)', 0, -34);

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
    sprout.x < viewMinX - 80 ||
    sprout.x > viewMaxX + 80 ||
    sprout.y < viewMinY - 80 ||
    sprout.y > viewMaxY + 80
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
  ctx.ellipse(0, 8, 36 * pulse, 18 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(pulse, pulse);

  // Soft base shadow
  ctx.fillStyle = THEME.characters.shadow;
  ctx.beginPath();
  ctx.ellipse(0, 10, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sprout stem & curved leaves (flat Roblox-plastic)
  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.roundRect(-4, -22, 8, 30, 4);
  ctx.fill();

  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.ellipse(-15, -14, 13, 6.5, -0.45, 0, Math.PI * 2);
  ctx.ellipse(15, -14, 13, 6.5, 0.45, 0, Math.PI * 2);
  ctx.fill();

  // Glowing sprout bulb
  ctx.fillStyle = tier.color;
  ctx.beginPath();
  ctx.arc(0, -28, 13 + progress * 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.beginPath();
  ctx.arc(-4, -32, 4.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Floating bar & label above sprout (unscaled)
  ctx.save();
  ctx.translate(sprout.x, sprout.y - 54);
  const barW = 92;
  ctx.fillStyle = THEME.world.planterBarBg;
  ctx.beginPath();
  ctx.roundRect(-barW * 0.5, -6, barW, 10, 5);
  ctx.fill();

  ctx.fillStyle = tier.color;
  ctx.beginPath();
  ctx.roundRect(-barW * 0.5 + 1.5, -4.5, Math.max(6, (barW - 3) * progress), 7, 3.5);
  ctx.fill();

  ctx.font = '800 10.5px "Rubik", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = THEME.effects.tokenLabelStroke;
  ctx.lineWidth = 3.2;
  const label = `${tier.name}: ${formatNum(Math.ceil(sprout.pollenRemaining))}`;
  ctx.strokeText(label, 0, -12);
  ctx.fillStyle = tier.color;
  ctx.fillText(label, 0, -12);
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
      drop.x < viewMinX - 40 ||
      drop.x > viewMaxX + 40 ||
      drop.y < viewMinY - 120 ||
      drop.y > viewMaxY + 40
    ) {
      continue;
    }

    const yOffset = (1 - drop.fallProgress) * -130;
    const hover = drop.fallProgress >= 1 ? Math.sin(drop.pulse) * 3 : 0;

    ctx.save();
    ctx.translate(drop.x, drop.y);

    ctx.fillStyle = THEME.effects.tokenShadow;
    ctx.beginPath();
    ctx.ellipse(0, 10, 10 * drop.fallProgress + 4, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, yOffset + hover);
    ctx.fillStyle = THEME.effects.honeyDropCore;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(12, 2, 0, 12);
    ctx.quadraticCurveTo(-12, 2, 0, -14);
    ctx.fill();

    ctx.fillStyle = THEME.effects.honeyDropShine;
    ctx.beginPath();
    ctx.ellipse(-3, 0, 2.6, 4.5, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  if (honeystormActive) {
    ctx.save();
    ctx.strokeStyle = THEME.effects.honeystormStreak;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    const w = viewMaxX - viewMinX;
    const h = viewMaxY - viewMinY;
    for (let i = 0; i < 22; i++) {
      const rx = viewMinX + (((i * 197 + elapsedSec * 120) % w) + w) % w;
      const ry = viewMinY + (((i * 251 + elapsedSec * 460) % h) + h) % h;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 18);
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
      t.x < viewMinX - 50 ||
      t.x > viewMaxX + 50 ||
      t.y < viewMinY - 50 ||
      t.y > viewMaxY + 50
    ) {
      continue;
    }
    const pulse = 1 + Math.sin(t.pulse) * 0.05;
    ctx.save();
    ctx.translate(t.x, t.y);

    ctx.fillStyle = 'rgba(132, 204, 22, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 24 * pulse, 11 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = t.hitFlash > 0 ? THEME.characters.mobHitFlash : THEME.effects.stickTotemWood;
    ctx.beginPath();
    ctx.roundRect(-10, -28, 20, 38, 6);
    ctx.fill();

    ctx.fillStyle = THEME.effects.stickTotemGlow;
    ctx.beginPath();
    ctx.arc(0, -14, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // HP bar
    const hpRatio = Math.max(0, Math.min(1, t.hp / Math.max(1, t.maxHp)));
    ctx.fillStyle = THEME.characters.mobHpBg;
    ctx.beginPath();
    ctx.roundRect(-20, -40, 40, 6, 3);
    ctx.fill();
    ctx.fillStyle = THEME.effects.stickTotemGlow;
    ctx.beginPath();
    ctx.roundRect(-19, -39, 38 * hpRatio, 4, 2);
    ctx.fill();

    ctx.font = '800 9.5px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = THEME.effects.tokenLabelStroke;
    ctx.lineWidth = 3;
    ctx.strokeText('Тотем защиты', 0, -46);
    ctx.fillStyle = '#BEF264';
    ctx.fillText('Тотем защиты', 0, -46);

    ctx.restore();
  }

  if (!stickBug || !stickBug.active) return;
  if (
    stickBug.x < viewMinX - 80 ||
    stickBug.x > viewMaxX + 80 ||
    stickBug.y < viewMinY - 80 ||
    stickBug.y > viewMaxY + 80
  ) {
    return;
  }

  const sway = Math.sin(elapsedSec * 5) * 4;
  const hasShield = totems.some((t) => t.hp > 0);
  ctx.save();
  ctx.translate(stickBug.x, stickBug.y);

  ctx.fillStyle = THEME.characters.shadow;
  ctx.beginPath();
  ctx.ellipse(0, 18, 30, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  if (hasShield) {
    ctx.strokeStyle = 'rgba(132, 204, 22, 0.78)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, -12, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const bodyColor =
    stickBug.hitFlash > 0 ? THEME.characters.mobHitFlash : THEME.effects.stickBugBody;
  const hiColor =
    stickBug.hitFlash > 0 ? THEME.characters.mobHitFlash : THEME.effects.stickBugHighlight;

  // Slender Stick Bug legs
  ctx.strokeStyle = bodyColor;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 6, -4);
    ctx.lineTo(side * 22, 12 + sway * 0.4 * side);
    ctx.moveTo(side * 6, -18);
    ctx.lineTo(side * 24, -4 - sway * 0.4 * side);
    ctx.stroke();
  }

  // Segmented tall torso & head
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.roundRect(-8, -32, 16, 42, 8);
  ctx.fill();

  ctx.fillStyle = hiColor;
  ctx.beginPath();
  ctx.roundRect(-5, -42, 10, 16, 5);
  ctx.fill();

  // Antennae
  ctx.strokeStyle = hiColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-3, -41);
  ctx.lineTo(-10, -54 + sway * 0.3);
  ctx.moveTo(3, -41);
  ctx.lineTo(10, -54 - sway * 0.3);
  ctx.stroke();

  // Eyes
  ctx.fillStyle = THEME.effects.stickBugEye;
  ctx.beginPath();
  ctx.arc(-3.2, -35, 2.2, 0, Math.PI * 2);
  ctx.arc(3.2, -35, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // HP bar
  const ratio = Math.max(0, Math.min(1, stickBug.hp / Math.max(1, stickBug.maxHp)));
  ctx.fillStyle = THEME.characters.mobHpBg;
  ctx.beginPath();
  ctx.roundRect(-34, -64, 68, 8, 4);
  ctx.fill();
  ctx.fillStyle = hasShield ? '#A3E635' : '#84CC16';
  ctx.beginPath();
  ctx.roundRect(-32.5, -62.5, 65 * ratio, 5, 2.5);
  ctx.fill();

  ctx.font = '800 11px "Rubik", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = THEME.effects.tokenLabelStroke;
  ctx.lineWidth = 3.2;
  const tag = hasShield ? 'Палочник (Щит тотемов!)' : `Жук-палочник · В${stickBug.wave}`;
  ctx.strokeText(tag, 0, -71);
  ctx.fillStyle = '#BEF264';
  ctx.fillText(tag, 0, -71);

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
      m.x < viewMinX - 80 ||
      m.x > viewMaxX + 80 ||
      m.y < viewMinY - 220 ||
      m.y > viewMaxY + 80
    ) {
      continue;
    }

    if (!m.landed) {
      const p = Math.max(0, Math.min(1, m.fallProgress));
      // Ground purple target zone
      ctx.fillStyle = THEME.effects.meteorShadow;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = THEME.effects.meteorRing;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius * (0.35 + p * 0.65), 0, Math.PI * 2);
      ctx.stroke();

      // Falling star-meteor trail
      const dropY = m.y - (1 - p) * 240;
      const dropX = m.x + (1 - p) * 55;
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.55)';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(dropX + 18, dropY - 46);
      ctx.lineTo(dropX, dropY);
      ctx.stroke();

      ctx.fillStyle = THEME.effects.meteorCore;
      ctx.beginPath();
      ctx.arc(dropX, dropY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = THEME.effects.meteorGlow;
      ctx.beginPath();
      ctx.arc(dropX - 3, dropY - 3, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const bob = Math.sin(elapsedSec * 5 + m.pulse) * 2.5;
      const fade = Math.min(1, m.collectLife / 1.4);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(m.x, m.y + bob);

      // Soft starlight halo
      ctx.fillStyle = 'rgba(192, 132, 252, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();

      // Glowing mythic crystal core
      ctx.fillStyle = THEME.effects.meteorCore;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(12, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = THEME.effects.meteorGlow;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(6, 0);
      ctx.lineTo(0, 7);
      ctx.lineTo(-6, 0);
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
    const fallOffset = (1 - Math.min(1, drop.fallProgress)) * 120;
    const drawY = drop.y - fallOffset;
    const alpha = drop.fallProgress >= 1 ? Math.min(1, drop.life / 1.5) : 0.92;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = THEME.effects.tokenShadow;
    ctx.beginPath();
    ctx.ellipse(drop.x, drop.y + 7, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rounded candy gumdrop dome
    ctx.fillStyle = drop.color;
    ctx.beginPath();
    ctx.moveTo(drop.x - 9, drawY + 5);
    ctx.quadraticCurveTo(drop.x - 8, drawY - 11, drop.x, drawY - 11);
    ctx.quadraticCurveTo(drop.x + 8, drawY - 11, drop.x + 9, drawY + 5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(drop.x - 2.8, drawY - 4.5, 3, 2, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawBeesmasSnow(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsedSec: number,
) {
  ctx.save();
  ctx.fillStyle = THEME.effects.beesmasTint;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = THEME.effects.beesmasSnow;
  const count = 42;
  for (let i = 0; i < count; i++) {
    const seedX = (i * 197.3 + 41) % 1000;
    const seedY = (i * 313.7 + 89) % 1000;
    const speed = 28 + (i % 5) * 11;
    const drift = Math.sin(elapsedSec * (0.9 + (i % 3) * 0.3) + i) * 22;
    const x = (((seedX / 1000) * width + drift + elapsedSec * 12) % width + width) % width;
    const y = (((seedY / 1000) * height + elapsedSec * speed) % height + height) % height;
    const radius = 2 + (i % 3) * 1.1;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

