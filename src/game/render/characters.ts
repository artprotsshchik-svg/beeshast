import {
  ANT_MOB_BY_KIND,
  BEARS,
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
  getBearQuestView,
  getCurrentTool,
  getEquippedBeequipForBee,
} from '../logic';
import { HIVE_ZONE_RADIUS, THEME } from '../theme';
import type {
  ActiveBuffs,
  BearId,
  BeequipId,
  GameSaveState,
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

function drawEquippedToolSprite(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  tool: ToolDef,
  swingProg: number,
) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.48 + swingProg * 1.25);

  // Smooth plastic handle (zero dark outline)
  ctx.fillStyle = tool.handleColor;
  ctx.beginPath();
  ctx.roundRect(-2.2, -19, 4.4, 24, 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.roundRect(-1.4, -18, 1.5, 21, 1);
  ctx.fill();

  if (tool.id === 'scoop' || tool.id === 'super_scooper') {
    const sz = tool.id === 'super_scooper' ? 10.5 : 7.5;
    ctx.fillStyle = tool.color;
    ctx.beginPath();
    ctx.ellipse(0, -22, sz, sz * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-sz * 0.22, -23.5, sz * 0.45, sz * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool.id === 'rake') {
    ctx.fillStyle = tool.color;
    ctx.beginPath();
    ctx.roundRect(-11, -22, 22, 4.5, 2);
    ctx.fill();
    for (let t = -8.5; t <= 8.5; t += 4.25) {
      ctx.beginPath();
      ctx.roundRect(t - 1.2, -27.5, 2.4, 6, 1);
      ctx.fill();
    }
  } else if (tool.id === 'clippers') {
    ctx.fillStyle = tool.color;
    ctx.beginPath();
    ctx.moveTo(-2.5, -17);
    ctx.lineTo(-8, -29);
    ctx.lineTo(0, -24);
    ctx.lineTo(8, -29);
    ctx.lineTo(2.5, -17);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(0, -21, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool.id === 'magnet') {
    ctx.strokeStyle = tool.color;
    ctx.lineWidth = 4.8;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(0, -22, 7.5, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = THEME.characters.magnetTips;
    ctx.beginPath();
    ctx.roundRect(-10, -22, 4.8, 5, 1.5);
    ctx.roundRect(5.2, -22, 4.8, 5, 1.5);
    ctx.fill();
  } else if (tool.id === 'vacuum') {
    ctx.fillStyle = tool.color;
    ctx.beginPath();
    ctx.roundRect(-5.5, -23, 11, 13, 3.5);
    ctx.fill();
    ctx.fillStyle = THEME.characters.vacuumNozzle;
    ctx.beginPath();
    ctx.moveTo(-4.5, -23);
    ctx.lineTo(-9, -32);
    ctx.lineTo(9, -32);
    ctx.lineTo(4.5, -23);
    ctx.closePath();
    ctx.fill();
  } else if (tool.id === 'pulsar') {
    ctx.fillStyle = tool.color;
    ctx.beginPath();
    ctx.arc(0, -24, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -24, 5.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (tool.id === 'electro_magnet') {
    ctx.strokeStyle = tool.color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -22, 8.5, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.roundRect(-11, -22, 5, 5.5, 1.5);
    ctx.roundRect(6, -22, 5, 5.5, 1.5);
    ctx.fill();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.lineTo(0, -26);
    ctx.lineTo(4, -22);
    ctx.stroke();
  } else if (tool.id === 'honey_dipper' || tool.id === 'porcelain_dipper') {
    const isPorcelain = tool.id === 'porcelain_dipper';
    ctx.fillStyle = tool.color;
    ctx.beginPath();
    ctx.roundRect(-7.5, -31, 15, 13, 6);
    ctx.fill();
    ctx.fillStyle = isPorcelain ? '#CBD5E1' : '#B45309';
    ctx.fillRect(-7.5, -27, 15, 2.2);
    ctx.fillRect(-7.5, -22.5, 15, 2.2);
  } else if (tool.id === 'bubble_wand') {
    ctx.strokeStyle = tool.color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -26, 8.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.beginPath();
    ctx.arc(0, -26, 7.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool.id === 'scythe' || tool.id === 'dark_scythe') {
    const isDark = tool.id === 'dark_scythe';
    ctx.fillStyle = tool.color;
    ctx.beginPath();
    ctx.moveTo(-2, -20);
    ctx.quadraticCurveTo(15, -34, 17, -14);
    ctx.quadraticCurveTo(8, -23, -2, -16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = isDark ? '#FDA4AF' : '#FEF08A';
    ctx.beginPath();
    ctx.arc(3, -23, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool.id === 'petal_wand') {
    ctx.fillStyle = tool.color;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 6.5, -25 + Math.sin(a) * 6.5, 4.5, 2.6, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, -25, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool.id === 'tide_popper') {
    ctx.fillStyle = tool.color;
    ctx.beginPath();
    ctx.roundRect(-6.5, -30, 13, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.moveTo(-9, -30);
    ctx.lineTo(0, -37);
    ctx.lineTo(9, -30);
    ctx.closePath();
    ctx.fill();
  } else if (tool.id === 'gummyballer') {
    ctx.fillStyle = tool.color;
    ctx.beginPath();
    ctx.roundRect(-5, -28, 10, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(0, -31, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A855F7';
    ctx.beginPath();
    ctx.arc(-2, -32.5, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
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
        : Math.sin(elapsedSec * 2.6) * -1.2;
  const legSwing =
    jumpAltitude > 1 ? 0 : isWalking ? Math.sin(runCycle) * 7.5 * walkSpeedRatio : 0;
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

  // Soft ground shadow proportional to 1.5x Roblox hero scale & flight altitude
  ctx.fillStyle = THEME.characters.playerShadow;
  ctx.beginPath();
  ctx.ellipse(
    0,
    22,
    THEME.scales.playerShadowRx * altShadowScale,
    THEME.scales.playerShadowRy * altShadowScale,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  if (pollenMarkActive && jumpAltitude < 20) {
    ctx.strokeStyle = THEME.effects.pollenMarkAura;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, -14, 44, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (honeyMarkActive && jumpAltitude < 20) {
    ctx.strokeStyle = THEME.effects.honeyMarkAura;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, -20, 38, 42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(0, walkBob - jumpAltitude);
  ctx.scale(
    playerFacing * THEME.scales.player * scaleX * altScaleBoost,
    THEME.scales.player * scaleY * altScaleBoost,
  );

  // Blocky Backpack with visible segmented White / Blue / Red pollen fill
  const packScale = 1 + backpackPulse * 0.12;
  ctx.save();
  ctx.translate(-12, -13);
  ctx.scale(packScale, packScale);
  const packW =
    backpack.id === 'pouch'
      ? 12
      : backpack.id === 'jar'
        ? 14
        : backpack.id === 'compressor' || backpack.id === 'elite_barrel'
          ? 18
          : backpack.id === 'port_o_hive' || backpack.id === 'porcelain_port_o_hive' || backpack.id === 'coconut_canister'
            ? 20
            : 15;
  const packH =
    backpack.id === 'pouch'
      ? 20
      : backpack.id === 'mega_jug' || backpack.id === 'compressor' || backpack.id === 'elite_barrel'
        ? 28
        : backpack.id === 'port_o_hive' || backpack.id === 'porcelain_port_o_hive' || backpack.id === 'coconut_canister'
          ? 31
          : 24;

  ctx.fillStyle = backpack.color;
  ctx.beginPath();
  ctx.roundRect(
    -packW * 0.5 - 1,
    -packH * 0.5,
    packW,
    packH,
    backpack.id === 'jar' || backpack.id === 'coconut_canister' ? 7 : 4.5,
  );
  ctx.fill();

  // Top plastic rim on backpack
  ctx.fillStyle = backpack.accentColor;
  ctx.beginPath();
  ctx.roundRect(-packW * 0.5, -packH * 0.5, packW - 2, 4, 2);
  ctx.fill();

  // Glass window showing colored pollen layers (white / blue / red)
  const winX = -4;
  const winY = -packH * 0.5 + 5;
  const winW = 7;
  const winH = packH - 9;
  ctx.fillStyle = THEME.characters.backpackWindowBg;
  ctx.beginPath();
  ctx.roundRect(winX, winY, winW, winH, 2);
  ctx.fill();

  if (fillRatio > 0.01) {
    const filledH = Math.max(2, winH * fillRatio);
    const totalColor =
      backpackPollenColors.white + backpackPollenColors.blue + backpackPollenColors.red;
    if (totalColor > 0.01) {
      const wFrac = backpackPollenColors.white / totalColor;
      const bFrac = backpackPollenColors.blue / totalColor;
      const rFrac = backpackPollenColors.red / totalColor;
      let cursorY = winY + winH;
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
        ctx.fillRect(winX + 0.5, cursorY, winW - 1, sh + 0.4);
      }
    } else {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(winX + 0.5, winY + winH - filledH, winW - 1, filledH);
    }
  }

  // Gloss strip on backpack window
  ctx.fillStyle = THEME.characters.backpackGloss;
  ctx.fillRect(winX + 1, winY + 1, 2, winH - 2);
  ctx.restore();

  // Blocky Roblox Legs + Boots
  const equippedBoots = save.bootsId ? BOOTS_BY_ID[save.bootsId] : null;
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.roundRect(-7.5, 4 - legSwing * 0.15, 6.2, 11.5 + legSwing * 0.3, 2.5);
  ctx.roundRect(1.5, 4 + legSwing * 0.15, 6.2, 11.5 - legSwing * 0.3, 2.5);
  ctx.fill();

  if (equippedBoots) {
    ctx.fillStyle = equippedBoots.color;
    ctx.beginPath();
    ctx.roundRect(-8 - legSwing * 0.45, 11.5, 7.5, 5.5, 2.2);
    ctx.roundRect(1 + legSwing * 0.45, 11.5, 7.5, 5.5, 2.2);
    ctx.fill();
    ctx.fillStyle = equippedBoots.accentColor;
    ctx.fillRect(-7 - legSwing * 0.45, 11.8, 5.5, 1.8);
    ctx.fillRect(2 + legSwing * 0.45, 11.8, 5.5, 1.8);
  } else {
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.roundRect(-8 - legSwing * 0.45, 12, 7.2, 5, 2);
    ctx.roundRect(1 + legSwing * 0.45, 12, 7.2, 5, 2);
    ctx.fill();
  }

  // Back arm (subtle depth)
  ctx.fillStyle = THEME.characters.playerTunicShade;
  ctx.beginPath();
  ctx.roundRect(-12, -17 - legSwing * 0.25, 5.5, 13, 2.5);
  ctx.fill();

  // Blocky Roblox Torso
  ctx.fillStyle = THEME.characters.playerTunic;
  ctx.beginPath();
  ctx.roundRect(-10, -21, 20, 26, 5);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath();
  ctx.roundRect(-8.5, -19.5, 17, 6, 3);
  ctx.fill();

  // Belt & Suspenders
  const equippedBelt = save.beltId ? BELT_BY_ID[save.beltId] : null;
  ctx.fillStyle = equippedBelt ? equippedBelt.color : THEME.characters.playerDefaultBelt;
  ctx.beginPath();
  ctx.roundRect(-10, -3.5, 20, 5, 2);
  ctx.fill();
  ctx.fillRect(-2.2, -20.5, 4.4, 17);
  if (equippedBelt) {
    ctx.fillStyle = equippedBelt.accentColor;
    ctx.beginPath();
    ctx.roundRect(-3.8, -4, 7.6, 6, 2);
    ctx.fill();
  }

  // Equipped Shoulder Guards
  const equippedGuard = save.guardId ? GUARD_BY_ID[save.guardId] : null;
  if (equippedGuard) {
    ctx.fillStyle = equippedGuard.color;
    ctx.beginPath();
    ctx.roundRect(-13.5, -22, 7.5, 9, 3);
    ctx.roundRect(6.5, -22, 7.5, 9, 3);
    ctx.fill();
    ctx.fillStyle = equippedGuard.accentColor;
    ctx.beginPath();
    ctx.roundRect(-12.5, -21, 5.5, 3, 1.5);
    ctx.roundRect(7.5, -21, 5.5, 3, 1.5);
    ctx.fill();
  }

  // Blocky Roblox Head (smooth rounded square)
  ctx.fillStyle = THEME.characters.playerSkinShade;
  ctx.beginPath();
  ctx.roundRect(-7.5, -38, 18.5, 17.5, 5.5);
  ctx.fill();

  ctx.fillStyle = THEME.characters.playerSkin;
  ctx.beginPath();
  ctx.roundRect(-7.5, -39, 18, 16.5, 5.5);
  ctx.fill();

  // Mask or Beekeeper Cap
  const equippedMask = save.maskId ? MASK_BY_ID[save.maskId] : null;
  if (equippedMask) {
    ctx.fillStyle = equippedMask.color;
    ctx.beginPath();
    ctx.roundRect(-7, -39.5, 18, 15, 5.5);
    ctx.fill();
    ctx.fillStyle = equippedMask.accentColor;
    ctx.beginPath();
    ctx.roundRect(1, -34.5, 9, 4.8, 2.2);
    ctx.fill();
    if (equippedMask.id === 'demon_mask') {
      ctx.beginPath();
      ctx.moveTo(-4, -39);
      ctx.lineTo(-7.5, -46);
      ctx.lineTo(-0.5, -40);
      ctx.moveTo(7, -39);
      ctx.lineTo(10.5, -46);
      ctx.lineTo(3.5, -40);
      ctx.fill();
    } else if (equippedMask.id === 'diamond_mask') {
      ctx.beginPath();
      ctx.moveTo(2, -45.5);
      ctx.lineTo(6.5, -40);
      ctx.lineTo(2, -37.5);
      ctx.lineTo(-2.5, -40);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(2.5, -40.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = THEME.characters.playerHatBrim;
    ctx.beginPath();
    ctx.roundRect(-11, -39.5, 25, 4.5, 2.2);
    ctx.fill();
    ctx.fillStyle = THEME.characters.playerHat;
    ctx.beginPath();
    ctx.roundRect(-7, -45.5, 17, 7, 3.5);
    ctx.fill();

    ctx.fillStyle = THEME.characters.playerEye;
    ctx.beginPath();
    ctx.arc(6.5, -30.5, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Front Arm + Equipped Tool
  const swingProg =
    swingAnimTimer > 0
      ? Math.sin((1 - swingAnimTimer / Math.max(0.05, swingAnimDuration)) * Math.PI)
      : 0;
  const armSwing = swingProg * 11 + (isWalking ? Math.sin(runCycle) * 4.5 : 0);
  const handX = 12 + armSwing * 0.45;
  const handY = -4 - swingProg * 5.5;

  ctx.strokeStyle = THEME.characters.playerTunicShade;
  ctx.lineWidth = 5.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -14);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  drawEquippedToolSprite(ctx, handX, handY, tool, swingProg);

  ctx.fillStyle = THEME.characters.playerSkin;
  ctx.beginPath();
  ctx.arc(handX, handY, 3.6, 0, Math.PI * 2);
  ctx.fill();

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
      : bee.speciesId === 'bomber'
        ? THEME.scales.beeBomber
        : THEME.scales.beeBase;
  const scale = baseScale * (bee.gifted ? THEME.scales.beeGiftedMult : 1.0);
  const alt = bee.altitude;

  // Altitude-dependent ground shadow
  const shadowScale = Math.max(0.45, 1 - alt / 76);
  ctx.fillStyle = THEME.characters.shadow;
  ctx.beginPath();
  ctx.ellipse(
    bee.x,
    bee.y + 11,
    11.5 * shadowScale * scale,
    4.6 * shadowScale * scale,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Gifted golden shimmer aura
  if (bee.gifted) {
    const pulse = (16.5 + Math.sin(elapsedSec * 5 + bee.wingPhase * 0.1) * 2.5) * (scale / 1.15);
    ctx.strokeStyle = THEME.characters.beeGiftedAuraStroke;
    ctx.fillStyle = THEME.characters.beeGiftedAuraFill;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(bee.x, bee.y - alt, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (bee.radioactive) {
    const radR = (15.5 + Math.sin(elapsedSec * 7 + bee.wingPhase * 0.1) * 2) * (scale / 1.15);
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
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bee.x, bee.y, 145, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Harvesting beam
  if (bee.state === 'harvesting' && bee.targetFlowerKey !== null) {
    const target = activeFlowerByKey.get(bee.targetFlowerKey);
    if (target) {
      ctx.strokeStyle = species.accentColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bee.x, bee.y - alt + 4);
      ctx.lineTo(target.x, target.y - 6);
      ctx.stroke();
    }
  }

  const facing = bee.vx >= -5 ? 1 : -1;
  const flap = Math.sin(bee.wingPhase) * 3.8;

  ctx.save();
  ctx.translate(bee.x, bee.y - alt);
  ctx.scale(facing * scale, scale);

  // Smooth plastic wings (no dark outline)
  ctx.fillStyle = species.wingTint;
  ctx.beginPath();
  ctx.ellipse(-4, -9.5 + flap * 0.45, 7.2, 4.4, -0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-4.5, -10.5 + flap * 0.45, 4.5, 2.2, -0.28, 0, Math.PI * 2);
  ctx.fill();

  // Color-coded blocky plastic body
  ctx.fillStyle = species.bodyColor;
  ctx.beginPath();
  ctx.roundRect(-12, -8.5, 24, 17, 6);
  ctx.fill();

  // Top plastic gloss highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.roundRect(-10, -7.5, 20, 5, 3);
  ctx.fill();

  // Gifted subtle border rim
  if (bee.gifted) {
    ctx.strokeStyle = THEME.world.hiveGiftedBorder;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-12, -8.5, 24, 17, 6);
    ctx.stroke();
  }

  // Stripes
  ctx.fillStyle = species.stripeColor;
  ctx.fillRect(-8.5, -7.5, 4.2, 15);
  ctx.fillRect(-2, -7.5, 4.2, 15);

  // Subtle color dot badge on tail so red/blue/white/neutral read cleanly
  const colorBadge =
    species.color === 'red'
      ? '#FB7185'
      : species.color === 'blue'
        ? '#38BDF8'
        : species.color === 'white'
          ? '#FFFFFF'
          : '#FACC15';
  ctx.fillStyle = colorBadge;
  ctx.beginPath();
  ctx.arc(-10.5, 0, 2.3, 0, Math.PI * 2);
  ctx.fill();

  if (bee.mutationKind) {
    const mMeta = BEE_MUTATION_META[bee.mutationKind];
    if (mMeta) {
      ctx.fillStyle = mMeta.color;
      ctx.beginPath();
      ctx.arc(-4.5, -5.2, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (bee.beequipColor) {
    ctx.fillStyle = bee.beequipColor;
    ctx.beginPath();
    ctx.roundRect(1.5, 4.2, 5.2, 4.2, 1.8);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(4.1, 6.1, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Face & Eyes
  if (bee.speciesId === 'cool') {
    ctx.fillStyle = THEME.characters.beeCoolSunglasses;
    ctx.beginPath();
    ctx.roundRect(3.5, -4.8, 8.2, 4.2, 1.5);
    ctx.fill();
    ctx.fillStyle = THEME.characters.beeCoolLens;
    ctx.fillRect(4.6, -3.9, 2.4, 1.8);
    ctx.fillRect(8.4, -3.9, 2.4, 1.8);
  } else {
    ctx.fillStyle =
      bee.speciesId === 'spicy' ? THEME.characters.beeSpicyEyes : THEME.characters.playerEye;
    ctx.beginPath();
    ctx.arc(6.8, -2.2, 2.1, 0, Math.PI * 2);
    ctx.arc(10.2, -2.2, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distinctive accessories for special / rare / mythic bees
  if (bee.speciesId === 'bomber' || bee.speciesId === 'rascal') {
    ctx.fillStyle =
      bee.speciesId === 'rascal'
        ? THEME.characters.beeRascalHelmet
        : THEME.characters.beeBomberHelmet;
    ctx.beginPath();
    ctx.roundRect(4, -7.5, 7.5, 5.5, 2.2);
    ctx.fill();
  } else if (bee.speciesId === 'shocked') {
    ctx.fillStyle = THEME.characters.beeShockedHorn;
    ctx.beginPath();
    ctx.moveTo(1, -8);
    ctx.lineTo(5.5, -17);
    ctx.lineTo(8.5, -8);
    ctx.closePath();
    ctx.fill();
  } else if (bee.speciesId === 'bubble' || bee.speciesId === 'tadpole') {
    ctx.fillStyle = THEME.characters.beeBubbleTint;
    ctx.beginPath();
    ctx.arc(4, -13, 3.4, 0, Math.PI * 2);
    ctx.arc(-7, -12, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (bee.speciesId === 'digital') {
    // Digital visor + cyan holographic antenna
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(3.2, -5.2, 8.6, 5.2, 2);
    ctx.fill();
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(4.5, -3.6, 2.5, 2.0);
    ctx.fillRect(8.2, -3.6, 2.5, 2.0);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, -8.5);
    ctx.lineTo(5.5, -14.5);
    ctx.stroke();
    ctx.fillStyle = '#E879F9';
    ctx.beginPath();
    ctx.arc(5.5, -15, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isRoyal || isMythic) {
    ctx.fillStyle = isMythic
      ? THEME.characters.beeMythicCrown
      : THEME.characters.beeRoyalCrown;
    ctx.beginPath();
    ctx.moveTo(-1, -8);
    ctx.lineTo(1.5, -16);
    ctx.lineTo(4.5, -11);
    ctx.lineTo(7.5, -16.5);
    ctx.lineTo(10.5, -8);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function drawBssHive(
  ctx: CanvasRenderingContext2D,
  save: GameSaveState,
  inZone: boolean,
  converting: boolean,
  elapsedSec: number,
) {
  ctx.save();

  // Convert pad on plaza floor
  const padPulse = 1 + Math.sin(elapsedSec * 3.5) * 0.04;
  ctx.fillStyle = inZone ? THEME.world.hivePadActiveFill : THEME.world.hivePadIdleFill;
  ctx.strokeStyle = inZone ? THEME.world.hivePadActiveStroke : THEME.world.hivePadIdleStroke;
  ctx.lineWidth = inZone ? 4 : 3;
  ctx.beginPath();
  ctx.ellipse(
    HIVE_PLAZA.padX,
    HIVE_PLAZA.padY,
    HIVE_ZONE_RADIUS * padPulse,
    HIVE_ZONE_RADIUS * 0.52 * padPulse,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.stroke();

  const padText = converting
    ? 'ПЕРЕРАБОТКА В МЁД...'
    : inZone
      ? 'УЛЕЙ · СДЕЛАТЬ МЁД [E]'
      : 'УЛЕЙ · ПОДОЙДИТЕ СЮДА';
  ctx.font = '800 11.5px "Rubik", sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = THEME.world.hivePadTextStroke;
  ctx.lineWidth = 3.5;
  ctx.strokeText(padText, HIVE_PLAZA.padX, HIVE_PLAZA.padY + 4);
  ctx.fillStyle = inZone ? THEME.world.hivePadActiveText : THEME.world.hivePadIdleText;
  ctx.fillText(padText, HIVE_PLAZA.padX, HIVE_PLAZA.padY + 4);

  // Full 5x10 Honeycomb Hive Wall sized so the entire wall fits cleanly in frame at zoom=1.15
  const hx = HIVE_PLAZA.hiveX;
  const hyBase = HIVE_PLAZA.hiveY + 56; // -120 so top sits around -296 (inside camera viewport)
  const cols = 5;
  const rows = 10;
  const cellX = 33;
  const cellY = 15.2;
  const hexR = 7.9;
  const panelW = cols * cellX + 34;
  const panelH = rows * cellY + 26;

  ctx.fillStyle = THEME.world.hiveShadow;
  ctx.beginPath();
  ctx.ellipse(hx, hyBase + 8, panelW * 0.54, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer plastic honey-amber frame (no dark stroke)
  ctx.fillStyle = THEME.world.hiveFrameOuter;
  ctx.beginPath();
  ctx.roundRect(hx - panelW * 0.5, hyBase - panelH, panelW, panelH, 14);
  ctx.fill();

  ctx.fillStyle = THEME.world.hiveFrameBevel;
  ctx.beginPath();
  ctx.roundRect(hx - panelW * 0.5 + 3, hyBase - panelH + 3, panelW - 6, panelH - 10, 12);
  ctx.fill();

  // Hive roof cap
  ctx.fillStyle = THEME.world.hiveRoof;
  ctx.beginPath();
  ctx.roundRect(hx - panelW * 0.5 - 8, hyBase - panelH - 8, panelW + 16, 15, 7);
  ctx.fill();

  // Warm honeycomb interior backplate
  ctx.fillStyle = THEME.world.hiveBackplate;
  ctx.beginPath();
  ctx.roundRect(hx - panelW * 0.5 + 9, hyBase - panelH + 11, panelW - 18, panelH - 18, 9);
  ctx.fill();

  const unlockedSlots = Math.max(5, Math.min(MAX_HIVE_SLOTS, save.hiveSlots));
  for (let idx = 0; idx < MAX_HIVE_SLOTS; idx++) {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = hx - (cols - 1) * (cellX * 0.5) + col * cellX;
    const cy = hyBase - 12 - row * cellY;
    const isUnlocked = idx < unlockedSlots;
    const owned = isUnlocked ? save.bees[idx] : undefined;
    const sp = owned ? BEE_SPECIES[owned.speciesId] : null;

    if (owned && owned.gifted) {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.34)';
      ctx.beginPath();
      ctx.arc(cx, cy, hexR + 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = sp
      ? sp.bodyColor
      : isUnlocked
        ? THEME.world.hiveEmptyCell
        : 'rgba(120, 53, 15, 0.55)';
    ctx.strokeStyle = owned?.gifted
      ? THEME.world.hiveGiftedBorder
      : sp
        ? THEME.world.hiveFilledBorder
        : isUnlocked
          ? THEME.world.hiveEmptyHighlight
          : 'rgba(202, 138, 4, 0.35)';
    ctx.lineWidth = owned?.gifted ? 2.1 : 1.3;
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
      // Mini bee color stripe accent + level number
      ctx.fillStyle = sp.color === 'white' ? THEME.characters.playerEye : '#FFFFFF';
      ctx.font = '900 8.5px "Rubik", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${owned.level}`, cx, cy + 0.5);

      if (owned.gifted) {
        ctx.fillStyle = THEME.world.hiveGiftedBorder;
        ctx.beginPath();
        ctx.arc(cx + hexR * 0.56, cy - hexR * 0.52, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (owned.mutation) {
        ctx.fillStyle = BEE_MUTATION_META[owned.mutation.kind].color;
        ctx.beginPath();
        ctx.arc(cx - hexR * 0.56, cy - hexR * 0.52, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      const bq = getEquippedBeequipForBee(save, owned.uid);
      if (bq) {
        const bqDef = BEEQUIP_BY_ID[bq.beequipId as BeequipId];
        if (bqDef) {
          ctx.fillStyle = bqDef.color;
          ctx.beginPath();
          ctx.arc(cx - hexR * 0.56, cy + hexR * 0.5, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (!isUnlocked) {
      ctx.fillStyle = 'rgba(255, 251, 235, 0.28)';
      ctx.beginPath();
      ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawNpcBears(
  ctx: CanvasRenderingContext2D,
  save: GameSaveState,
  nearBearId: BearId | null,
  elapsedSec: number,
) {
  ctx.save();
  for (const bear of BEARS) {
    const view = getBearQuestView(save, bear.id);
    const near = nearBearId === bear.id;
    const bob = Math.sin(elapsedSec * 2.4 + bear.x) * 2.2;

    ctx.save();
    ctx.translate(bear.x, bear.y);

    // Soft shadow + smooth plastic pedestal
    ctx.fillStyle = THEME.characters.shadow;
    ctx.beginPath();
    ctx.ellipse(0, 26, 36, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    if (near) {
      ctx.fillStyle = THEME.characters.bearPedestalNearGlow;
      ctx.beginPath();
      ctx.ellipse(0, 22, 39, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = near ? THEME.characters.bearPedestalNear : THEME.characters.bearPedestalIdle;
    ctx.beginPath();
    ctx.ellipse(0, 22, 34, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);

    // Unified blocky/plastic Bear silhouette (no dark outline)
    ctx.fillStyle = bear.furColor;
    ctx.beginPath();
    ctx.arc(-14, -34, 8, 0, Math.PI * 2);
    ctx.arc(14, -34, 8, 0, Math.PI * 2);
    ctx.fill();

    // Rounded plastic torso
    ctx.fillStyle = bear.furColor;
    ctx.beginPath();
    ctx.roundRect(-20, -18, 40, 42, 16);
    ctx.fill();

    // Belly
    ctx.fillStyle = bear.snoutColor;
    ctx.beginPath();
    ctx.ellipse(0, 5, 11.5, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = bear.furColor;
    ctx.beginPath();
    ctx.roundRect(-16.5, -36, 33, 30, 14);
    ctx.fill();

    // Snout
    ctx.fillStyle = bear.snoutColor;
    ctx.beginPath();
    ctx.ellipse(0, -14, 9, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (bear.id === 'panda_bear') {
      ctx.fillStyle = THEME.characters.bearPandaPatch;
      ctx.beginPath();
      ctx.ellipse(-6, -22, 4.8, 3.6, -0.2, 0, Math.PI * 2);
      ctx.ellipse(6, -22, 4.8, 3.6, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle =
      bear.id === 'panda_bear' ? THEME.characters.bearPandaEye : THEME.characters.playerEye;
    ctx.beginPath();
    ctx.arc(-6, -22, 2.2, 0, Math.PI * 2);
    ctx.arc(6, -22, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = THEME.characters.playerEye;
    ctx.beginPath();
    ctx.ellipse(0, -16, 3.4, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hat/Accessory band
    ctx.fillStyle = bear.accentColor;
    ctx.beginPath();
    ctx.roundRect(-13, -38, 26, 6.5, 3.2);
    ctx.fill();

    // Quest badge (! / ?)
    if (view.quest) {
      const badgeColor = view.isComplete
        ? THEME.characters.bearBadgeComplete
        : THEME.characters.bearBadgeActive;
      const badgeChar = view.isComplete ? '!' : '?';
      const qBob = Math.sin(elapsedSec * 5) * 3.5;

      ctx.fillStyle = THEME.characters.shadow;
      ctx.beginPath();
      ctx.arc(0, -54 + qBob, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = badgeColor;
      ctx.beginPath();
      ctx.arc(0, -56 + qBob, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.characters.bearBadgeText;
      ctx.font = '900 14px "Rubik", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeChar, 0, -55.5 + qBob);
    }

    ctx.font = '800 10.5px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = THEME.characters.bearNameStroke;
    ctx.lineWidth = 3.2;
    ctx.strokeText(bear.name, 0, 44);
    ctx.fillStyle = near ? THEME.characters.bearNameNear : THEME.characters.bearNameIdle;
    ctx.fillText(bear.name, 0, 44);

    ctx.restore();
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
      mob.x < viewMinX - 50 ||
      mob.x > viewMaxX + 50 ||
      mob.y < viewMinY - 50 ||
      mob.y > viewMaxY + 50
    ) {
      continue;
    }
    const def = MOBS[mob.kind];
    const bob = Math.sin(mob.bobPhase) * 2.2;

    ctx.save();
    ctx.translate(mob.x, mob.y);

    // Compact mob size hierarchy (smaller than hero)
    ctx.fillStyle = THEME.characters.shadow;
    ctx.beginPath();
    ctx.ellipse(0, 13, 15.5, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);
    const fillBody = mob.hitFlash > 0 ? THEME.characters.mobHitFlash : def.bodyColor;

    if (mob.kind === 'spider') {
      ctx.strokeStyle = fillBody;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (let leg = -1; leg <= 1; leg++) {
        ctx.beginPath();
        ctx.moveTo(-7, leg * 5);
        ctx.lineTo(-21, leg * 9 - 2);
        ctx.moveTo(7, leg * 5);
        ctx.lineTo(21, leg * 9 - 2);
        ctx.stroke();
      }
      ctx.fillStyle = fillBody;
      ctx.beginPath();
      ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = fillBody;
      ctx.beginPath();
      ctx.ellipse(0, 0, 15.5, 12.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath();
      ctx.ellipse(0, -4, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (mob.kind === 'ladybug') {
      ctx.fillStyle = THEME.characters.mobLadybugSpot;
      ctx.beginPath();
      ctx.arc(-5, -3, 2.5, 0, Math.PI * 2);
      ctx.arc(5, -3, 2.5, 0, Math.PI * 2);
      ctx.arc(0, 4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (mob.kind === 'rhino_beetle') {
      ctx.fillStyle = THEME.characters.mobRhinoHorn;
      ctx.beginPath();
      ctx.moveTo(-3, -10);
      ctx.lineTo(0, -21);
      ctx.lineTo(3, -10);
      ctx.closePath();
      ctx.fill();
    } else if (mob.kind === 'scorpion') {
      ctx.fillStyle = THEME.characters.mobScorpionStinger;
      ctx.beginPath();
      ctx.arc(0, -16, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (mob.kind === 'werewolf') {
      ctx.fillStyle = fillBody;
      ctx.beginPath();
      ctx.moveTo(-12, -8);
      ctx.lineTo(-15, -21);
      ctx.lineTo(-5, -12);
      ctx.moveTo(12, -8);
      ctx.lineTo(15, -21);
      ctx.lineTo(5, -12);
      ctx.fill();
    } else if (mob.kind === 'ant') {
      ctx.fillStyle = THEME.characters.mobAntMandible;
      ctx.beginPath();
      ctx.moveTo(-6, 9);
      ctx.lineTo(-10, 17);
      ctx.lineTo(-2, 11);
      ctx.moveTo(6, 9);
      ctx.lineTo(10, 17);
      ctx.lineTo(2, 11);
      ctx.fill();
      ctx.fillStyle = fillBody;
      ctx.beginPath();
      ctx.arc(0, -12, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (mob.kind === 'cave_monster') {
      ctx.fillStyle = THEME.characters.mobCaveCrystal;
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(-6, -21);
      ctx.lineTo(-1, -10);
      ctx.moveTo(2, -10);
      ctx.lineTo(7, -22);
      ctx.lineTo(11, -8);
      ctx.fill();
    } else if (mob.kind === 'mini_crab') {
      ctx.fillStyle = THEME.characters.mobCrabClaw;
      ctx.beginPath();
      ctx.arc(-18, -3, 5.5, 0, Math.PI * 2);
      ctx.arc(18, -3, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle =
      mob.kind === 'spider' || mob.kind === 'werewolf' || mob.kind === 'cave_monster'
        ? THEME.characters.mobEyeDark
        : THEME.characters.mobEyeLight;
    ctx.beginPath();
    ctx.arc(-5, -3, 2.2, 0, Math.PI * 2);
    ctx.arc(5, -3, 2.2, 0, Math.PI * 2);
    ctx.fill();

    if (mob.hp < mob.maxHp) {
      const bw = 36;
      const pct = Math.max(0, mob.hp / mob.maxHp);
      ctx.fillStyle = THEME.characters.mobHpBg;
      ctx.beginPath();
      ctx.roundRect(-bw * 0.5, -26, bw, 6, 3);
      ctx.fill();
      ctx.fillStyle = THEME.characters.mobHpFill;
      ctx.beginPath();
      ctx.roundRect(-bw * 0.5, -26, bw * pct, 6, 3);
      ctx.fill();
    }

    ctx.restore();
  }
  ctx.restore();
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
      boss.x < viewMinX - 100 ||
      boss.x > viewMaxX + 100 ||
      boss.y < viewMinY - 100 ||
      boss.y > viewMaxY + 100
    ) {
      continue;
    }
    const def = BOSS_BY_ID[boss.kind];
    const bob = Math.sin(boss.bobPhase) * 3.5;

    ctx.save();
    ctx.translate(boss.x, boss.y);

    // Imposing Boss lair ring (+ Phase 2 crimson outer ring)
    ctx.fillStyle = THEME.characters.bossLairBg;
    ctx.strokeStyle = boss.phase === 2 ? THEME.characters.bossPhase2Ring : def.accentColor;
    ctx.lineWidth = boss.phase === 2 ? 4 : 3;
    ctx.beginPath();
    ctx.ellipse(0, 34, 52, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (boss.kind === 'tunnel_bear') {
      ctx.fillStyle = THEME.characters.tunnelArch;
      ctx.beginPath();
      ctx.arc(0, -10, 58, Math.PI, 0);
      ctx.lineTo(58, 30);
      ctx.lineTo(-58, 30);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = THEME.characters.tunnelArchInner;
      ctx.beginPath();
      ctx.arc(0, -8, 48, Math.PI, 0);
      ctx.lineTo(48, 30);
      ctx.lineTo(-48, 30);
      ctx.closePath();
      ctx.fill();
    }

    ctx.translate(0, bob);
    const bodyFill = boss.hitFlash > 0 ? THEME.characters.bossHitFlash : def.bodyColor;

    if (boss.kind === 'king_beetle') {
      ctx.fillStyle = THEME.characters.kingBeetleGold;
      ctx.beginPath();
      ctx.moveTo(-14, -22);
      ctx.lineTo(-22, -46);
      ctx.lineTo(-6, -28);
      ctx.moveTo(14, -22);
      ctx.lineTo(22, -46);
      ctx.lineTo(6, -28);
      ctx.fill();

      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.ellipse(0, 0, 35, 31, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.beginPath();
      ctx.ellipse(-6, -10, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = THEME.characters.kingBeetleStripe;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(0, 28);
      ctx.stroke();

      ctx.fillStyle = THEME.characters.kingBeetleGold;
      ctx.beginPath();
      ctx.moveTo(-13, -27);
      ctx.lineTo(-15, -42);
      ctx.lineTo(-4, -32);
      ctx.lineTo(0, -45);
      ctx.lineTo(4, -32);
      ctx.lineTo(15, -42);
      ctx.lineTo(13, -27);
      ctx.closePath();
      ctx.fill();
    } else if (boss.kind === 'stump_snail') {
      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.roundRect(-36, 4, 72, 22, 11);
      ctx.fill();

      ctx.fillStyle = THEME.characters.snailShell;
      ctx.beginPath();
      ctx.arc(-4, -10, 29, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = THEME.characters.snailShellSpiral;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-4, -10, 17, 0.2, Math.PI * 1.75);
      ctx.stroke();

      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.roundRect(14, -16, 18, 22, 8);
      ctx.fill();

      ctx.fillStyle = THEME.characters.playerEye;
      ctx.beginPath();
      ctx.arc(21, -22, 3.2, 0, Math.PI * 2);
      ctx.arc(29, -22, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (boss.kind === 'commando_chick' || boss.kind === 'mondo_chick') {
      const sz = boss.kind === 'mondo_chick' ? 1.24 : 0.94;
      ctx.save();
      ctx.scale(sz, sz);

      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.ellipse(0, 4, 28, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, -20, 21, 0, Math.PI * 2);
      ctx.fill();

      if (boss.kind === 'commando_chick') {
        ctx.fillStyle = THEME.characters.chickHelmet;
        ctx.beginPath();
        ctx.arc(0, -23, 21, Math.PI, 0);
        ctx.fill();
      } else {
        ctx.fillStyle = THEME.characters.mondoCrown;
        ctx.beginPath();
        ctx.moveTo(-12, -37);
        ctx.lineTo(-14, -50);
        ctx.lineTo(-4, -41);
        ctx.lineTo(0, -52);
        ctx.lineTo(4, -41);
        ctx.lineTo(14, -50);
        ctx.lineTo(12, -37);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = THEME.characters.chickBeak;
      ctx.beginPath();
      ctx.moveTo(-6, -16);
      ctx.lineTo(6, -16);
      ctx.lineTo(0, -8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = THEME.characters.playerEye;
      ctx.beginPath();
      ctx.arc(-8, -22, 2.8, 0, Math.PI * 2);
      ctx.arc(8, -22, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    } else if (boss.kind === 'coconut_crab') {
      // Big claws
      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.arc(-38, -4, 14, 0, Math.PI * 2);
      ctx.arc(38, -4, 14, 0, Math.PI * 2);
      ctx.fill();

      // Coconut shell dome
      ctx.fillStyle = THEME.characters.coconutShell;
      ctx.beginPath();
      ctx.ellipse(0, -4, 34, 28, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.characters.coconutMeat;
      ctx.beginPath();
      ctx.ellipse(0, 6, 23, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.characters.mobEyeDark;
      ctx.beginPath();
      ctx.arc(-10, -4, 3.6, 0, Math.PI * 2);
      ctx.arc(10, -4, 3.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (boss.kind === 'vicious_bee' || boss.kind === 'windy_bee') {
      const isWindy = boss.kind === 'windy_bee';
      // Wings
      ctx.fillStyle = isWindy ? THEME.characters.windySwirl : 'rgba(244, 63, 94, 0.42)';
      ctx.beginPath();
      ctx.ellipse(-12, -24, 18, 10, -0.35, 0, Math.PI * 2);
      ctx.ellipse(12, -24, 18, 10, 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Bee boss body
      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.roundRect(-28, -18, 56, 36, 15);
      ctx.fill();

      ctx.fillStyle = def.accentColor;
      ctx.fillRect(-16, -16, 8, 32);
      ctx.fillRect(0, -16, 8, 32);

      if (!isWindy) {
        ctx.fillStyle = THEME.characters.viciousSpike;
        ctx.beginPath();
        ctx.moveTo(-28, -4);
        ctx.lineTo(-42, 0);
        ctx.lineTo(-28, 4);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = isWindy ? THEME.characters.windySwirl : THEME.characters.mobEyeDark;
      ctx.beginPath();
      ctx.arc(14, -5, 3.5, 0, Math.PI * 2);
      ctx.arc(21, -5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.arc(-22, -40, 11, 0, Math.PI * 2);
      ctx.arc(22, -40, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.roundRect(-31, -24, 62, 58, 24);
      ctx.fill();

      ctx.beginPath();
      ctx.roundRect(-24, -44, 48, 42, 19);
      ctx.fill();

      ctx.fillStyle = THEME.characters.tunnelBearSnout;
      ctx.beginPath();
      ctx.ellipse(0, -16, 12, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = THEME.characters.tunnelBearEyes;
      ctx.beginPath();
      ctx.arc(-8.5, -27, 3.5, 0, Math.PI * 2);
      ctx.arc(8.5, -27, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = '900 11.5px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = THEME.characters.bearNameStroke;
    ctx.lineWidth = 3.4;
    const label = `${def.name} (Ур. ${boss.level}${boss.phase === 2 ? ' · Ф2' : ''})`;
    ctx.strokeText(label, 0, -58);
    ctx.fillStyle = boss.phase === 2 ? '#FCA5A5' : def.accentColor;
    ctx.fillText(label, 0, -58);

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
      mob.x < viewMinX - 60 ||
      mob.x > viewMaxX + 60 ||
      mob.y < viewMinY - 60 ||
      mob.y > viewMaxY + 60
    ) {
      continue;
    }
    const def = ROBO_MOBS[mob.kind];
    const isMega = mob.kind === 'mega_mechsquito';
    const isGear = mob.kind === 'cogmower' || mob.kind === 'golden_cogmower';
    const bob = isGear ? Math.sin(mob.bobPhase) * 1.4 : Math.sin(mob.bobPhase * 1.3) * 4.2;

    ctx.save();
    ctx.translate(mob.x, mob.y);

    // Subtle cyan arena shadow ring
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 14, isMega ? 21 : 16, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);
    const bodyFill = mob.hitFlash > 0 ? THEME.characters.mobHitFlash : def.bodyColor;

    if (isGear) {
      // Rotating cog teeth ring
      ctx.save();
      ctx.rotate(elapsedSec * (mob.kind === 'golden_cogmower' ? 3.4 : 2.3));
      ctx.fillStyle = def.accentColor;
      for (let t = 0; t < 8; t++) {
        ctx.save();
        ctx.rotate((t / 8) * Math.PI * 2);
        ctx.beginPath();
        ctx.roundRect(-3.2, -19, 6.4, 6, 1.5);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Chassis disc
      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
      ctx.fill();

      // Glowing core lens
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const scale = isMega ? 1.28 : 1.0;
      ctx.save();
      ctx.scale(scale, scale);

      // Hovering holographic rotor wings
      const wingFlap = Math.sin(elapsedSec * 28 + mob.id) * 2.5;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-11, -10 + wingFlap * 0.35, 9, 4.2, -0.35, 0, Math.PI * 2);
      ctx.ellipse(11, -10 + wingFlap * 0.35, 9, 4.2, 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Sleek drone body
      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.roundRect(-14, -10, 28, 20, 8);
      ctx.fill();

      // Neon visor bar
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.roundRect(-9, -4, 18, 5.5, 2.5);
      ctx.fill();

      // Stinger needle
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.moveTo(-3, 10);
      ctx.lineTo(3, 10);
      ctx.lineTo(0, 17);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    // HP bar
    const bw = isMega ? 44 : 36;
    const pct = Math.max(0, Math.min(1, mob.hp / mob.maxHp));
    ctx.fillStyle = THEME.characters.mobHpBg;
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5, isMega ? -29 : -25, bw, 5.5, 2.7);
    ctx.fill();
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5, isMega ? -29 : -25, bw * pct, 5.5, 2.7);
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
      mob.x < viewMinX - 60 ||
      mob.x > viewMaxX + 60 ||
      mob.y < viewMinY - 60 ||
      mob.y > viewMaxY + 60
    ) {
      continue;
    }
    const def = ANT_MOB_BY_KIND[mob.kind];
    const isGiant = mob.kind === 'giant_ant';
    const isFlying = mob.kind === 'flying_ant';
    const scale = isGiant ? 1.38 : mob.kind === 'army_ant' ? 1.12 : 0.96;
    const bob = isFlying ? Math.sin(mob.bobPhase * 1.4) * 5 : Math.sin(mob.bobPhase) * 1.8;

    ctx.save();
    ctx.translate(mob.x, mob.y);

    ctx.fillStyle = THEME.characters.shadow;
    ctx.beginPath();
    ctx.ellipse(0, 14 * scale, 16 * scale, 6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, bob);
    ctx.scale(scale, scale);

    const fill = mob.hitFlash > 0 ? THEME.characters.mobHitFlash : def.bodyColor;
    const accent = mob.hitFlash > 0 ? THEME.characters.mobHitFlash : def.accentColor;

    // 6 scuttling ant legs
    const legSwing = Math.sin(elapsedSec * 16 + mob.id) * 3;
    ctx.strokeStyle = fill;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (let l = -1; l <= 1; l++) {
      ctx.beginPath();
      ctx.moveTo(-5, l * 4);
      ctx.lineTo(-14, l * 6 + legSwing * (l === 0 ? -1 : 1));
      ctx.moveTo(5, l * 4);
      ctx.lineTo(14, l * 6 - legSwing * (l === 0 ? -1 : 1));
      ctx.stroke();
    }

    if (isFlying) {
      const wingTilt = Math.sin(elapsedSec * 28 + mob.id) * 0.2;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.beginPath();
      ctx.ellipse(-10, -4, 9, 4, -0.4 + wingTilt, 0, Math.PI * 2);
      ctx.ellipse(10, -4, 9, 4, 0.4 - wingTilt, 0, Math.PI * 2);
      ctx.fill();
    }

    // Abdomen + thorax + head
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(0, 8, 8.5, 9.5, 0, 0, Math.PI * 2);
    ctx.ellipse(0, -1, 6, 6.5, 0, 0, Math.PI * 2);
    ctx.ellipse(0, -10, 7, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Accent abdomen stripe
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(-6, 5, 12, 4, 2);
    ctx.fill();

    // Mandibles
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-4, -15);
    ctx.lineTo(-8, -21);
    ctx.lineTo(-1, -17);
    ctx.moveTo(4, -15);
    ctx.lineTo(8, -21);
    ctx.lineTo(1, -17);
    ctx.fill();

    // Eyes
    ctx.fillStyle = THEME.effects.tokenBg;
    ctx.beginPath();
    ctx.arc(-2.6, -11, 1.8, 0, Math.PI * 2);
    ctx.arc(2.6, -11, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // HP bar
    const bw = isGiant ? 46 : 34;
    const pct = Math.max(0, Math.min(1, mob.hp / Math.max(1, mob.maxHp)));
    ctx.fillStyle = THEME.characters.mobHpBg;
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5, -28 * scale, bw, 5.5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.roundRect(-bw * 0.5, -28 * scale, bw * pct, 5.5, 2.5);
    ctx.fill();

    ctx.restore();
  }
  ctx.restore();
}


