import {
  ANT_MOB_BY_KIND,
  BEE_MUTATION_META,
  BEE_SPECIES,
  BEEQUIP_BY_ID,
  BELT_BY_ID,
  BOOTS_BY_ID,
  BOSS_BY_ID,
  GUARD_BY_ID,
  HIVE_PLAZA,
  MASK_BY_ID,
  MAX_HIVE_SLOTS,
  MOBS,
  ROBO_MOBS,
} from '../catalog';
import {
  getActiveBuffStacks,
  getBackpack,
  getBackpackCapacity,
  getCurrentTool,
  getEquippedBeequipForBee,
  getHiveSlotMap,
} from '../logic';
import { HIVE_ZONE_RADIUS, THEME } from '../theme';
import type {
  ActiveBuffs,
  BeequipId,
  BeeSpeciesId,
  BossKind,
  GameSaveState,
  MobKind,
  PollenByColor,
  ToolDef,
} from '../types';
import type {
  AntChallengeMobEntity,
  BeeActor,
  BossEntity,
  FlowerEntity,
  MobEntity,
  RoboMobEntity,
} from './types';

const INK = '#23170F';

export interface EntityInfoHotspot {
  x: number;
  y: number;
  r: number;
  kind: MobKind | BossKind;
  isBoss: boolean;
  level: number;
}

let frameEntityHotspots: EntityInfoHotspot[] = [];

export function clearEntityInfoHotspots() {
  frameEntityHotspots = [];
}

export function getEntityInfoHotspots(): ReadonlyArray<EntityInfoHotspot> {
  return frameEntityHotspots;
}

const SPRITE_DPR = 2;
const beeBodySpriteCache = new Map<string, HTMLCanvasElement>();
const hiveCellSpriteCache = new Map<string, HTMLCanvasElement>();
const hiveWallSpriteCache = new Map<number, HTMLCanvasElement>();
const mobBodySpriteCache = new Map<string, HTMLCanvasElement>();

export function getCharacterSpriteCacheStats() {
  const beeBodies = beeBodySpriteCache.size;
  const hiveCells = hiveCellSpriteCache.size;
  const hiveWalls = hiveWallSpriteCache.size;
  const mobs = mobBodySpriteCache.size;
  return {
    beeBodies,
    hiveCells,
    hiveWalls,
    mobs,
    total: beeBodies + hiveCells + hiveWalls + mobs,
  };
}

function createOffscreenSprite(
  logicalW: number,
  logicalH: number,
  originX: number,
  originY: number,
  draw: (sctx: CanvasRenderingContext2D) => void,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(logicalW * SPRITE_DPR);
  canvas.height = Math.ceil(logicalH * SPRITE_DPR);
  const sctx = canvas.getContext('2d');
  if (!sctx) return null;
  sctx.scale(SPRITE_DPR, SPRITE_DPR);
  sctx.translate(originX, originY);
  draw(sctx);
  return canvas;
}

function fillStrokeRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke = INK,
  lineWidth = 1.8,
) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  if (lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function fillStrokeEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
  fill: string,
  stroke = INK,
  lineWidth = 1.8,
) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
  if (lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function fillStrokeCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke = INK,
  lineWidth = 1.8,
) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawEquippedToolSprite(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  tool: ToolDef,
  swingProg: number,
  elapsedSec: number,
) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.48 + swingProg * 1.32);

  // Outlined shaft with pommel, grip collar & specular gleam
  fillStrokeRoundRect(ctx, -2.6, -24, 5.2, 29, 2.5, tool.handleColor, INK, 1.5);
  fillStrokeRoundRect(ctx, -3.1, -3, 6.2, 7, 2, '#1E293B', INK, 1.2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.roundRect(-1.5, -22, 1.5, 23, 1);
  ctx.fill();

  if (tool.id === 'scoop' || tool.id === 'super_scooper') {
    const isSuper = tool.id === 'super_scooper';
    const sz = isSuper ? 12 : 8.5;
    fillStrokeEllipse(ctx, 0, -27, sz, sz * 0.78, 0, tool.color, INK, 1.7);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(0, -26.5, sz * 0.68, sz * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.ellipse(-sz * 0.32, -29, sz * 0.36, sz * 0.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    if (isSuper) {
      fillStrokeCircle(ctx, 0, -20, 2.6, '#FACC15', INK, 1.2);
    }
  } else if (tool.id === 'rake') {
    fillStrokeRoundRect(ctx, -13, -27, 26, 5.5, 2.5, tool.color, INK, 1.6);
    for (let t = -10; t <= 10; t += 5) {
      fillStrokeRoundRect(ctx, t - 1.5, -34, 3, 8, 1.3, '#E2E8F0', INK, 1.2);
    }
  } else if (tool.id === 'clippers') {
    ctx.fillStyle = tool.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3.2, -20);
    ctx.lineTo(-10, -35);
    ctx.lineTo(-0.5, -27);
    ctx.lineTo(10, -35);
    ctx.lineTo(3.2, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    fillStrokeCircle(ctx, 0, -24, 2.6, '#F8FAFC', INK, 1.3);
  } else if (tool.id === 'magnet') {
    ctx.lineCap = 'butt';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8.4;
    ctx.beginPath();
    ctx.arc(0, -25, 8.6, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = tool.color;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.arc(0, -25, 8.6, Math.PI, 0);
    ctx.stroke();
    fillStrokeRoundRect(ctx, -11.8, -25, 6.2, 6, 1.6, '#F1F5F9', INK, 1.4);
    fillStrokeRoundRect(ctx, 5.6, -25, 6.2, 6, 1.6, '#F1F5F9', INK, 1.4);
  } else if (tool.id === 'vacuum') {
    fillStrokeRoundRect(ctx, -6.5, -26, 13, 14, 4, tool.color, INK, 1.6);
    ctx.fillStyle = THEME.characters.vacuumNozzle;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-5.5, -26);
    ctx.lineTo(-11, -37);
    ctx.lineTo(11, -37);
    ctx.lineTo(5.5, -26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(0, -37, 9, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool.id === 'pulsar') {
    fillStrokeCircle(ctx, 0, -28, 11.2, tool.color, INK, 1.7);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -28, 6.5, 0, Math.PI * 2);
    ctx.stroke();
    fillStrokeCircle(ctx, 0, -28, 3, '#FEF08A', INK, 1.2);
  } else if (tool.id === 'electro_magnet') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8.8;
    ctx.beginPath();
    ctx.arc(0, -25, 9.6, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = tool.color;
    ctx.lineWidth = 5.6;
    ctx.beginPath();
    ctx.arc(0, -25, 9.6, Math.PI, 0);
    ctx.stroke();
    fillStrokeRoundRect(ctx, -13, -25, 6.4, 6.5, 1.6, '#FACC15', INK, 1.4);
    fillStrokeRoundRect(ctx, 6.6, -25, 6.4, 6.5, 1.6, '#FACC15', INK, 1.4);
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-5, -25);
    ctx.lineTo(-1, -31);
    ctx.lineTo(2, -26);
    ctx.lineTo(5, -31);
    ctx.stroke();
  } else if (tool.id === 'honey_dipper' || tool.id === 'porcelain_dipper') {
    const isPorcelain = tool.id === 'porcelain_dipper';
    fillStrokeRoundRect(ctx, -9, -36, 18, 16, 7, tool.color, INK, 1.7);
    const groove = isPorcelain ? '#CBD5E1' : '#92400E';
    ctx.fillStyle = groove;
    ctx.fillRect(-8, -31.5, 16, 2.4);
    ctx.fillRect(-8, -26.5, 16, 2.4);
    if (isPorcelain) {
      fillStrokeRoundRect(ctx, -4.5, -21, 9, 4, 1.8, '#FACC15', INK, 1.2);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.roundRect(-6, -34.5, 3.5, 12, 1.5);
    ctx.fill();
  } else if (tool.id === 'bubble_wand') {
    fillStrokeRoundRect(ctx, -4, -22, 8, 4.5, 2, '#FACC15', INK, 1.2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.8;
    ctx.beginPath();
    ctx.arc(0, -31, 9.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = tool.color;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(0, -31, 9.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.beginPath();
    ctx.arc(0, -31, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-3.2, -34, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool.id === 'scythe' || tool.id === 'dark_scythe') {
    const isDark = tool.id === 'dark_scythe';
    fillStrokeRoundRect(ctx, -4, -24, 8, 5, 2, isDark ? '#FACC15' : '#475569', INK, 1.3);
    ctx.fillStyle = tool.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-2, -23);
    ctx.quadraticCurveTo(20, -40, 23, -14);
    ctx.quadraticCurveTo(10, -25, -2, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = isDark ? '#FDA4AF' : '#FEF08A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(4, -27);
    ctx.quadraticCurveTo(17, -31, 20, -17);
    ctx.stroke();
  } else if (tool.id === 'petal_wand') {
    const rot = elapsedSec * 1.8;
    for (let i = 0; i < 5; i++) {
      const a = rot + (i / 5) * Math.PI * 2;
      fillStrokeEllipse(
        ctx,
        Math.cos(a) * 8.2,
        -30 + Math.sin(a) * 8.2,
        5.5,
        3.2,
        a,
        i % 2 === 0 ? tool.color : '#FBCFE8',
        INK,
        1.3,
      );
    }
    fillStrokeCircle(ctx, 0, -30, 4.2, '#FEF08A', INK, 1.4);
  } else if (tool.id === 'tide_popper') {
    fillStrokeRoundRect(ctx, -8, -34, 16, 15, 5, tool.color, INK, 1.6);
    fillStrokeRoundRect(ctx, -5, -31, 10, 8, 3, '#38BDF8', INK, 1.2);
    ctx.fillStyle = '#BAE6FD';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-11, -34);
    ctx.lineTo(-7, -44);
    ctx.lineTo(-3, -36);
    ctx.lineTo(0, -47);
    ctx.lineTo(3, -36);
    ctx.lineTo(7, -44);
    ctx.lineTo(11, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tool.id === 'gummyballer') {
    fillStrokeRoundRect(ctx, -6.5, -31, 13, 12, 3.5, '#C026D3', INK, 1.5);
    fillStrokeCircle(ctx, 0, -36, 9, tool.color, INK, 1.8);
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(-3, -38, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2DD4BF';
    ctx.beginPath();
    ctx.arc(3.5, -34.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(-4.2, -39.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawHiveWallStatic(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hyBase: number,
  panelW: number,
  panelH: number,
) {
  ctx.fillStyle = THEME.world.hiveShadow;
  ctx.beginPath();
  ctx.ellipse(hx, hyBase + 14, panelW * 0.56, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Side timber support buttresses with dark outline
  fillStrokeRoundRect(ctx, hx - panelW * 0.5 - 14, hyBase - 78, 20, 84, 6, '#92400E', INK, 2.2);
  fillStrokeRoundRect(ctx, hx + panelW * 0.5 - 6, hyBase - 78, 20, 84, 6, '#92400E', INK, 2.2);

  // Outer amber frame + bevel
  fillStrokeRoundRect(ctx, hx - panelW * 0.5, hyBase - panelH, panelW, panelH, 18, THEME.world.hiveFrameOuter, INK, 2.6);
  ctx.fillStyle = THEME.world.hiveFrameBevel;
  ctx.beginPath();
  ctx.roundRect(hx - panelW * 0.5 + 5, hyBase - panelH + 5, panelW - 10, panelH - 14, 14);
  ctx.fill();

  // Warm honeycomb interior backplate
  fillStrokeRoundRect(ctx, hx - panelW * 0.5 + 12, hyBase - panelH + 14, panelW - 24, panelH - 24, 11, THEME.world.hiveBackplate, '#713F12', 2);

  // Gabled Hive Roof Cap with golden honey drips
  fillStrokeRoundRect(ctx, hx - panelW * 0.5 - 14, hyBase - panelH - 14, panelW + 28, 22, 9, THEME.world.hiveRoof, INK, 2.4);
  for (const dripX of [-155, -105, -55, -5, 45, 95, 145]) {
    fillStrokeRoundRect(
      ctx,
      hx + dripX,
      hyBase - panelH + 4,
      12,
      14 + ((Math.abs(dripX) & 3) * 3),
      4,
      '#FEF08A',
      '#B45309',
      1.5,
    );
  }
}

function getHiveWallSprite(
  visibleRows: number,
  panelW: number,
  panelH: number,
  wallW: number,
  wallH: number,
): HTMLCanvasElement | null {
  const cached = hiveWallSpriteCache.get(visibleRows);
  if (cached) return cached;
  const created = createOffscreenSprite(wallW, wallH, wallW * 0.5, panelH + 22, (sctx) => {
    drawHiveWallStatic(sctx, 0, 0, panelW, panelH);
  });
  if (created) hiveWallSpriteCache.set(visibleRows, created);
  return created;
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  save: GameSaveState,
  buffs: ActiveBuffs,
  playerX: number,
  playerY: number,
  playerFacing: 1 | -1,
  isWalking: boolean,
  walkSpeedRatio: number,
  runCycle: number,
  scaleX: number,
  scaleY: number,
  backpackPulse: number,
  swingAnimTimer: number,
  swingAnimDuration: number,
  elapsedSec: number,
  backpackPollenColors: PollenByColor,
  jumpAltitude = 0,
) {
  const walkBob =
    jumpAltitude > 1
      ? 0
      : isWalking
        ? Math.abs(Math.sin(runCycle)) * -5 * walkSpeedRatio
        : Math.sin(elapsedSec * 2.6) * -1.3;
  const legSwing =
    jumpAltitude > 1 ? 0 : isWalking ? Math.sin(runCycle) * 7.8 * walkSpeedRatio : 0;
  const backpack = getBackpack(save.backpackId);
  const tool = getCurrentTool(save);
  const cap = getBackpackCapacity(save);
  const fillRatio = Math.max(0, Math.min(1, save.pollen / Math.max(1, cap)));

  const pollenMarkActive =
    getActiveBuffStacks(buffs, 'pollen_mark', elapsedSec) > 0 ||
    getActiveBuffStacks(buffs, 'inspire', elapsedSec) > 0;
  const honeyMarkActive = getActiveBuffStacks(buffs, 'honey_mark', elapsedSec) > 0;

  const altShadowScale = Math.max(0.45, 1 - jumpAltitude / 220);
  const altScaleBoost = 1 + Math.min(0.22, jumpAltitude / 480);

  ctx.save();
  ctx.translate(playerX, playerY);

  // Soft ground shadow proportional to hero scale & flight altitude
  ctx.fillStyle = THEME.characters.playerShadow;
  ctx.beginPath();
  ctx.ellipse(
    0,
    24,
    THEME.scales.playerShadowRx * altShadowScale,
    THEME.scales.playerShadowRy * altShadowScale,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  if (pollenMarkActive && jumpAltitude < 20) {
    ctx.strokeStyle = THEME.effects.pollenMarkAura;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -14, 46, 25, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (honeyMarkActive && jumpAltitude < 20) {
    ctx.strokeStyle = THEME.effects.honeyMarkAura;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -20, 40, 44, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(0, walkBob - jumpAltitude);
  ctx.scale(
    playerFacing * THEME.scales.player * scaleX * altScaleBoost,
    THEME.scales.player * scaleY * altScaleBoost,
  );

  // ---- Tiered 2.5D Outlined Backpacks ----
  const packScale = 1 + backpackPulse * 0.12;
  ctx.save();
  ctx.translate(-14, -13);
  ctx.scale(packScale, packScale);
  const packW =
    backpack.id === 'pouch'
      ? 13
      : backpack.id === 'jar'
        ? 16
        : backpack.id === 'compressor' || backpack.id === 'elite_barrel'
          ? 20
          : backpack.id === 'port_o_hive' ||
              backpack.id === 'porcelain_port_o_hive' ||
              backpack.id === 'coconut_canister'
            ? 23
            : 17;
  const packH =
    backpack.id === 'pouch'
      ? 21
      : backpack.id === 'mega_jug' ||
          backpack.id === 'compressor' ||
          backpack.id === 'elite_barrel'
        ? 30
        : backpack.id === 'port_o_hive' ||
            backpack.id === 'porcelain_port_o_hive' ||
            backpack.id === 'coconut_canister'
          ? 34
          : 26;

  // Main backpack shell with dark outline
  fillStrokeRoundRect(
    ctx,
    -packW * 0.5 - 1,
    -packH * 0.5,
    packW,
    packH,
    backpack.id === 'jar' || backpack.id === 'coconut_canister' ? 8.5 : 5,
    backpack.color,
    INK,
    1.8,
  );

  // Tier-specific backpack geometry
  if (backpack.id === 'pouch') {
    fillStrokeRoundRect(ctx, -packW * 0.5 - 1, -packH * 0.5, packW, 8, 4, '#B45309', INK, 1.4);
    fillStrokeCircle(ctx, -1, -packH * 0.5 + 8, 2.2, '#FDE047', INK, 1);
  } else if (backpack.id === 'jar') {
    fillStrokeRoundRect(ctx, -packW * 0.42 - 1, -packH * 0.5 - 3, packW * 0.84, 5.5, 2, '#94A3B8', INK, 1.4);
  } else if (backpack.id === 'canister') {
    fillStrokeCircle(ctx, -2, -packH * 0.5 + 5, 3.2, '#F8FAFC', INK, 1.2);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-3.5, -packH * 0.5 + 4.5, 3, 1.2);
  } else if (backpack.id === 'mega_jug') {
    fillStrokeRoundRect(ctx, -packW * 0.35 - 1, -packH * 0.5 - 4, packW * 0.7, 6, 2.5, '#FACC15', INK, 1.4);
  } else if (backpack.id === 'port_o_hive' || backpack.id === 'porcelain_port_o_hive') {
    // Gabled mini-hive roof + golden trim
    ctx.fillStyle = backpack.accentColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-packW * 0.5 - 4, -packH * 0.5 + 2);
    ctx.lineTo(-1, -packH * 0.5 - 7);
    ctx.lineTo(packW * 0.5 + 2, -packH * 0.5 + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Side hex relief
    ctx.fillStyle = backpack.id === 'porcelain_port_o_hive' ? '#FACC15' : '#92400E';
    ctx.beginPath();
    ctx.arc(-packW * 0.32, 4, 2.4, 0, Math.PI * 2);
    ctx.arc(-packW * 0.32, -2, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (backpack.id === 'elite_barrel' || backpack.id === 'compressor') {
    fillStrokeRoundRect(ctx, -packW * 0.5 - 1.5, -packH * 0.25, packW + 1, 3.2, 1.2, backpack.accentColor, INK, 1.1);
    fillStrokeRoundRect(ctx, -packW * 0.5 - 1.5, packH * 0.2, packW + 1, 3.2, 1.2, backpack.accentColor, INK, 1.1);
    if (backpack.id === 'compressor') {
      fillStrokeRoundRect(ctx, -4, -packH * 0.5 - 5, 7, 5, 2, '#64748B', INK, 1.3);
    }
  } else if (backpack.id === 'coconut_canister') {
    fillStrokeEllipse(ctx, -4, -packH * 0.5 - 1, 8.5, 3.6, -0.35, '#22C55E', INK, 1.4);
    fillStrokeEllipse(ctx, 4, -packH * 0.5 - 1, 7.5, 3.2, 0.35, '#4ADE80', INK, 1.4);
    fillStrokeRoundRect(ctx, -packW * 0.5 - 1.5, 1, packW + 1, 4, 1.5, '#FACC15', INK, 1.2);
  } else {
    fillStrokeRoundRect(ctx, -packW * 0.5, -packH * 0.5, packW - 2, 4.8, 2.2, backpack.accentColor, INK, 1.3);
  }

  // Glass window showing colored pollen layers (white / blue / red)
  const winX = -4.2;
  const winY = -packH * 0.5 + 6.5;
  const winW = 7.6;
  const winH = packH - 11;
  fillStrokeRoundRect(ctx, winX, winY, winW, winH, 2.5, THEME.characters.backpackWindowBg, INK, 1.2);

  if (fillRatio > 0.01) {
    const filledH = Math.max(2, (winH - 1) * fillRatio);
    const totalColor =
      backpackPollenColors.white + backpackPollenColors.blue + backpackPollenColors.red;
    if (totalColor > 0.01) {
      const wFrac = backpackPollenColors.white / totalColor;
      const bFrac = backpackPollenColors.blue / totalColor;
      const rFrac = backpackPollenColors.red / totalColor;
      let cursorY = winY + winH - 0.5;
      const segs: Array<{ frac: number; color: string }> = [
        { frac: wFrac, color: '#FFFFFF' },
        { frac: bFrac, color: '#38BDF8' },
        { frac: rFrac, color: '#FB7185' },
      ];
      for (const seg of segs) {
        const sh = filledH * seg.frac;
        if (sh < 0.5) continue;
        cursorY -= sh;
        ctx.fillStyle = seg.color;
        ctx.fillRect(winX + 0.8, cursorY, winW - 1.6, sh + 0.4);
      }
    } else {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(winX + 0.8, winY + winH - 0.5 - filledH, winW - 1.6, filledH);
    }
  }

  ctx.fillStyle = THEME.characters.backpackGloss;
  ctx.fillRect(winX + 1.2, winY + 1, 2.1, winH - 2);
  ctx.restore();

  // ---- Legs + Tiered Outlined Boots ----
  const equippedBoots = save.bootsId ? BOOTS_BY_ID[save.bootsId] : null;
  fillStrokeRoundRect(ctx, -8.2, 4 - legSwing * 0.15, 6.8, 11.8 + legSwing * 0.3, 2.8, '#475569', INK, 1.6);
  fillStrokeRoundRect(ctx, 1.4, 4 + legSwing * 0.15, 6.8, 11.8 - legSwing * 0.3, 2.8, '#475569', INK, 1.6);

  if (equippedBoots) {
    fillStrokeRoundRect(ctx, -9 - legSwing * 0.45, 11.5, 8.8, 6.2, 2.5, equippedBoots.color, INK, 1.6);
    fillStrokeRoundRect(ctx, 0.8 + legSwing * 0.45, 11.5, 8.8, 6.2, 2.5, equippedBoots.color, INK, 1.6);
    ctx.fillStyle = equippedBoots.accentColor;
    ctx.fillRect(-8 - legSwing * 0.45, 12.2, 6.8, 2);
    ctx.fillRect(1.8 + legSwing * 0.45, 12.2, 6.8, 2);
    if (equippedBoots.id === 'gummy_boots') {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(-7.5 - legSwing * 0.45, 14.5, 5, 1.5);
      ctx.fillRect(2.3 + legSwing * 0.45, 14.5, 5, 1.5);
    }
  } else {
    fillStrokeRoundRect(ctx, -8.8 - legSwing * 0.45, 12, 8, 5.6, 2.2, '#78350F', INK, 1.6);
    fillStrokeRoundRect(ctx, 0.8 + legSwing * 0.45, 12, 8, 5.6, 2.2, '#78350F', INK, 1.6);
  }

  // Back arm
  fillStrokeRoundRect(ctx, -12.5, -17.5 - legSwing * 0.25, 6, 14, 2.8, THEME.characters.playerTunicShade, INK, 1.6);

  // ---- Sculpted Beekeeper Torso + Collar + Suspenders + Belt ----
  fillStrokeRoundRect(ctx, -10.8, -22, 21.6, 27, 5.5, THEME.characters.playerTunic, INK, 1.8);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.roundRect(-8.8, -20.5, 17.6, 6.5, 3);
  ctx.fill();

  // Tunic collar lapels
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-6, -22);
  ctx.lineTo(0, -16.5);
  ctx.lineTo(6, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const equippedBelt = save.beltId ? BELT_BY_ID[save.beltId] : null;
  fillStrokeRoundRect(
    ctx,
    -11.2,
    -3.8,
    22.4,
    5.6,
    2,
    equippedBelt ? equippedBelt.color : THEME.characters.playerDefaultBelt,
    INK,
    1.5,
  );
  ctx.fillStyle = equippedBelt ? equippedBelt.color : THEME.characters.playerDefaultBelt;
  ctx.fillRect(-5.6, -21, 3.2, 17.2);
  ctx.fillRect(2.4, -21, 3.2, 17.2);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-5.2, -5.5, 2.4, 2);
  ctx.fillRect(2.8, -5.5, 2.4, 2);
  if (equippedBelt) {
    fillStrokeRoundRect(ctx, -4.6, -4.8, 9.2, 7.2, 2.2, equippedBelt.accentColor, INK, 1.4);
  }

  // ---- Equipped Shoulder Guards ----
  const equippedGuard = save.guardId ? GUARD_BY_ID[save.guardId] : null;
  if (equippedGuard) {
    for (const side of [-1, 1] as const) {
      const gx = side < 0 ? -15 : 6.5;
      fillStrokeRoundRect(ctx, gx, -23.5, 8.8, 10.6, 3.5, equippedGuard.color, INK, 1.6);
      fillStrokeRoundRect(ctx, gx + 1, -22.2, 6.8, 3.8, 1.8, equippedGuard.accentColor, INK, 1.1);
      if (equippedGuard.id === 'crimson_guard' || equippedGuard.id === 'cobalt_guard') {
        ctx.fillStyle = equippedGuard.accentColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(gx + 2, -23.5);
        ctx.lineTo(gx + 4.4, -29.5);
        ctx.lineTo(gx + 6.8, -23.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  // ---- Head ----
  fillStrokeRoundRect(ctx, -8.2, -39.5, 19.6, 18.2, 6.2, THEME.characters.playerSkin, INK, 1.8);
  ctx.fillStyle = THEME.characters.playerSkinShade;
  ctx.beginPath();
  ctx.roundRect(-7.2, -25.5, 17.6, 3.4, 2);
  ctx.fill();

  // ---- Tiered Masks or Beekeeper Cap ----
  const equippedMask = save.maskId ? MASK_BY_ID[save.maskId] : null;
  if (equippedMask) {
    if (equippedMask.id === 'bubble_mask') {
      // Face visible inside scuba glass bubble
      ctx.fillStyle = THEME.characters.playerEye;
      ctx.beginPath();
      ctx.arc(6.6, -31.2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.strokeStyle = '#1D4ED8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(1.8, -31, 12.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      fillStrokeRoundRect(ctx, 0.5, -35.5, 10, 5.5, 2.5, '#BAE6FD', INK, 1.3);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-4.5, -36.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      fillStrokeRoundRect(ctx, -8, -40.2, 19.6, 16.5, 6, equippedMask.color, INK, 1.8);
      fillStrokeRoundRect(ctx, 1, -34.8, 9.8, 5.2, 2.4, equippedMask.accentColor, INK, 1.3);

      if (equippedMask.id === 'demon_mask' || equippedMask.id === 'fire_mask') {
        ctx.fillStyle = equippedMask.id === 'demon_mask' ? '#1E1B4B' : equippedMask.accentColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-4, -39.5);
        ctx.lineTo(-9.5, -50);
        ctx.lineTo(-0.5, -40.5);
        ctx.moveTo(7, -39.5);
        ctx.lineTo(12.5, -50);
        ctx.lineTo(3.5, -40.5);
        ctx.fill();
        ctx.stroke();
      } else if (equippedMask.id === 'diamond_mask') {
        ctx.fillStyle = '#7DD3FC';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(2.5, -49.5);
        ctx.lineTo(8.5, -40.5);
        ctx.lineTo(2.5, -36.5);
        ctx.lineTo(-3.5, -40.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (equippedMask.id === 'gummy_mask') {
        fillStrokeCircle(ctx, -4.5, -42, 4.4, '#F472B6', INK, 1.5);
        fillStrokeCircle(ctx, 8.5, -42, 4.4, '#F472B6', INK, 1.5);
      } else {
        // Honey mask antennae + gem
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-1, -40);
        ctx.lineTo(-3, -46);
        ctx.moveTo(5, -40);
        ctx.lineTo(7, -46);
        ctx.stroke();
        fillStrokeCircle(ctx, -3, -46.5, 2.1, '#FEF08A', INK, 1.2);
        fillStrokeCircle(ctx, 7, -46.5, 2.1, '#FEF08A', INK, 1.2);
      }
    }
  } else {
    fillStrokeRoundRect(ctx, -11.5, -40.5, 26, 5.2, 2.5, THEME.characters.playerHatBrim, INK, 1.6);
    fillStrokeRoundRect(ctx, -7.8, -47, 18.6, 7.6, 3.6, THEME.characters.playerHat, INK, 1.6);

    ctx.fillStyle = 'rgba(251, 113, 133, 0.42)';
    ctx.beginPath();
    ctx.arc(4.2, -27.2, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = THEME.characters.playerEye;
    ctx.beginPath();
    ctx.arc(6.8, -31.2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(7.4, -31.8, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- Front Arm + Outlined Equipped Tool ----
  const swingProg =
    swingAnimTimer > 0
      ? Math.sin((1 - swingAnimTimer / Math.max(0.05, swingAnimDuration)) * Math.PI)
      : 0;
  const armSwing = swingProg * 11.5 + (isWalking ? Math.sin(runCycle) * 4.8 : 0);
  const handX = 12.5 + armSwing * 0.45;
  const handY = -4 - swingProg * 5.8;

  ctx.strokeStyle = INK;
  ctx.lineWidth = 8.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -14.5);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  ctx.strokeStyle = THEME.characters.playerTunicShade;
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.moveTo(8, -14.5);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  drawEquippedToolSprite(ctx, handX, handY, tool, swingProg, elapsedSec);

  fillStrokeCircle(ctx, handX, handY, 4, THEME.characters.playerSkin, INK, 1.5);

  ctx.restore();
}

export function drawBee(
  ctx: CanvasRenderingContext2D,
  bee: BeeActor,
  activeFlowerByKey: Map<string, FlowerEntity>,
  elapsedSec: number,
) {
  const species = BEE_SPECIES[bee.speciesId];
  const isRoyal = bee.speciesId === 'royal';
  const isMythic = species.rarity === 'mythic';
  const baseScale =
    isRoyal || isMythic
      ? THEME.scales.beeRoyalOrMythic
      : bee.speciesId === 'bomber' || bee.speciesId === 'bumble'
        ? THEME.scales.beeBomber
        : THEME.scales.beeBase;
  const scale = baseScale * (bee.gifted ? THEME.scales.beeGiftedMult : 1.0);
  const alt = bee.altitude;

  // Altitude-dependent ground shadow
  const shadowScale = Math.max(0.45, 1 - alt / 84);
  ctx.fillStyle = THEME.characters.shadow;
  ctx.beginPath();
  ctx.ellipse(
    bee.x,
    bee.y + 12,
    13 * shadowScale * scale,
    5.2 * shadowScale * scale,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Gifted golden shimmer aura
  if (bee.gifted) {
    const pulse = (19 + Math.sin(elapsedSec * 5 + bee.wingPhase * 0.1) * 2.5) * (scale / 1.15);
    ctx.strokeStyle = THEME.characters.beeGiftedAuraStroke;
    ctx.fillStyle = THEME.characters.beeGiftedAuraFill;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(bee.x, bee.y - alt, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (bee.radioactive) {
    const radR = (17 + Math.sin(elapsedSec * 7 + bee.wingPhase * 0.1) * 2) * (scale / 1.15);
    ctx.strokeStyle = THEME.effects.radioactiveStroke;
    ctx.fillStyle = THEME.effects.radioactiveGlow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bee.x, bee.y - alt, radR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (isRoyal) {
    ctx.strokeStyle = THEME.characters.beeRoyalAura;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(bee.x, bee.y, 185, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Harvesting beam
  if (bee.state === 'harvesting' && bee.targetFlowerKey !== null) {
    const target = activeFlowerByKey.get(bee.targetFlowerKey);
    if (target) {
      ctx.strokeStyle = species.accentColor;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(bee.x, bee.y - alt + 4);
      ctx.lineTo(target.x, target.y - 6);
      ctx.stroke();
    }
  }

  const facing = bee.vx >= -5 ? 1 : -1;
  const flap = Math.sin(bee.wingPhase) * 4.2;

  if ((bee.combatDashPhase ?? 0) > 0.08) {
    const vMag = Math.hypot(bee.vx, bee.vy) || 1;
    const ux = bee.vx / vMag;
    const uy = bee.vy / vMag;
    ctx.save();
    ctx.strokeStyle = species.accentColor;
    ctx.globalAlpha = Math.min(0.85, bee.combatDashPhase ?? 0);
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bee.x - ux * 10, bee.y - alt - uy * 10);
    ctx.lineTo(bee.x - ux * 38, bee.y - alt - uy * 38);
    ctx.moveTo(bee.x - ux * 8 - uy * 6, bee.y - alt - uy * 8 + ux * 6);
    ctx.lineTo(bee.x - ux * 28 - uy * 6, bee.y - alt - uy * 28 + ux * 6);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(bee.x, bee.y - alt);
  ctx.scale(facing * scale, scale);

  // Species capes behind body (Crimson / Cobalt)
  if (bee.speciesId === 'crimson' || bee.speciesId === 'cobalt') {
    ctx.fillStyle = bee.speciesId === 'crimson' ? '#991B1B' : '#1E40AF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, -7);
    ctx.lineTo(-18, -2 + flap * 0.25);
    ctx.lineTo(-17, 9 + flap * 0.2);
    ctx.lineTo(-4, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Translucent veined BSS wings
  const wingFill = bee.speciesId === 'photon' ? 'rgba(254, 240, 138, 0.9)' : species.wingTint;
  fillStrokeEllipse(ctx, -6.2, -9.2 + flap * 0.35, 6.2, 4.1, -0.44, wingFill, INK, 1.4);
  fillStrokeEllipse(ctx, -1.2, -11.4 + flap * 0.5, 8.6, 5.1, -0.22, wingFill, INK, 1.5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-1.8, -12.4 + flap * 0.5, 4.8, 2.2, -0.22, 0, Math.PI * 2);
  ctx.fill();

  const isGifted = Boolean(bee.gifted);
  const bodySprite = getBeeBodySprite(bee.speciesId, isGifted);
  if (bodySprite) {
    ctx.drawImage(bodySprite, -24, -24, 48, 44);
  } else {
    drawBeeBodyStatic(ctx, bee.speciesId, isGifted);
  }

  // Mutation / Beequip miniature charms
  if (bee.mutationKind) {
    const mMeta = BEE_MUTATION_META[bee.mutationKind];
    if (mMeta) {
      fillStrokeCircle(ctx, -5, -5.5, 2.7, mMeta.color, INK, 1);
    }
  }
  if (bee.beequipColor) {
    fillStrokeRoundRect(ctx, 1, 4.5, 6, 4.5, 1.8, bee.beequipColor, INK, 1);
  }

  // Carried pollen orb when shuttling to hive during conversion
  if ((bee.convertPollenCarry ?? 0) > 0) {
    fillStrokeCircle(ctx, 2, 12.5, 5.2, '#FACC15', INK, 1.4);
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(0.5, 11.2, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawBeeBodyStatic(
  ctx: CanvasRenderingContext2D,
  speciesId: BeeSpeciesId,
  gifted: boolean,
) {
  const species = BEE_SPECIES[speciesId];
  const isRoyal = speciesId === 'royal';
  const isMythic = species.rarity === 'mythic';

  // Sharp stinger (custom glow for Spicy/Vicious)
  ctx.fillStyle =
    speciesId === 'vicious'
      ? '#F43F5E'
      : speciesId === 'spicy'
        ? '#F97316'
        : '#1E293B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-12.5, -2.5);
  ctx.lineTo(speciesId === 'vicious' ? -19.5 : -17, 0);
  ctx.lineTo(-12.5, 2.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fuzzy / Bumble extra plush outline puffs
  if (speciesId === 'fuzzy' || speciesId === 'bumble') {
    const fluffColor = speciesId === 'fuzzy' ? '#F8FAFC' : species.bodyColor;
    fillStrokeCircle(ctx, -11, -5, 4.4, fluffColor, INK, 1.3);
    fillStrokeCircle(ctx, -11, 5, 4.4, fluffColor, INK, 1.3);
    fillStrokeCircle(ctx, -4, 8.5, 4, fluffColor, INK, 1.3);
    if (speciesId === 'fuzzy') {
      fillStrokeCircle(ctx, 2, -9.5, 3.6, '#FFFFFF', INK, 1.2);
    }
  }

  // Iconic BSS 2.5D Boxy-Beveled Cube Body
  const bodyStroke = gifted ? '#CA8A04' : INK;
  const bodyLw = gifted ? 2.2 : 1.8;
  fillStrokeRoundRect(ctx, -13.5, -9.5, 27, 19, 6.2, species.bodyColor, bodyStroke, bodyLw);

  // Subtle 2.5D underside shadow band
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.beginPath();
  ctx.roundRect(-12.5, 3.8, 25, 5, 3);
  ctx.fill();

  // Top bevel gloss highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.beginPath();
  ctx.roundRect(-11, -8.5, 22, 5.2, 2.6);
  ctx.fill();

  // Stripes (curved neatly inside cube body)
  ctx.fillStyle = species.stripeColor;
  ctx.fillRect(-9.5, -8.6, 4.4, 17.2);
  ctx.fillRect(-2.4, -8.6, 4.4, 17.2);

  // Photon glowing halo ring
  if (speciesId === 'photon') {
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(2, -14.5, 9, 2.8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Curved antennae (skip if helmet/hat covers crown cleanly)
  if (speciesId !== 'festive' && speciesId !== 'digital') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6.5, -9.2);
    ctx.quadraticCurveTo(8, -14, 11, -13.5);
    ctx.moveTo(9, -8.8);
    ctx.quadraticCurveTo(11, -13, 13.5, -12);
    ctx.stroke();
  }

  // ---- Unique Faces & Species Anatomy for ALL 27 Bees ----
  if (speciesId === 'cool') {
    fillStrokeRoundRect(ctx, 3, -5.5, 9.6, 5, 1.6, THEME.characters.beeCoolSunglasses, INK, 1.2);
    ctx.fillStyle = THEME.characters.beeCoolLens;
    ctx.fillRect(4.3, -4.4, 3, 2.2);
    ctx.fillRect(8.4, -4.4, 3, 2.2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(5.5, 2.8);
    ctx.quadraticCurveTo(8.5, 4.2, 11, 2);
    ctx.stroke();
  } else if (speciesId === 'digital') {
    fillStrokeRoundRect(ctx, 3, -6, 10, 6.2, 2, '#0F172A', '#22D3EE', 1.3);
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(4.6, -4.1, 2.8, 2.2);
    ctx.fillStyle = '#E879F9';
    ctx.fillRect(8.7, -4.1, 2.8, 2.2);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(4, -9.5);
    ctx.lineTo(5.5, -16);
    ctx.stroke();
    fillStrokeCircle(ctx, 5.5, -16.5, 2.4, '#E879F9', INK, 1.1);
  } else if (speciesId === 'honey') {
    fillStrokeCircle(ctx, 5.8, -2.5, 2.7, '#FFFFFF', INK, 1.1);
    fillStrokeCircle(ctx, 10.6, -2.5, 2.7, '#FFFFFF', INK, 1.1);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(6.2, -2.3, 1.2, 0, Math.PI * 2);
    ctx.arc(10.8, -2.6, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.arc(8.2, 2.5, 3.4, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.roundRect(1, -9, 10, 3.2, 1.5);
    ctx.roundRect(3, -8, 2.6, 5.5, 1.3);
    ctx.fill();
  } else if (speciesId === 'looker') {
    fillStrokeCircle(ctx, 5.6, -2.2, 3.1, '#FFFFFF', INK, 1.2);
    fillStrokeCircle(ctx, 10.6, -2.2, 3, '#FFFFFF', INK, 1.2);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(6.2, -2.2, 1.5, 0, Math.PI * 2);
    ctx.arc(11.1, -2.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (speciesId === 'crimson' || speciesId === 'cobalt') {
    const visorFill = speciesId === 'crimson' ? '#FDE047' : '#38BDF8';
    fillStrokeRoundRect(ctx, 2.8, -5.6, 10.2, 5.2, 2, '#0F172A', INK, 1.2);
    ctx.fillStyle = visorFill;
    ctx.beginPath();
    ctx.moveTo(4.2, -4.4);
    ctx.lineTo(7.4, -3.2);
    ctx.lineTo(4.2, -1.8);
    ctx.moveTo(11.8, -4.4);
    ctx.lineTo(8.6, -3.2);
    ctx.lineTo(11.8, -1.8);
    ctx.fill();
  } else {
    const eyeFill =
      speciesId === 'spicy' || speciesId === 'photon'
        ? '#FEF08A'
        : speciesId === 'vicious'
          ? '#38BDF8'
          : INK;
    const eyeR = speciesId === 'tadpole' || speciesId === 'gummy' ? 2.5 : 2.2;
    ctx.fillStyle = eyeFill;
    ctx.beginPath();
    ctx.arc(6.6, -2, eyeR, 0, Math.PI * 2);
    ctx.arc(10.8, -2, eyeR * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(7.1, -2.7, 0.8, 0, Math.PI * 2);
    ctx.arc(11.3, -2.7, 0.7, 0, Math.PI * 2);
    ctx.fill();

    if (speciesId === 'basic') {
      ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
      ctx.beginPath();
      ctx.arc(4.8, 1.5, 1.6, 0, Math.PI * 2);
      ctx.arc(12.1, 1.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    if (speciesId === 'brave' || speciesId === 'stubborn' || speciesId === 'vicious') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(4.5, -5.2);
      ctx.lineTo(8.2, -3.6);
      ctx.moveTo(12.5, -5.2);
      ctx.lineTo(9.4, -3.6);
      ctx.stroke();
    } else if (speciesId === 'tabby') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(7.4, 2.2, 1.3, 0, Math.PI);
      ctx.arc(9.8, 2.2, 1.3, 0, Math.PI);
      ctx.stroke();
    } else if (speciesId === 'shocked') {
      fillStrokeCircle(ctx, 8.8, 2.8, 2.2, '#0F172A', '#38BDF8', 0.9);
    } else {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(8.6, 1.6, 2.2, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  }

  // ---- Species Headwear & Signature Silhouette Props ----
  if (speciesId === 'bomber' || speciesId === 'rascal') {
    const capCol =
      speciesId === 'rascal'
        ? THEME.characters.beeRascalHelmet
        : '#1E293B';
    fillStrokeRoundRect(ctx, 2.5, -10.5, 9.8, 5.8, 2.5, capCol, INK, 1.4);
    if (speciesId === 'bomber') {
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(7, -10.5);
      ctx.lineTo(9, -15.5);
      ctx.stroke();
      fillStrokeCircle(ctx, 9.5, -16, 2.4, '#FB923C', '#FEF08A', 1);
    }
  } else if (speciesId === 'brave') {
    fillStrokeRoundRect(ctx, -13, -7.8, 26, 3.2, 1.4, '#DC2626', INK, 1.1);
  } else if (speciesId === 'stubborn') {
    fillStrokeRoundRect(ctx, 1.5, -10.5, 11, 4.4, 2, '#94A3B8', INK, 1.3);
  } else if (speciesId === 'shocked') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(1.5, -9);
    ctx.lineTo(6.2, -19.5);
    ctx.lineTo(9.5, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (speciesId === 'spicy') {
    ctx.fillStyle = '#FB923C';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(1, -9);
    ctx.lineTo(4, -18);
    ctx.lineTo(7, -12.5);
    ctx.lineTo(10, -18.5);
    ctx.lineTo(12, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (speciesId === 'bubble' || speciesId === 'tadpole') {
    fillStrokeCircle(ctx, 5, -13.5, 3.8, THEME.characters.beeBubbleTint, '#0284C7', 1.2);
    fillStrokeCircle(ctx, -7, -12.5, 2.8, THEME.characters.beeBubbleTint, '#0284C7', 1.1);
    if (speciesId === 'tadpole') {
      fillStrokeCircle(ctx, 6.2, -9.5, 3, '#38BDF8', INK, 1.2);
      fillStrokeCircle(ctx, 10.6, -9.5, 2.8, '#38BDF8', INK, 1.2);
    }
  } else if (speciesId === 'tabby') {
    ctx.fillStyle = '#EA580C';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(2.5, -9);
    ctx.lineTo(5.2, -16.5);
    ctx.lineTo(8, -9);
    ctx.moveTo(8, -9);
    ctx.lineTo(11, -16);
    ctx.lineTo(12.6, -8.5);
    ctx.fill();
    ctx.stroke();
  } else if (speciesId === 'gummy') {
    fillStrokeCircle(ctx, 4.2, -10.5, 3.4, '#F472B6', INK, 1.2);
    fillStrokeCircle(ctx, 10.2, -10.5, 3.4, '#2DD4BF', INK, 1.2);
  } else if (speciesId === 'vicious') {
    ctx.fillStyle = THEME.characters.viciousSpike;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(1, -9.5);
    ctx.lineTo(5.5, -17);
    ctx.lineTo(8.5, -9.5);
    ctx.lineTo(12, -16);
    ctx.lineTo(12.5, -8.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (speciesId === 'windy') {
    fillStrokeCircle(ctx, 3, -11, 3.8, '#FFFFFF', '#7DD3FC', 1.2);
    fillStrokeCircle(ctx, 8, -11.5, 3.4, '#E0F2FE', '#7DD3FC', 1.2);
  } else if (speciesId === 'festive') {
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(1, -9);
    ctx.lineTo(6.5, -19.5);
    ctx.lineTo(12, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    fillStrokeRoundRect(ctx, 0.5, -11, 12, 3.4, 1.6, '#FFFFFF', INK, 1.1);
    fillStrokeCircle(ctx, 6.5, -19.5, 2.6, '#FFFFFF', INK, 1.1);
  } else if (speciesId === 'music') {
    fillStrokeCircle(ctx, -1, -2, 3.8, '#22D3EE', INK, 1.2);
    fillStrokeCircle(ctx, 3.5, -14.5, 2.3, '#22D3EE', INK, 1.1);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(5.5, -14.5);
    ctx.lineTo(5.5, -20);
    ctx.lineTo(9.5, -18.5);
    ctx.stroke();
  } else if (speciesId === 'rad' || speciesId === 'hasty') {
    ctx.fillStyle = speciesId === 'rad' ? '#FB7185' : '#FACC15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(2, -9);
    ctx.lineTo(5, -14.5);
    ctx.lineTo(8, -9.5);
    ctx.lineTo(10.5, -14);
    ctx.lineTo(12, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (isRoyal || isMythic) {
    ctx.fillStyle = isMythic
      ? THEME.characters.beeMythicCrown
      : THEME.characters.beeRoyalCrown;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-1, -9);
    ctx.lineTo(1.5, -18.5);
    ctx.lineTo(4.8, -12.5);
    ctx.lineTo(8, -19);
    ctx.lineTo(11.2, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function getBeeBodySprite(speciesId: BeeSpeciesId, gifted: boolean): HTMLCanvasElement | null {
  const key = `${speciesId}|${gifted ? 1 : 0}`;
  const cached = beeBodySpriteCache.get(key);
  if (cached) return cached;
  const created = createOffscreenSprite(48, 44, 24, 24, (sctx) => {
    drawBeeBodyStatic(sctx, speciesId, gifted);
  });
  if (created) beeBodySpriteCache.set(key, created);
  return created;
}

function drawHiveCellBeeMiniature(
  ctx: CanvasRenderingContext2D,
  speciesId: BeeSpeciesId,
  gifted: boolean,
) {
  const sp = BEE_SPECIES[speciesId];
  ctx.save();
  ctx.scale(1.18, 1.18);
  const wingFill = speciesId === 'photon' ? 'rgba(254, 240, 138, 0.9)' : sp.wingTint;
  fillStrokeEllipse(ctx, -5.5, -9.2, 6, 3.8, -0.38, wingFill, INK, 1.2);
  fillStrokeEllipse(ctx, -1, -11.2, 8.2, 4.6, -0.2, wingFill, INK, 1.3);
  drawBeeBodyStatic(ctx, speciesId, gifted);
  ctx.restore();
}

function getHiveCellBeeSprite(speciesId: BeeSpeciesId, gifted: boolean): HTMLCanvasElement | null {
  const key = `${speciesId}|${gifted ? 1 : 0}`;
  const cached = hiveCellSpriteCache.get(key);
  if (cached) return cached;
  const created = createOffscreenSprite(54, 44, 27, 25, (sctx) => {
    drawHiveCellBeeMiniature(sctx, speciesId, gifted);
  });
  if (created) hiveCellSpriteCache.set(key, created);
  return created;
}

const WORLD_HIVE_COLS = 5;
const WORLD_HIVE_CELL_X = 64;
const WORLD_HIVE_CELL_Y = 54;
const WORLD_HIVE_HEX_R = 32;

export function getHiveCellWorldPosition(slotIndex: number): { x: number; y: number } {
  const hx = HIVE_PLAZA.hiveX;
  const hyBase = HIVE_PLAZA.hiveY + 155;
  const col = slotIndex % WORLD_HIVE_COLS;
  const row = Math.floor(slotIndex / WORLD_HIVE_COLS);
  const stagger = (row & 1) === 1 ? WORLD_HIVE_CELL_X * 0.5 : 0;
  return {
    x:
      hx -
      (WORLD_HIVE_COLS - 0.5) * (WORLD_HIVE_CELL_X * 0.5) +
      col * WORLD_HIVE_CELL_X +
      stagger,
    y: hyBase - 46 - row * WORLD_HIVE_CELL_Y,
  };
}

export function drawBssHive(
  ctx: CanvasRenderingContext2D,
  save: GameSaveState,
  inZone: boolean,
  converting: boolean,
  elapsedSec: number,
  selectedBeeUid?: string | null,
) {
  ctx.save();

  // Convert pad on plaza floor
  const padPulse = 1 + Math.sin(elapsedSec * 3.5) * 0.04;
  ctx.fillStyle = inZone ? THEME.world.hivePadActiveFill : THEME.world.hivePadIdleFill;
  ctx.strokeStyle = inZone ? THEME.world.hivePadActiveStroke : THEME.world.hivePadIdleStroke;
  ctx.lineWidth = inZone ? 4.2 : 3;
  ctx.beginPath();
  ctx.ellipse(
    HIVE_PLAZA.padX,
    HIVE_PLAZA.padY,
    HIVE_ZONE_RADIUS * padPulse,
    HIVE_ZONE_RADIUS * 0.54 * padPulse,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.stroke();

  if (inZone || converting) {
    ctx.strokeStyle = 'rgba(245, 236, 216, 0.6)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.ellipse(
      HIVE_PLAZA.padX,
      HIVE_PLAZA.padY,
      HIVE_ZONE_RADIUS * 0.72,
      HIVE_ZONE_RADIUS * 0.38,
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const padText = converting
    ? 'ПЧЁЛЫ ПЕРЕРАБАТЫВАЮТ МЁД...'
    : inZone
      ? 'УЛЕЙ · СДЕЛАТЬ МЁД [E]'
      : 'УЛЕЙ · ПОДОЙДИТЕ СЮДА';
  ctx.font = '800 12px "Rubik", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = THEME.world.hivePadTextStroke;
  ctx.lineWidth = 3.6;
  ctx.strokeText(padText, HIVE_PLAZA.padX, HIVE_PLAZA.padY + 4);
  ctx.fillStyle = inZone ? THEME.world.hivePadActiveText : THEME.world.hivePadIdleText;
  ctx.fillText(padText, HIVE_PLAZA.padX, HIVE_PLAZA.padY + 4);

  // Compact 5-column Honeycomb Hive Wall with oversized clickable slots
  const hx = HIVE_PLAZA.hiveX;
  const hyBase = HIVE_PLAZA.hiveY + 155;
  const unlockedSlots = Math.max(10, Math.min(MAX_HIVE_SLOTS, save.hiveSlots));
  const maxRows = Math.ceil(MAX_HIVE_SLOTS / WORLD_HIVE_COLS);
  const visibleRows = Math.min(
    maxRows,
    Math.max(4, Math.ceil((unlockedSlots + WORLD_HIVE_COLS) / WORLD_HIVE_COLS)),
  );
  const visibleSlots = Math.min(MAX_HIVE_SLOTS, visibleRows * WORLD_HIVE_COLS);
  const hexR = WORLD_HIVE_HEX_R;
  const panelW = WORLD_HIVE_COLS * WORLD_HIVE_CELL_X + 68;
  const panelH = visibleRows * WORLD_HIVE_CELL_Y + 68;

  const wallW = panelW + 40;
  const wallH = panelH + 64;
  const wallSprite = getHiveWallSprite(visibleRows, panelW, panelH, wallW, wallH);
  if (wallSprite) {
    ctx.drawImage(wallSprite, hx - wallW * 0.5, hyBase - panelH - 22, wallW, wallH);
  } else {
    drawHiveWallStatic(ctx, hx, hyBase, panelW, panelH);
  }

  const slotMap = getHiveSlotMap(save.bees, MAX_HIVE_SLOTS);
  for (let idx = 0; idx < visibleSlots; idx++) {
    const { x: cx, y: cy } = getHiveCellWorldPosition(idx);
    const isUnlocked = idx < unlockedSlots;
    const owned = isUnlocked ? slotMap[idx] : null;
    const sp = owned ? BEE_SPECIES[owned.speciesId] : null;
    const isSelected = Boolean(owned && selectedBeeUid && owned.uid === selectedBeeUid);

    if (owned && owned.gifted) {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.46)';
      ctx.beginPath();
      ctx.arc(cx, cy, hexR + 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = sp
      ? '#451A03'
      : isUnlocked
        ? THEME.world.hiveEmptyCell
        : 'rgba(120, 53, 15, 0.55)';
    ctx.strokeStyle = isSelected
      ? '#22D3EE'
      : owned?.gifted
        ? THEME.world.hiveGiftedBorder
        : sp
          ? INK
          : isUnlocked
            ? THEME.world.hiveEmptyHighlight
            : 'rgba(202, 138, 4, 0.35)';
    ctx.lineWidth = isSelected ? 4 : owned?.gifted ? 3 : 2.2;
    ctx.beginPath();
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2 + Math.PI / 6;
      const px = cx + Math.cos(ang) * hexR;
      const py = cy + Math.sin(ang) * hexR;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (owned && sp) {
      const isGifted = Boolean(owned.gifted);
      const cellSprite = getHiveCellBeeSprite(owned.speciesId, isGifted);
      if (cellSprite) {
        ctx.drawImage(cellSprite, cx - 27, cy - 27, 54, 44);
      } else {
        ctx.save();
        ctx.translate(cx, cy - 2);
        drawHiveCellBeeMiniature(ctx, owned.speciesId, isGifted);
        ctx.restore();
      }

      ctx.font = '900 13.5px "Rubik", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.6;
      ctx.strokeText(`${owned.level}`, cx, cy + 15);
      ctx.fillStyle = '#FEF9C3';
      ctx.fillText(`${owned.level}`, cx, cy + 15);

      if (owned.gifted) {
        fillStrokeCircle(ctx, cx + hexR * 0.56, cy - hexR * 0.52, 5.0, THEME.world.hiveGiftedBorder, INK, 1.3);
      }
      if (owned.mutation) {
        ctx.fillStyle = BEE_MUTATION_META[owned.mutation.kind].color;
        ctx.beginPath();
        ctx.arc(cx - hexR * 0.56, cy - hexR * 0.52, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      const bq = getEquippedBeequipForBee(save, owned.uid);
      if (bq) {
        const bqDef = BEEQUIP_BY_ID[bq.beequipId as BeequipId];
        if (bqDef) {
          ctx.fillStyle = bqDef.color;
          ctx.beginPath();
          ctx.arc(cx - hexR * 0.56, cy + hexR * 0.5, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (isUnlocked) {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy);
      ctx.lineTo(cx + 7, cy);
      ctx.moveTo(cx, cy - 7);
      ctx.lineTo(cx, cy + 7);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(245, 236, 216, 0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawMobs(
  ctx: CanvasRenderingContext2D,
  mobs: MobEntity[],
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
) {
  ctx.save();
  for (const mob of mobs) {
    if (mob.hp <= 0) continue;
    if (
      mob.x < viewMinX - 60 ||
      mob.x > viewMaxX + 60 ||
      mob.y < viewMinY - 60 ||
      mob.y > viewMaxY + 60
    ) {
      continue;
    }
    const def = MOBS[mob.kind];
    const bob = Math.sin(mob.bobPhase) * 2.5;
    const legWiggle = Math.sin(mob.bobPhase * 2) * 3.2;

    ctx.save();
    ctx.translate(mob.x, mob.y);

    // Distinct telegraph windup indicator for charging/lunging mobs
    if (mob.windupTimer && mob.windupTimer > 0 && mob.windupDuration) {
      const progress = Math.max(0, Math.min(1, 1 - mob.windupTimer / mob.windupDuration));
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 12, 26 + progress * 8, 12 + progress * 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (mob.targetX !== undefined && mob.targetY !== undefined) {
        const dx = mob.targetX - mob.x;
        const dy = mob.targetY - mob.y;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          const dashLen = Math.min(185, Math.max(70, d + 18));
          const ux = dx / d;
          const uy = dy / d;
          const ex = ux * dashLen;
          const ey = uy * dashLen;
          ctx.strokeStyle = 'rgba(249, 115, 22, 0.85)';
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(0, 4);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(ex, ey, 6 + progress * 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.45 + progress * 0.45})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 14, 24 + progress * 6, 10 + progress * 3, 0, 0, Math.PI * 2);
      ctx.stroke();

      fillStrokeCircle(ctx, 0, -40, 8.5, '#EF4444', INK, 1.5);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 11px "Rubik", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, -39.5);
      ctx.restore();
    }

    ctx.fillStyle = THEME.characters.shadow;
    ctx.beginPath();
    ctx.ellipse(0, 16, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, bob);
    ctx.scale(1.18, 1.18);
    const tintKey: 'n' | 'h' | 'w' =
      mob.hitFlash > 0 ? 'h' : mob.windupTimer && mob.windupTimer > 0 ? 'w' : 'n';
    const fillBody =
      tintKey === 'h'
        ? THEME.characters.mobHitFlash
        : tintKey === 'w'
          ? '#FB923C'
          : def.bodyColor;

    // Animated limbs & appendages stay live while core body sprite is cached
    if (mob.kind === 'spider') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      for (let leg = -1.5; leg <= 1.5; leg += 1) {
        const w = legWiggle * (Math.abs(leg) < 1 ? -1 : 1);
        ctx.beginPath();
        ctx.moveTo(-7, leg * 4);
        ctx.lineTo(-16, leg * 6 - 5 + w * 0.5);
        ctx.lineTo(-23, leg * 8 + 2 + w);
        ctx.moveTo(7, leg * 4);
        ctx.lineTo(16, leg * 6 - 5 - w * 0.5);
        ctx.lineTo(23, leg * 8 + 2 - w);
        ctx.stroke();
      }
      ctx.strokeStyle = fillBody;
      ctx.lineWidth = 2.6;
      for (let leg = -1.5; leg <= 1.5; leg += 1) {
        const w = legWiggle * (Math.abs(leg) < 1 ? -1 : 1);
        ctx.beginPath();
        ctx.moveTo(-7, leg * 4);
        ctx.lineTo(-16, leg * 6 - 5 + w * 0.5);
        ctx.lineTo(-23, leg * 8 + 2 + w);
        ctx.moveTo(7, leg * 4);
        ctx.lineTo(16, leg * 6 - 5 - w * 0.5);
        ctx.lineTo(23, leg * 8 + 2 - w);
        ctx.stroke();
      }
    } else if (mob.kind === 'mantis') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 6, 4);
        ctx.lineTo(side * 16, -2);
        ctx.lineTo(side * 12, 11 + legWiggle * 0.4 * side);
        ctx.stroke();
      }
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 2.4;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 6, 4);
        ctx.lineTo(side * 16, -2);
        ctx.lineTo(side * 12, 11 + legWiggle * 0.4 * side);
        ctx.stroke();
      }
    } else if (
      mob.kind === 'ladybug' ||
      mob.kind === 'rhino_beetle' ||
      mob.kind === 'scorpion' ||
      mob.kind === 'ant' ||
      mob.kind === 'mini_crab'
    ) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        for (const oy of [-5, 1, 7]) {
          ctx.beginPath();
          ctx.moveTo(side * 12, oy);
          ctx.lineTo(side * 19, oy + 2 + legWiggle * 0.4 * side);
          ctx.stroke();
        }
      }
    }

    const mobSprite = getMobBodySprite(mob.kind, tintKey, fillBody);
    if (mobSprite) {
      ctx.drawImage(mobSprite, -32, -34, 64, 64);
    } else {
      drawMobBodyStatic(ctx, mob.kind, fillBody);
    }

    if (mob.kind === 'scorpion') {
      const sway = legWiggle * 0.35;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(11 + sway, -22, sway * 0.5, -21);
      ctx.stroke();
      ctx.strokeStyle = fillBody;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(11 + sway, -22, sway * 0.5, -21);
      ctx.stroke();
      fillStrokeCircle(ctx, sway * 0.5, -21, 5, THEME.characters.mobScorpionStinger, INK, 1.5);
    }

    ctx.restore();

    if (mob.hp < mob.maxHp) {
      const bw = 42;
      const pct = Math.max(0, mob.hp / mob.maxHp);
      fillStrokeRoundRect(ctx, -bw * 0.5, -35, bw, 7, 3.2, THEME.characters.mobHpBg, INK, 1.2);
      ctx.fillStyle = THEME.characters.mobHpFill;
      ctx.beginPath();
      ctx.roundRect(-bw * 0.5 + 1, -34, Math.max(3, (bw - 2) * pct), 5, 2.5);
      ctx.fill();
    }

    const mobLevel = mob.level ?? 1;
    const mobTitle = mobLevel > 1 ? `${def.name} (Ур.${mobLevel})` : def.name;
    const mobLabelY = mob.hp < mob.maxHp ? -46 : -34;
    ctx.font = '800 10.5px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const mobNameW = ctx.measureText(mobTitle).width;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeText(mobTitle, -8, mobLabelY);
    ctx.fillStyle = '#F5ECD8';
    ctx.fillText(mobTitle, -8, mobLabelY);

    const infoLocalX = mobNameW * 0.5 + 5;
    const infoLocalY = mobLabelY;
    fillStrokeCircle(ctx, infoLocalX, infoLocalY, 8.5, '#F5ECD8', INK, 1.5);
    ctx.fillStyle = '#1E160F';
    ctx.font = '900 10px "Rubik", sans-serif';
    ctx.fillText('i', infoLocalX, infoLocalY + 0.5);
    frameEntityHotspots.push({
      x: mob.x + infoLocalX,
      y: mob.y + infoLocalY,
      r: 10,
      kind: mob.kind,
      isBoss: false,
      level: mobLevel,
    });

    ctx.restore();
  }
  ctx.restore();
}

function drawMobBodyStatic(
  ctx: CanvasRenderingContext2D,
  kind: MobKind,
  fillBody: string,
) {
  if (kind === 'spider') {
    fillStrokeCircle(ctx, 0, -5, 11.5, fillBody, INK, 1.8);
    fillStrokeCircle(ctx, 0, 4, 13.5, fillBody, INK, 1.8);
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(-3.5, 2);
    ctx.lineTo(3.5, 2);
    ctx.lineTo(0, 6);
    ctx.lineTo(3.5, 10);
    ctx.lineTo(-3.5, 10);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-5, 12);
    ctx.lineTo(-3, 19);
    ctx.lineTo(-1, 13);
    ctx.moveTo(5, 12);
    ctx.lineTo(3, 19);
    ctx.lineTo(1, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = THEME.characters.mobEyeDark;
    ctx.beginPath();
    ctx.arc(-5, 0, 2.2, 0, Math.PI * 2);
    ctx.arc(5, 0, 2.2, 0, Math.PI * 2);
    ctx.arc(-2.5, 4, 1.6, 0, Math.PI * 2);
    ctx.arc(2.5, 4, 1.6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (kind === 'mantis') {
    fillStrokeEllipse(ctx, 0, 4, 13, 11, 0, fillBody, INK, 1.8);
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, 13);
    ctx.stroke();
    fillStrokeRoundRect(ctx, -8, -13, 16, 13, 5, fillBody, INK, 1.7);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-3, -13);
    ctx.lineTo(-7, -20);
    ctx.moveTo(3, -13);
    ctx.lineTo(7, -20);
    ctx.stroke();
    fillStrokeCircle(ctx, -6, -9, 3.2, '#FEF08A', INK, 1.2);
    fillStrokeCircle(ctx, 6, -9, 3.2, '#FEF08A', INK, 1.2);
    return;
  }

  fillStrokeEllipse(ctx, 0, 0, 16.5, 13.5, 0, fillBody, INK, 1.8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.ellipse(-2, -4.5, 10, 4.8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (kind === 'ladybug') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(0, 13);
    ctx.stroke();
    fillStrokeEllipse(ctx, 0, -9.5, 9.5, 4.5, 0, '#1E293B', INK, 1.4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-3, -13);
    ctx.lineTo(-6, -18);
    ctx.moveTo(3, -13);
    ctx.lineTo(6, -18);
    ctx.stroke();
    ctx.fillStyle = THEME.characters.mobLadybugSpot;
    ctx.beginPath();
    ctx.arc(-6.5, -1, 2.7, 0, Math.PI * 2);
    ctx.arc(6.5, -1, 2.7, 0, Math.PI * 2);
    ctx.arc(-4.5, 6.5, 2.4, 0, Math.PI * 2);
    ctx.arc(4.5, 6.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'rhino_beetle') {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.quadraticCurveTo(0, 3, 12, -2);
    ctx.stroke();
    ctx.fillStyle = THEME.characters.mobRhinoHorn;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.lineTo(0, -26);
    ctx.lineTo(4, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'scorpion') {
    fillStrokeCircle(ctx, -16, 4, 4.6, fillBody, INK, 1.4);
    fillStrokeCircle(ctx, 16, 4, 4.6, fillBody, INK, 1.4);
  } else if (kind === 'werewolf') {
    ctx.fillStyle = fillBody;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-12.5, -8);
    ctx.lineTo(-16.5, -24);
    ctx.lineTo(-5, -12.5);
    ctx.moveTo(12.5, -8);
    ctx.lineTo(16.5, -24);
    ctx.lineTo(5, -12.5);
    ctx.fill();
    ctx.stroke();
    fillStrokeEllipse(ctx, 0, 5, 7.5, 5.2, 0, '#CBD5E1', INK, 1.3);
    fillStrokeCircle(ctx, 0, 3.2, 2, INK, INK, 0.8);
  } else if (kind === 'ant') {
    ctx.fillStyle = THEME.characters.mobAntMandible;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, 9);
    ctx.lineTo(-11, 18.5);
    ctx.lineTo(-2, 11);
    ctx.moveTo(6, 9);
    ctx.lineTo(11, 18.5);
    ctx.lineTo(2, 11);
    ctx.fill();
    ctx.stroke();
    fillStrokeCircle(ctx, 0, -13, 6.8, fillBody, INK, 1.6);
  } else if (kind === 'cave_monster') {
    ctx.fillStyle = THEME.characters.mobCaveCrystal;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(-6, -24);
    ctx.lineTo(-1, -10);
    ctx.moveTo(2, -10);
    ctx.lineTo(7, -25);
    ctx.lineTo(11, -8);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'mini_crab') {
    fillStrokeCircle(ctx, -19, -4, 6.8, THEME.characters.mobCrabClaw, INK, 1.6);
    fillStrokeCircle(ctx, 19, -4, 6.8, THEME.characters.mobCrabClaw, INK, 1.6);
  }

  ctx.fillStyle =
    kind === 'werewolf' || kind === 'cave_monster' || kind === 'scorpion'
      ? THEME.characters.mobEyeDark
      : THEME.characters.mobEyeLight;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(-5, -3.5, 2.5, 0, Math.PI * 2);
  ctx.arc(5, -3.5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function getMobBodySprite(
  kind: MobKind,
  tintKey: 'n' | 'h' | 'w',
  fillBody: string,
): HTMLCanvasElement | null {
  const key = `${kind}|${tintKey}`;
  const cached = mobBodySpriteCache.get(key);
  if (cached) return cached;
  const created = createOffscreenSprite(64, 64, 32, 34, (sctx) => {
    drawMobBodyStatic(sctx, kind, fillBody);
  });
  if (created) mobBodySpriteCache.set(key, created);
  return created;
}

export function drawBosses(
  ctx: CanvasRenderingContext2D,
  bosses: BossEntity[],
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
) {
  ctx.save();
  for (const boss of bosses) {
    if (!boss.active || boss.hp <= 0) continue;
    if (
      boss.x < viewMinX - 130 ||
      boss.x > viewMaxX + 130 ||
      boss.y < viewMinY - 130 ||
      boss.y > viewMaxY + 130
    ) {
      continue;
    }
    const def = BOSS_BY_ID[boss.kind];
    const bob = Math.sin(boss.bobPhase) * 3.8;

    ctx.save();
    ctx.translate(boss.x, boss.y);

    // Imposing Boss lair ring (+ Phase 2 crimson outer ring)
    ctx.fillStyle = THEME.characters.bossLairBg;
    ctx.strokeStyle =
      boss.aiState === 'telegraph'
        ? '#EF4444'
        : boss.phase === 2
          ? THEME.characters.bossPhase2Ring
          : def.accentColor;
    ctx.lineWidth = boss.aiState === 'telegraph' || boss.phase === 2 ? 4.4 : 3.2;
    ctx.beginPath();
    ctx.ellipse(0, 38, 60, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (boss.aiState === 'telegraph' && boss.windupTimer && boss.windupTimer > 0) {
      fillStrokeCircle(ctx, 0, -90, 10.5, '#EF4444', INK, 1.8);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 13px "Rubik", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, -89.5);
    }

    if (boss.kind === 'tunnel_golem') {
      ctx.fillStyle = THEME.characters.tunnelArch;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -12, 66, Math.PI, 0);
      ctx.lineTo(66, 36);
      ctx.lineTo(-66, 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = THEME.characters.tunnelArchInner;
      ctx.beginPath();
      ctx.arc(0, -10, 54, Math.PI, 0);
      ctx.lineTo(54, 36);
      ctx.lineTo(-54, 36);
      ctx.closePath();
      ctx.fill();
    }

    ctx.save();
    ctx.translate(0, bob);
    ctx.scale(1.16, 1.16);
    const bodyFill = boss.hitFlash > 0 ? THEME.characters.bossHitFlash : def.bodyColor;

    if (boss.kind === 'king_beetle') {
      // Royal red ermine cape
      ctx.fillStyle = '#DC2626';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, 8);
      ctx.lineTo(-36, 36);
      ctx.lineTo(36, 36);
      ctx.lineTo(26, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden stag horns
      ctx.fillStyle = THEME.characters.kingBeetleGold;
      ctx.beginPath();
      ctx.moveTo(-15, -22);
      ctx.lineTo(-25, -51);
      ctx.lineTo(-6, -28);
      ctx.moveTo(15, -22);
      ctx.lineTo(25, -51);
      ctx.lineTo(6, -28);
      ctx.fill();
      ctx.stroke();

      fillStrokeEllipse(ctx, 0, 0, 37, 33, 0, bodyFill, INK, 2.2);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.beginPath();
      ctx.ellipse(-7, -11, 19, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = THEME.characters.kingBeetleStripe;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, -27);
      ctx.lineTo(0, 30);
      ctx.stroke();

      // Jeweled Gold Crown
      ctx.fillStyle = THEME.characters.kingBeetleGold;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-15, -27);
      ctx.lineTo(-17, -45);
      ctx.lineTo(-5, -33);
      ctx.lineTo(0, -49);
      ctx.lineTo(5, -33);
      ctx.lineTo(17, -45);
      ctx.lineTo(15, -27);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      fillStrokeCircle(ctx, -12, -8, 3.8, '#FEF08A', INK, 1.3);
      fillStrokeCircle(ctx, 12, -8, 3.8, '#FEF08A', INK, 1.3);
    } else if (boss.kind === 'stump_snail') {
      fillStrokeRoundRect(ctx, -39, 4, 78, 24, 12, bodyFill, INK, 2.2);
      fillStrokeCircle(ctx, -5, -11, 32, THEME.characters.snailShell, INK, 2.2);

      ctx.strokeStyle = THEME.characters.snailShellSpiral;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(-5, -11, 19, 0.2, Math.PI * 1.75);
      ctx.stroke();

      fillStrokeRoundRect(ctx, 15, -18, 20, 24, 8, bodyFill, INK, 2);

      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(21, -16);
      ctx.lineTo(20, -25);
      ctx.moveTo(29, -16);
      ctx.lineTo(30, -25);
      ctx.stroke();

      fillStrokeCircle(ctx, 20, -26, 3.8, '#FFFFFF', INK, 1.3);
      fillStrokeCircle(ctx, 30, -26, 3.8, '#FFFFFF', INK, 1.3);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(20.5, -26, 1.8, 0, Math.PI * 2);
      ctx.arc(30.5, -26, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (boss.kind === 'commando_chick' || boss.kind === 'mondo_chick') {
      const sz = boss.kind === 'mondo_chick' ? 1.24 : 0.98;
      ctx.save();
      ctx.scale(sz, sz);

      fillStrokeEllipse(ctx, -29, 3, 9.5, 15, 0.4, def.accentColor, INK, 1.8);
      fillStrokeEllipse(ctx, 29, 3, 9.5, 15, -0.4, def.accentColor, INK, 1.8);

      fillStrokeEllipse(ctx, 0, 4, 30, 27, 0, bodyFill, INK, 2.2);
      fillStrokeCircle(ctx, 0, -21, 22.5, bodyFill, INK, 2.2);

      if (boss.kind === 'commando_chick') {
        ctx.fillStyle = THEME.characters.chickHelmet;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -24, 23, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = THEME.characters.mondoCrown;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-14, -38);
        ctx.lineTo(-16, -54);
        ctx.lineTo(-5, -42);
        ctx.lineTo(0, -56);
        ctx.lineTo(5, -42);
        ctx.lineTo(16, -54);
        ctx.lineTo(14, -38);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = THEME.characters.chickBeak;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-7, -16.5);
      ctx.lineTo(7, -16.5);
      ctx.lineTo(0, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      fillStrokeCircle(ctx, -8.8, -23.5, 3.2, INK, '#FFFFFF', 1.2);
      fillStrokeCircle(ctx, 8.8, -23.5, 3.2, INK, '#FFFFFF', 1.2);

      ctx.restore();
    } else if (boss.kind === 'coconut_crab') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        for (const oy of [4, 14]) {
          ctx.beginPath();
          ctx.moveTo(side * 28, oy);
          ctx.lineTo(side * 46, oy + 9);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = bodyFill;
      ctx.lineWidth = 4.2;
      for (const side of [-1, 1]) {
        for (const oy of [4, 14]) {
          ctx.beginPath();
          ctx.moveTo(side * 28, oy);
          ctx.lineTo(side * 46, oy + 9);
          ctx.stroke();
        }
      }
      fillStrokeCircle(ctx, -41, -6, 15.5, bodyFill, INK, 2);
      fillStrokeCircle(ctx, 41, -6, 15.5, bodyFill, INK, 2);

      fillStrokeEllipse(ctx, 0, -4, 36, 30, 0, THEME.characters.coconutShell, INK, 2.2);
      fillStrokeEllipse(ctx, 0, 7, 24, 14.5, 0, THEME.characters.coconutMeat, INK, 1.6);

      fillStrokeCircle(ctx, -10.5, -5, 4, THEME.characters.mobEyeDark, INK, 1.3);
      fillStrokeCircle(ctx, 10.5, -5, 4, THEME.characters.mobEyeDark, INK, 1.3);
    } else if (boss.kind === 'vicious_bee') {
      fillStrokeEllipse(ctx, -13, -27, 21, 11.5, -0.35, 'rgba(244, 63, 94, 0.52)', INK, 1.8);
      fillStrokeEllipse(ctx, 13, -27, 21, 11.5, 0.35, 'rgba(244, 63, 94, 0.52)', INK, 1.8);

      fillStrokeRoundRect(ctx, -31, -20, 62, 40, 15, bodyFill, INK, 2.2);

      ctx.fillStyle = def.accentColor;
      ctx.fillRect(-18, -18, 9, 36);
      ctx.fillRect(0, -18, 9, 36);

      ctx.fillStyle = THEME.characters.viciousSpike;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-31, -6);
      ctx.lineTo(-49, 0);
      ctx.lineTo(-31, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      fillStrokeCircle(ctx, 15, -5.5, 4, THEME.characters.mobEyeDark, INK, 1.3);
      fillStrokeCircle(ctx, 23, -5.5, 3.6, THEME.characters.mobEyeDark, INK, 1.3);
    } else {
      // Tunnel Golem (Туннельный голем): Faceted Slate Armor + Cyan Crystal Shards + Rune Core
      // Floating shoulder crystal shards
      for (const side of [-1, 1] as const) {
        ctx.fillStyle = boss.phase === 2 ? '#F43F5E' : '#38BDF8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(side * 24, -18);
        ctx.lineTo(side * 44, -44);
        ctx.lineTo(side * 48, -14);
        ctx.lineTo(side * 30, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Heavy stone/slate torso & gauntlets
      fillStrokeRoundRect(ctx, -40, 2, 16, 30, 6, '#1E293B', INK, 2);
      fillStrokeRoundRect(ctx, 24, 2, 16, 30, 6, '#1E293B', INK, 2);
      fillStrokeRoundRect(ctx, -30, -20, 60, 52, 12, bodyFill, INK, 2.2);
      // Glowing chest rune core
      fillStrokeCircle(ctx, 0, 5, 11.5, '#0F172A', '#38BDF8', 2);
      fillStrokeCircle(ctx, 0, 5, 6.2, boss.phase === 2 ? '#FB7185' : '#7DD3FC', '#E0F2FE', 1);
      // Faceted stone helm + glowing visor eyes
      fillStrokeRoundRect(ctx, -22, -46, 44, 30, 9, bodyFill, INK, 2.2);
      fillStrokeRoundRect(ctx, -15, -36, 30, 9, 4, '#0F172A', '#38BDF8', 1.4);
      fillStrokeCircle(ctx, -7, -31.5, 3, boss.phase === 2 ? '#F43F5E' : '#38BDF8', INK, 0.9);
      fillStrokeCircle(ctx, 7, -31.5, 3, boss.phase === 2 ? '#F43F5E' : '#38BDF8', INK, 0.9);
    }

    ctx.restore();

    ctx.font = '900 12px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = THEME.characters.bearNameStroke;
    ctx.lineWidth = 3.6;
    const label = `${def.name} (Ур. ${boss.level}${boss.phase === 2 ? ' · Ф2' : ''})`;
    const labelW = ctx.measureText(label).width;
    ctx.strokeText(label, -9, -70);
    ctx.fillStyle = boss.phase === 2 ? '#FCA5A5' : def.accentColor;
    ctx.fillText(label, -9, -70);

    const bossInfoX = labelW * 0.5 + 5;
    const bossInfoY = -70;
    fillStrokeCircle(ctx, bossInfoX, bossInfoY, 9.5, '#F5ECD8', INK, 1.6);
    ctx.fillStyle = '#1E160F';
    ctx.font = '900 11px "Rubik", sans-serif';
    ctx.fillText('i', bossInfoX, bossInfoY + 0.5);
    frameEntityHotspots.push({
      x: boss.x + bossInfoX,
      y: boss.y + bossInfoY,
      r: 11,
      kind: boss.kind,
      isBoss: true,
      level: boss.level,
    });

    ctx.restore();
  }
  ctx.restore();
}

export function drawRoboMobs(
  ctx: CanvasRenderingContext2D,
  roboMobs: RoboMobEntity[],
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
  elapsedSec: number,
) {
  if (roboMobs.length === 0) return;
  ctx.save();
  for (const mob of roboMobs) {
    if (mob.hp <= 0) continue;
    if (
      mob.x < viewMinX - 70 ||
      mob.x > viewMaxX + 70 ||
      mob.y < viewMinY - 70 ||
      mob.y > viewMaxY + 70
    ) {
      continue;
    }
    const def = ROBO_MOBS[mob.kind];
    const isMega = mob.kind === 'mega_mechsquito';
    const isGear = mob.kind === 'cogmower' || mob.kind === 'golden_cogmower';
    const bob = isGear ? Math.sin(mob.bobPhase) * 1.5 : Math.sin(mob.bobPhase * 1.3) * 4.5;

    ctx.save();
    ctx.translate(mob.x, mob.y);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 16, isMega ? 24 : 18, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, bob);
    ctx.scale(1.16, 1.16);
    const bodyFill = mob.hitFlash > 0 ? THEME.characters.mobHitFlash : def.bodyColor;

    if (isGear) {
      ctx.save();
      ctx.rotate(elapsedSec * (mob.kind === 'golden_cogmower' ? 3.4 : 2.3));
      for (let t = 0; t < 8; t++) {
        ctx.save();
        ctx.rotate((t / 8) * Math.PI * 2);
        fillStrokeRoundRect(ctx, -3.5, -20.5, 7, 7, 1.6, def.accentColor, INK, 1.4);
        ctx.restore();
      }
      ctx.restore();

      fillStrokeCircle(ctx, 0, 0, 15.2, bodyFill, INK, 1.8);
      fillStrokeCircle(ctx, 0, 0, 6.8, def.accentColor, INK, 1.4);
      fillStrokeCircle(ctx, 0, 0, 2.8, '#0F172A', '#38BDF8', 1);
    } else {
      const scale = isMega ? 1.28 : 1.0;
      ctx.save();
      ctx.scale(scale, scale);

      const wingFlap = Math.sin(elapsedSec * 28 + mob.id) * 2.5;
      fillStrokeEllipse(ctx, -11.5, -10.5 + wingFlap * 0.35, 9.8, 4.5, -0.35, 'rgba(56, 189, 248, 0.65)', INK, 1.3);
      fillStrokeEllipse(ctx, 11.5, -10.5 + wingFlap * 0.35, 9.8, 4.5, 0.35, 'rgba(56, 189, 248, 0.65)', INK, 1.3);

      fillStrokeRoundRect(ctx, -15, -11, 30, 22, 8.5, bodyFill, INK, 1.8);
      fillStrokeRoundRect(ctx, -10, -4.5, 20, 6.2, 2.6, '#0F172A', def.accentColor, 1.3);
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.arc(-4.5, -1.4, 2, 0, Math.PI * 2);
      ctx.arc(4.5, -1.4, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = def.accentColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-3.2, 10.5);
      ctx.lineTo(3.2, 10.5);
      ctx.lineTo(0, 19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    ctx.restore();

    const bw = isMega ? 48 : 40;
    const pct = Math.max(0, Math.min(1, mob.hp / mob.maxHp));
    fillStrokeRoundRect(ctx, -bw * 0.5, isMega ? -35 : -30, bw, 6.5, 3, THEME.characters.mobHpBg, INK, 1.1);
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5 + 1, isMega ? -34 : -29, Math.max(2, (bw - 2) * pct), 4.5, 2);
    ctx.fill();

    ctx.restore();
  }
  ctx.restore();
}

export function drawAntChallengeMobs(
  ctx: CanvasRenderingContext2D,
  antMobs: AntChallengeMobEntity[],
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
  elapsedSec: number,
) {
  if (antMobs.length === 0) return;
  ctx.save();
  for (const mob of antMobs) {
    if (mob.hp <= 0) continue;
    if (
      mob.x < viewMinX - 70 ||
      mob.x > viewMaxX + 70 ||
      mob.y < viewMinY - 70 ||
      mob.y > viewMaxY + 70
    ) {
      continue;
    }
    const def = ANT_MOB_BY_KIND[mob.kind];
    const isGiant = mob.kind === 'giant_ant';
    const isFlying = mob.kind === 'flying_ant';
    const scale = (isGiant ? 1.44 : mob.kind === 'army_ant' ? 1.18 : 1.04) * 1.08;
    const bob = isFlying ? Math.sin(mob.bobPhase * 1.4) * 5.2 : Math.sin(mob.bobPhase) * 2;

    ctx.save();
    ctx.translate(mob.x, mob.y);

    ctx.fillStyle = THEME.characters.shadow;
    ctx.beginPath();
    ctx.ellipse(0, 15 * scale, 17 * scale, 6.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, bob);
    ctx.scale(scale, scale);

    const fill = mob.hitFlash > 0 ? THEME.characters.mobHitFlash : def.bodyColor;
    const accent = mob.hitFlash > 0 ? THEME.characters.mobHitFlash : def.accentColor;

    const legSwing = Math.sin(elapsedSec * 16 + mob.id) * 3.2;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    for (let l = -1; l <= 1; l++) {
      ctx.beginPath();
      ctx.moveTo(-5, l * 4);
      ctx.lineTo(-15.5, l * 6 + legSwing * (l === 0 ? -1 : 1));
      ctx.moveTo(5, l * 4);
      ctx.lineTo(15.5, l * 6 - legSwing * (l === 0 ? -1 : 1));
      ctx.stroke();
    }

    if (isFlying) {
      const wingTilt = Math.sin(elapsedSec * 28 + mob.id) * 0.22;
      fillStrokeEllipse(ctx, -11, -4, 9.8, 4.4, -0.4 + wingTilt, 'rgba(224, 242, 254, 0.85)', INK, 1.3);
      fillStrokeEllipse(ctx, 11, -4, 9.8, 4.4, 0.4 - wingTilt, 'rgba(224, 242, 254, 0.85)', INK, 1.3);
    }

    fillStrokeEllipse(ctx, 0, 8.5, 9.2, 10.2, 0, fill, INK, 1.6);
    fillStrokeEllipse(ctx, 0, -1, 6.8, 7.2, 0, fill, INK, 1.6);
    fillStrokeEllipse(ctx, 0, -10.5, 7.8, 7, 0, fill, INK, 1.6);

    fillStrokeRoundRect(ctx, -6.5, 5, 13, 4.2, 2, accent, INK, 1);

    ctx.fillStyle = accent;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-4, -15.5);
    ctx.lineTo(-9.5, -22.5);
    ctx.lineTo(-1, -17.5);
    ctx.moveTo(4, -15.5);
    ctx.lineTo(9.5, -22.5);
    ctx.lineTo(1, -17.5);
    ctx.fill();
    ctx.stroke();

    fillStrokeCircle(ctx, -2.8, -11.2, 2, THEME.effects.tokenBg, INK, 0.9);
    fillStrokeCircle(ctx, 2.8, -11.2, 2, THEME.effects.tokenBg, INK, 0.9);

    ctx.restore();

    const bw = isGiant ? 50 : 38;
    const pct = Math.max(0, Math.min(1, mob.hp / Math.max(1, mob.maxHp)));
    fillStrokeRoundRect(ctx, -bw * 0.5, -31 * scale, bw, 6.5, 3, THEME.characters.mobHpBg, INK, 1.1);
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5 + 1, -30 * scale, Math.max(2, (bw - 2) * pct), 4.5, 2);
    ctx.fill();

    ctx.restore();
  }
  ctx.restore();
}
