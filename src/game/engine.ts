import {
  ANT_MOB_BY_KIND,
  BEE_SPECIES,
  BLENDER_RECIPE_BY_ID,
  BLENDER_STATION_POS,
  BOSS_BY_ID,
  BUFF_META,
  FIELD_BY_ID,
  FIELD_NECTAR_MAP,
  FIELDS,
  HASTE_BEE_BONUS_PER_STACK,
  HASTE_PLAYER_SPEED_PER_STACK,
  HASTE_PLAYER_SWING_PER_STACK,
  HIVE_PLAZA,
  HOTBAR_ASSIGNABLE_ITEMS,
  MAX_BEE_LEVEL,
  MAX_HIVE_SLOTS,
  NECTAR_BY_ID,
  PLANTER_BY_ID,
  PLAYER_BASE_SPEED,
  PLAYER_CLICK_SPEED_MULT,
  POLLEN_COLOR_META,
  SPROUT_TIER_BY_ID,
  TOKEN_META,
  UNIFIED_ITEM_DEFS,
  WIND_SHRINE_POS,
  WORLD_HALF_SIZE,
} from './catalog';
import {
  addColoredPollenBatch,
  addDirectHoney,
  addSticker,
  advanceBlenderQueue,
  advancePlanters,
  applyBuffStack,
  boostPlantersOnField,
  canTeleportToField,
  computeToolSwingPower,
  consumeHotbarItem,
  convertPollenAmount,
  createInitialActiveBuffs,
  decayNectars,
  discoverField,
  feedBeeTreats,
  getActiveBuffStacks,
  getActiveFieldWindsList,
  getBackpack,
  getBackpackCapacity,
  getBlenderSpeedMultiplier,
  getBuffHudEntries,
  getColorPollenBuffMultiplier,
  getConversionMultiplier,
  getConvertRatePerSec,
  getCritStats,
  getCurrentField,
  getCurrentSprinkler,
  getCurrentTool,
  getFieldAt,
  getGatherCoefficient,
  getGumdropRainCooldownRemainingSec,
  getHiveSlotMap,
  getHoneystormCooldownRemainingSec,
  getHotbarSlots,
  getInstantConversionRatio,
  getItemCount,
  getMeteorShowerCooldownRemainingSec,
  getNectarHudEntries,
  getPlayerStatSummary,
  getPollenMultiplierBreakdown,
  getScheduledEventsStatus,
  getStickBugCooldownRemainingSec,
  getStickerStackBonuses,
  getTotalDefenseAndHpBonuses,
  getTotalSpeedBonus,
  getWindShrineCooldownRemainingSec,
  harvestPlanter,
  isBackpackFull,
  isBlenderReady,
  isFieldGateOpen,
  isPlanterReady,
  isPointInToolZone,
  isWindShrineUnlocked,
  pickFlowerPollenColor,
  plantPlanter,
  reclaimPlanter,
  rollStickerDrop,
  sampleFlowerSpecialType,
  useBoostItem,
} from './logic';
import { soundEngine } from './audio';
import { BeeSwarmController } from './engine/BeeSwarmController';
import type { EngineRuntimeContext, WorldCombatTarget } from './engine/EngineContext';
import { MobBossController } from './engine/MobBossController';
import { SprinklerController } from './engine/SprinklerController';
import { TokenController } from './engine/TokenController';
import { WorldEventController } from './engine/WorldEventController';
import {
  clearEntityInfoHotspots,
  drawAntChallengeMobs,
  drawBee,
  drawBosses,
  drawBssHive,
  drawMobs,
  drawPlayer,
  drawRoboMobs,
  getCharacterSpriteCacheStats,
  getEntityInfoHotspots,
  getHiveCellWorldPosition,
} from './render/characters';
import {
  drawAbilityToken,
  drawActiveSprout,
  drawBossTelegraphs,
  drawButterfliesAndParticles,
  drawElectricFlash,
  drawFieldStingers,
  drawFloatingTexts,
  drawGumdropRainDrops,
  drawHiveFlowOrbs,
  drawHiveReturnArrow,
  drawHoneystormSkyAndDrops,
  drawLightningArcs,
  drawMeteorShowerDrops,
  drawScreenHoneyOrbs,
  drawShockwaves,
  drawStickBugAndTotems,
  drawSwingArcs,
  drawToolZoneIndicator,
} from './render/effects';
import {
  buildFlowerSpriteCache,
  drawVisibleFlowersAndPlayer,
} from './render/flowers';
import { hash2D } from './random';
import type {
  BeeActor,
  Butterfly,
  FloatGroupKey,
  FloatingText,
  FlowerEntity,
  FlyingOrb,
  HiveFlowOrb,
  LightningArc,
  Particle,
  Shockwave,
  SwingArc,
  WorldChunk,
} from './render/types';
import {
  drawBlenderStation,
  drawFieldGatesSignsAndLandmarks,
  drawLockedFieldOverlays,
  drawPlanters,
  drawSprinklers,
  drawWindShrine,
  generateWorldChunkBgCanvas,
} from './render/world';
import {
  CHUNK_SIZE,
  FLOWERS_GRID,
  getResponsiveCameraZoom,
  HIVE_ZONE_RADIUS,
  THEME,
} from './theme';
import type {
  ActiveBuffs,
  BannerMessage,
  BlenderRecipeId,
  BossAmuletDropOffer,
  ConsumableItemId,
  EntityInfoInspect,
  FieldDef,
  FieldId,
  GamePhase,
  GameSaveState,
  HotbarAssignableId,
  HudSnapshot,
  ItemId,
  PlanterId,
  PollenByColor,
  RoboUpgradeId,
} from './types';

const PARTICLE_POOL_SIZE = 72;
const ORB_POOL_SIZE = 20;
const HIVE_FLOW_POOL_SIZE = 18;
const FLOAT_TEXT_POOL_SIZE = 18;
const SHOCKWAVE_POOL_SIZE = 10;
const LIGHTNING_POOL_SIZE = 8;
const SWING_ARC_POOL_SIZE = 4;

interface HarvestCooldownEntry {
  until: number;
}

export interface EngineCallbacks {
  getSaveState: () => GameSaveState;
  setSaveState: (updater: (prev: GameSaveState) => GameSaveState) => void;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onSelectHiveBee?: (beeUid: string) => void;
  onOpenWindShrine?: () => void;
  onOpenBlender?: () => void;
  onInspectEntity?: (info: EntityInfoInspect | null) => void;
  onBossAmuletDrop?: (offer: BossAmuletDropOffer) => void;
}

export class SwarmCanvasEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsedSec = 0;
  private phase: GamePhase = 'title';
  private renderedPausedFrame = false;

  private width = 1280;
  private height = 720;
  private userZoomScale = 1.0;
  private cameraZoom: number = THEME.camera.zoom;
  private selectedBeeUid: string | null = null;

  private playerX = 0;
  private playerY = HIVE_PLAZA.padY + 24;
  private cameraX = -640;
  private cameraY = -360;
  private targetWorldX = 0;
  private targetWorldY = HIVE_PLAZA.padY + 24;
  private pointerTargetActive = false;
  private playerFacing: 1 | -1 = 1;
  private lookAngle = Math.PI * 0.5;
  private lastMoveDirX = 0;
  private lastMoveDirY = 1;
  private isWalking = false;
  private walkSpeedRatio = 0;
  private runCycle = 0;
  private scaleX = 1;
  private scaleY = 1;
  private swingCooldown = 0;
  private swingAnimTimer = 0;
  private swingAnimDuration = 0.22;
  private swingCounter = 0;
  private backpackPulse = 0;
  private fullWarnCooldown = 0;
  private gateWarnCooldown = 0;
  private trauma = 0;
  private electricFlash = 0;
  private backpackPollenColors: PollenByColor = { white: 0, blue: 0, red: 0 };

  private keys = new Set<string>();

  private converting = false;
  private convertSoundTimer = 0;

  private nextEntityId = 1;
  private chunks = new Map<string, WorldChunk>();
  private visibleChunks: WorldChunk[] = [];
  private activeFlowers: FlowerEntity[] = [];
  private activeFlowerByKey = new Map<string, FlowerEntity>();
  private harvestedCooldowns = new Map<string, HarvestCooldownEntry>();
  private lastChunkRangeKey = '';
  private pruneCooldownAccum = 0;

  private readonly swarmCtrl = new BeeSwarmController();
  private readonly mobBossCtrl = new MobBossController();
  private readonly tokenCtrl = new TokenController();
  private readonly sprinklerCtrl = new SprinklerController();
  private readonly worldEventCtrl = new WorldEventController();
  private readonly runtimeCtx: EngineRuntimeContext;

  private butterflies: Butterfly[] = [];
  private nearWindShrine = false;
  private nearBlender = false;
  private playerAltitude = 0;

  private buffs: ActiveBuffs = createInitialActiveBuffs();

  private activeBanner: BannerMessage | null = null;
  private bannerTimer = 0;
  private bannerSeq = 1;
  private lastAnnouncedFieldId: FieldId | null = null;
  private fieldCheckAccum = 0;

  private flowerSprites: Map<string, HTMLCanvasElement>;
  private boostedFieldsCache = new Set<FieldId>();

  private particles: Particle[] = [];
  private particleCursor = 0;
  private orbs: FlyingOrb[] = [];
  private orbCursor = 0;
  private hiveFlowOrbs: HiveFlowOrb[] = [];
  private hiveFlowCursor = 0;
  private floatingTexts: FloatingText[] = [];
  private floatCursor = 0;
  private shockwaves: Shockwave[] = [];
  private shockCursor = 0;
  private lightningArcs: LightningArc[] = [];
  private lightningCursor = 0;
  private swingArcs: SwingArc[] = [];
  private swingArcCursor = 0;

  private hudSyncAccum = 0;
  private planterTickAccum = 0;
  private pendingPlanterBonusByField = new Map<FieldId, number>();
  private lastHudKey = '';
  private resizeObserver: ResizeObserver | null = null;
  private started = false;
  private readonly isDebugMode =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('debug') === '1';
  private debugFpsAccum = 0;
  private debugFrames = 0;
  private debugCpuAccum = 0;
  private debugFps = 60;
  private debugFrameMs = 0;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('2D context unavailable');
    }
    this.ctx = ctx;
    this.callbacks = callbacks;
    this.flowerSprites = buildFlowerSpriteCache();
    this.initPools();

    this.runtimeCtx = {
      getPhase: () => this.phase,
      getElapsedSec: () => this.elapsedSec,
      getPlayerPos: () => ({ x: this.playerX, y: this.playerY }),
      setPlayerPos: (x, y) => {
        this.playerX = x;
        this.playerY = y;
      },
      getLastMoveDir: () => ({ x: this.lastMoveDirX, y: this.lastMoveDirY }),
      isPlayerWalking: () => this.isWalking,
      getSaveState: () => this.callbacks.getSaveState(),
      setSaveState: (updater) => this.callbacks.setSaveState(updater),
      getBuffs: () => this.buffs,
      applyBuff: (id) => {
        this.buffs = applyBuffStack(this.buffs, id, this.elapsedSec);
      },
      getMaxPlayerHp: (s) => this.getMaxPlayerHp(s),
      forEachFlowerInBox: (minX, maxX, minY, maxY, cb) =>
        this.forEachFlowerInBox(minX, maxX, minY, maxY, cb),
      getActiveFlowerByKey: (key) => this.activeFlowerByKey.get(key),
      isFlowerAccessible: (f, s) => this.isFlowerAccessible(f, s),
      harvestFlower: (f, rawWantedPollen, layerBreak = 1) =>
        this.harvestFlower(f, rawWantedPollen, layerBreak),
      markFlowerHarvested: (f, dur) => this.markFlowerHarvested(f, dur),
      addBackpackColors: (added) => this.addBackpackColors(added),
      pulseBackpack: (amount) => {
        this.backpackPulse = amount;
      },
      notifyBackpackFull: () => this.notifyBackpackFull(),
      emitColoredPollenNumbers: (added, x, y) => this.emitColoredPollenNumbers(added, x, y),
      spawnParticles: (x, y, color, count, speed) =>
        this.spawnParticles(x, y, color, count, speed),
      spawnShockwave: (x, y, maxR, color) => this.spawnShockwave(x, y, maxR, color),
      spawnLightning: (pts, color) => this.spawnLightning(pts, color),
      spawnHoneyOrbToCounter: (wx, wy) => this.spawnHoneyOrbToCounter(wx, wy),
      spawnCritText: (x, y, text, color) => this.spawnCritText(x, y, text, color),
      spawnRoutineGroupedText: (x, y, amount, key, color) =>
        this.spawnRoutineGroupedText(x, y, amount, key, color),
      showBanner: (text, sub, color, dur) => this.showBanner(text, sub, color, dur),
      addTrauma: (amount) => {
        this.trauma = Math.min(1, this.trauma + amount);
      },
      triggerElectricFlash: (alpha) => {
        this.electricFlash = alpha;
      },
      nextId: () => this.nextEntityId++,
      emitHudSnapshot: () => this.emitHudSnapshot(),
      onPlayerDefeated: () => {
        this.playerX = 0;
        this.playerY = HIVE_PLAZA.padY + 24;
        this.pointerTargetActive = false;
        this.converting = false;
        this.backpackPollenColors = { white: 0, blue: 0, red: 0 };
        this.callbacks.setSaveState((prev) => ({ ...prev, pollen: 0 }));
      },
      handlePlayerDefeatedInChallenge: () =>
        this.worldEventCtrl.handlePlayerDefeatInChallenge(this.runtimeCtx),
      onBossAmuletDrop: (offer) => this.callbacks.onBossAmuletDrop?.(offer),
      getMobs: () => this.mobBossCtrl.mobs,
      getBosses: () => this.mobBossCtrl.bosses,
      getRoboMobs: () => this.worldEventCtrl.roboMobs,
      damageMob: (mob, dmg) => this.mobBossCtrl.damageMob(mob, dmg, this.runtimeCtx),
      damageBoss: (boss, dmg) => this.mobBossCtrl.damageBoss(boss, dmg, this.runtimeCtx),
      damageRoboMob: (mob, dmg) => this.worldEventCtrl.damageRoboMob(mob, dmg, this.runtimeCtx),
      damagePlayer: (dmg, attackerName) =>
        this.mobBossCtrl.damagePlayer(dmg, attackerName, this.runtimeCtx),
      spawnAbilityTokenNearPlayer: (bee) =>
        this.tokenCtrl.spawnNearPlayer(bee, this.runtimeCtx),
      getTokens: () => this.tokenCtrl.tokens,
      activateToken: (token) => this.tokenCtrl.activateToken(token, this.runtimeCtx),
      getActiveField: (s) => getFieldAt(this.playerX, this.playerY) ?? getCurrentField(s),
      isPlayerOnField: () => getFieldAt(this.playerX, this.playerY) !== null,
      isConverting: () => this.converting,
      onBeeConvertedAtHive: (bee, pollenAmount, cellPos) =>
        this.handleBeeConvertedAtHive(bee, pollenAmount, cellPos),
      tryAwakenStingerNear: (x, y, range) =>
        this.mobBossCtrl.checkStingerInteract(
          x,
          y,
          range,
          this.callbacks.getSaveState(),
          this.runtimeCtx,
        ),
      onFieldPollenGathered: (fieldId, amount) => {
        this.worldEventCtrl.onFieldPollenGathered(fieldId, amount, this.runtimeCtx);
        const s = this.callbacks.getSaveState();
        if ((s.planters ?? []).some((p) => p.fieldId === fieldId && !isPlanterReady(p))) {
          const curBonus = this.pendingPlanterBonusByField.get(fieldId) ?? 0;
          this.pendingPlanterBonusByField.set(
            fieldId,
            curBonus + Math.min(0.45, Math.max(0.15, amount * 0.002)),
          );
        }
      },
      getWorldCombatTargets: (): WorldCombatTarget[] => {
        const list: WorldCombatTarget[] = [];
        if (this.worldEventCtrl.antChallenge?.active) {
          for (const mob of this.worldEventCtrl.antMobs) {
            if (mob.hp <= 0) continue;
            list.push({
              key: `ant:${mob.id}`,
              x: mob.x,
              y: mob.y,
              speed: ANT_MOB_BY_KIND[mob.kind].speed,
              hitRadius: 30,
              applyDamage: (dmg) =>
                this.worldEventCtrl.damageAntMobDirect(mob, dmg, this.runtimeCtx),
            });
          }
        }
        const bug = this.worldEventCtrl.stickBug;
        if (bug && bug.active) {
          for (const totem of this.worldEventCtrl.stickTotems) {
            if (totem.hp <= 0) continue;
            list.push({
              key: `totem:${totem.id}`,
              x: totem.x,
              y: totem.y,
              speed: 0,
              hitRadius: 34,
              applyDamage: (dmg) =>
                this.worldEventCtrl.damageStickTotemDirect(totem, dmg, this.runtimeCtx),
            });
          }
          list.push({
            key: 'stick_bug',
            x: bug.x,
            y: bug.y,
            speed: 125,
            hitRadius: 38,
            isBoss: true,
            applyDamage: (dmg) =>
              this.worldEventCtrl.damageStickBugDirect(bug, dmg, this.runtimeCtx),
          });
        }
        for (const st of this.mobBossCtrl.stingers) {
          list.push({
            key: `stinger:${st.id}`,
            x: st.x,
            y: st.y,
            speed: 0,
            hitRadius: 34,
            applyDamage: () =>
              this.mobBossCtrl.checkStingerInteract(
                st.x,
                st.y,
                44,
                this.callbacks.getSaveState(),
                this.runtimeCtx,
              ),
          });
        }
        return list;
      },
      tryAttackWorldEventTarget: (px, py, bx, by, dmg) => {
        if (this.worldEventCtrl.antChallenge?.active) {
          const hitAnt = this.worldEventCtrl.damageAntTarget(
            bx,
            by,
            260,
            dmg,
            this.runtimeCtx,
          );
          if (hitAnt) return true;
        }
        const bug = this.worldEventCtrl.stickBug;
        if (!bug || !bug.active) return false;
        const nearTotem = this.worldEventCtrl.stickTotems.some(
          (t) =>
            t.hp > 0 &&
            Math.hypot(t.x - px, t.y - py) <= 280 &&
            Math.hypot(t.x - bx, t.y - by) <= 260,
        );
        const nearBug =
          Math.hypot(bug.x - px, bug.y - py) <= 300 &&
          Math.hypot(bug.x - bx, bug.y - by) <= 280;
        if (!nearTotem && !nearBug) return false;
        return this.worldEventCtrl.damageStickTarget(bx, by, 260, dmg, this.runtimeCtx);
      },
    };

    const save = this.callbacks.getSaveState();
    this.swarmCtrl.initFromSave(save);
    if (save.pollen > 0) {
      this.backpackPollenColors = { white: save.pollen, blue: 0, red: 0 };
    }
    this.playerX = 0;
    this.playerY = HIVE_PLAZA.padY + 24;
    this.lastAnnouncedFieldId = save.fieldId;

    this.resize();
    this.cameraX = this.playerX - (this.width / this.cameraZoom) * 0.5;
    this.cameraY = this.playerY - (this.height / this.cameraZoom) * 0.5;

    this.syncBees(save);
    this.syncVisibleChunks(true);
    this.seedViewportAmbient();
    this.mobBossCtrl.init(save);
    this.mobBossCtrl.resetPlayerHp(this.getMaxPlayerHp(save));

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
  }

  private getMaxPlayerHp(save: GameSaveState): number {
    return 100 + getTotalDefenseAndHpBonuses(save).maxHpBonus;
  }

  private addBackpackColors(addedByColor: PollenByColor) {
    this.backpackPollenColors.white += addedByColor.white;
    this.backpackPollenColors.blue += addedByColor.blue;
    this.backpackPollenColors.red += addedByColor.red;
  }

  private drainBackpackColors(prevPollen: number, nextPollen: number) {
    if (nextPollen <= 0.01) {
      this.backpackPollenColors = { white: 0, blue: 0, red: 0 };
      return;
    }
    if (prevPollen > 0) {
      const ratio = Math.max(0, Math.min(1, nextPollen / prevPollen));
      this.backpackPollenColors.white *= ratio;
      this.backpackPollenColors.blue *= ratio;
      this.backpackPollenColors.red *= ratio;
    }
  }

  private initPools() {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        color: '#FACC15',
        life: 0,
        maxLife: 0.4,
        gravity: 150,
      });
    }
    for (let i = 0; i < ORB_POOL_SIZE; i++) {
      this.orbs.push({
        active: false,
        startX: 0,
        startY: 0,
        ctrlX: 0,
        ctrlY: 0,
        targetX: 76,
        targetY: 38,
        progress: 0,
        duration: 0.5,
        color: '#FBBF24',
        radius: 5,
      });
    }
    for (let i = 0; i < FLOAT_TEXT_POOL_SIZE; i++) {
      this.floatingTexts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -34,
        text: '',
        color: '#FFFFFF',
        life: 0,
        maxLife: 0.78,
        scale: 1,
        priority: 'routine',
        groupKey: 'none',
        numericValue: 0,
      });
    }
    for (let i = 0; i < SHOCKWAVE_POOL_SIZE; i++) {
      this.shockwaves.push({
        active: false,
        x: 0,
        y: 0,
        radius: 10,
        maxRadius: 180,
        color: '#FBBF24',
        life: 0,
        maxLife: 0.35,
      });
    }
    for (let i = 0; i < LIGHTNING_POOL_SIZE; i++) {
      this.lightningArcs.push({
        active: false,
        points: [],
        color: '#38BDF8',
        life: 0,
        maxLife: 0.28,
      });
    }
    for (let i = 0; i < HIVE_FLOW_POOL_SIZE; i++) {
      this.hiveFlowOrbs.push({
        active: false,
        startX: 0,
        startY: 0,
        ctrlX: 0,
        ctrlY: 0,
        targetX: 0,
        targetY: 0,
        progress: 0,
        duration: 0.45,
        color: '#FDE047',
        radius: 4.5,
      });
    }
    for (let i = 0; i < SWING_ARC_POOL_SIZE; i++) {
      this.swingArcs.push({
        active: false,
        x: 0,
        y: 0,
        lookAngle: 0,
        arcDeg: 96,
        shape: 'small_sector',
        radius: 90,
        color: '#FDE047',
        life: 0,
        maxLife: 0.22,
      });
    }
  }

  private syncVisibleChunks(forceRebuild = false) {
    const margin = 160;
    const viewW = this.width / this.cameraZoom;
    const viewH = this.height / this.cameraZoom;
    const minWorldCx = Math.floor(-WORLD_HALF_SIZE / CHUNK_SIZE);
    const maxWorldCx = Math.ceil(WORLD_HALF_SIZE / CHUNK_SIZE) - 1;
    const minCx = Math.max(minWorldCx, Math.floor((this.cameraX - margin) / CHUNK_SIZE));
    const maxCx = Math.min(maxWorldCx, Math.floor((this.cameraX + viewW + margin) / CHUNK_SIZE));
    const minCy = Math.max(minWorldCx, Math.floor((this.cameraY - margin) / CHUNK_SIZE));
    const maxCy = Math.min(maxWorldCx, Math.floor((this.cameraY + viewH + margin) / CHUNK_SIZE));

    const rangeKey = `${minCx},${maxCx},${minCy},${maxCy}`;
    if (!forceRebuild && rangeKey === this.lastChunkRangeKey) {
      return;
    }
    this.lastChunkRangeKey = rangeKey;

    const keepMinCx = minCx - 1;
    const keepMaxCx = maxCx + 1;
    const keepMinCy = minCy - 1;
    const keepMaxCy = maxCy + 1;
    for (const [k, chunk] of this.chunks.entries()) {
      if (
        chunk.cx < keepMinCx ||
        chunk.cx > keepMaxCx ||
        chunk.cy < keepMinCy ||
        chunk.cy > keepMaxCy
      ) {
        this.chunks.delete(k);
      }
    }

    const save = this.callbacks.getSaveState();
    const coeff = getGatherCoefficient(save);

    const rebuiltChunks: WorldChunk[] = [];
    const rebuiltFlowers: FlowerEntity[] = [];
    this.activeFlowerByKey.clear();

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const key = `${cx},${cy}`;
        let chunk = this.chunks.get(key);
        if (!chunk) {
          chunk = this.generateChunk(cx, cy, key, coeff);
          this.chunks.set(key, chunk);
        } else {
          for (let i = 0; i < chunk.flowers.length; i++) {
            const f = chunk.flowers[i];
            const hc = this.harvestedCooldowns.get(f.key);
            if (hc) {
              if (this.elapsedSec >= hc.until) {
                this.harvestedCooldowns.delete(f.key);
                f.regrowTimer = 0;
                const field = FIELDS.find((fld) => fld.id === f.fieldId) ?? FIELDS[0];
                f.maxPollen = Math.max(
                  4,
                  Math.round(9 * coeff * field.pollenMult * f.pollenScale),
                );
                f.pollen = f.maxPollen;
                f.layers = f.maxLayers;
                f.bloomPop = 1.0;
              } else {
                f.pollen = 0;
                f.layers = 0;
                f.bloomPop = 0;
                f.regrowTimer = hc.until - this.elapsedSec;
              }
            }
          }
        }

        rebuiltChunks.push(chunk);
        for (let i = 0; i < chunk.flowers.length; i++) {
          const f = chunk.flowers[i];
          rebuiltFlowers.push(f);
          this.activeFlowerByKey.set(f.key, f);
        }
      }
    }

    rebuiltFlowers.sort((a, b) => a.y - b.y);
    this.visibleChunks = rebuiltChunks;
    this.activeFlowers = rebuiltFlowers;
  }

  private generateChunk(
    cx: number,
    cy: number,
    chunkKey: string,
    coeff: number,
  ): WorldChunk {
    const baseX = cx * CHUNK_SIZE;
    const baseY = cy * CHUNK_SIZE;
    const bgCanvas = generateWorldChunkBgCanvas(cx, cy);

    const flowers: FlowerEntity[] = [];
    const cell = CHUNK_SIZE / FLOWERS_GRID;
    let idx = 0;

    for (let gy = 0; gy < FLOWERS_GRID; gy++) {
      for (let gx = 0; gx < FLOWERS_GRID; gx++) {
        const seedX = cx * FLOWERS_GRID + gx;
        const seedY = cy * FLOWERS_GRID + gy;
        const jx = hash2D(seedX * 17 + 3, seedY * 31 - 9);
        const jy = hash2D(seedX * 41 - 5, seedY * 13 + 7);
        const rSpec = hash2D(seedX * 89 - 13, seedY * 97 + 23);
        const rCol = hash2D(seedX * 101 + 29, seedY * 107 - 31);
        const rKind = hash2D(seedX * 127 - 37, seedY * 131 + 41);

        const fx = baseX + (gx + 0.5) * cell + (jx - 0.5) * 0.8;
        const fy = baseY + (gy + 0.5) * cell + (jy - 0.5) * 0.8;

        const field = getFieldAt(fx, fy);
        if (!field) continue;

        const pollenColor = pickFlowerPollenColor(field, rCol);
        const specialType = sampleFlowerSpecialType(rSpec, field.goldenChanceMult);
        const kind =
          specialType !== 'normal'
            ? 2
            : rKind < 0.25
              ? 2
              : rKind < 0.65
                ? 1
                : 0;

        const tierMult = kind === 2 ? 2.15 : kind === 1 ? 1.5 : 1.0;
        const typeMult =
          specialType === 'golden'
            ? 7.2
            : specialType === 'rich'
              ? 2.7
              : specialType === 'buff'
                ? 1.9
                : 1.0;
        const pollenScale = tierMult * typeMult;
        const maxPollen = Math.max(
          4,
          Math.round(9 * coeff * field.pollenMult * pollenScale),
        );
        const style = field.flowerStyle;

        const spriteKey =
          specialType === 'golden'
            ? `golden_k${kind}`
            : specialType === 'rich'
              ? `rich_${style}_${pollenColor}_k${kind}`
              : specialType === 'buff'
                ? `buff_${style}_${pollenColor}_k${kind}`
                : `${style}_${pollenColor}_k${kind}`;
        const wiltedKey = `wilted_${specialType === 'golden' ? 'dandelion' : style}_k${kind}`;

        const fKey = `${chunkKey}:${idx}`;
        const hc = this.harvestedCooldowns.get(fKey);
        const baseLayers =
          field.requiredBees === 0 ? 2 : field.requiredBees <= 10 ? 3 : 4;
        const specialLayerBonus =
          specialType === 'golden'
            ? 2
            : specialType === 'rich' || specialType === 'buff'
              ? 1
              : 0;
        const maxLayers = Math.min(5, baseLayers + specialLayerBonus);
        let pollen = maxPollen;
        let layers = maxLayers;
        let regrowTimer = 0;
        const regrowDuration =
          specialType === 'golden' ? 6.8 : specialType === 'normal' ? 4.2 : 5.2;

        if (hc) {
          if (this.elapsedSec >= hc.until) {
            this.harvestedCooldowns.delete(fKey);
          } else {
            pollen = 0;
            layers = 0;
            regrowTimer = hc.until - this.elapsedSec;
          }
        }

        const baseDraw =
          specialType === 'golden'
            ? THEME.scales.flowerDrawGolden
            : specialType === 'rich' || specialType === 'buff'
              ? THEME.scales.flowerDrawSpecial
              : THEME.scales.flowerDrawNormal;

        flowers.push({
          key: fKey,
          id: this.nextEntityId++,
          fieldId: field.id,
          style: specialType === 'golden' ? 'dandelion' : style,
          tier: kind as 0 | 1 | 2,
          pollenColor,
          x: fx,
          y: fy,
          pollen,
          maxPollen,
          layers,
          maxLayers,
          pollenScale,
          specialType,
          regrowTimer,
          regrowDuration,
          spriteKey,
          wiltedKey,
          drawSize: baseDraw,
          bounce: 0,
          bloomPop: 0,
        });
        idx++;
      }
    }

    return {
      cx,
      cy,
      key: chunkKey,
      worldX: baseX,
      worldY: baseY,
      bgCanvas,
      flowers,
    };
  }

  private harvestFlower(
    f: FlowerEntity,
    rawWantedPollen: number,
    layerBreak = 1,
  ): number {
    if (f.pollen <= 0.5 || f.layers <= 0) return 0;
    const maxL = Math.max(1, f.maxLayers || 1);
    const curLayers = Math.max(1, f.layers || 1);
    const broken = Math.min(curLayers, Math.max(1, Math.round(layerBreak)));
    const layerCap = Math.max(1, (f.maxPollen / maxL) * broken);
    let take = Math.min(f.pollen, rawWantedPollen, layerCap);
    f.pollen -= take;

    const remainingLayersByPollen = Math.ceil((f.pollen / Math.max(1, f.maxPollen)) * maxL);
    const steppedDown = Math.max(0, curLayers - broken);
    f.layers =
      f.pollen <= 0.5
        ? 0
        : Math.max(1, Math.min(steppedDown, remainingLayersByPollen));
    if (steppedDown === 0 && f.pollen > 0.5 && f.pollen <= layerCap * 0.6) {
      take += f.pollen;
      f.pollen = 0;
      f.layers = 0;
    }

    f.bounce = 1.0;
    if (f.pollen <= 0.5 || f.layers <= 0) {
      f.pollen = 0;
      f.layers = 0;
      this.markFlowerHarvested(f, f.regrowDuration);
    }
    return take;
  }

  private markFlowerHarvested(f: FlowerEntity, regrowDur: number) {
    f.pollen = 0;
    f.layers = 0;
    f.regrowTimer = regrowDur;
    this.harvestedCooldowns.set(f.key, { until: this.elapsedSec + regrowDur });
  }

  private forEachFlowerInBox(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    cb: (f: FlowerEntity) => boolean | void,
  ) {
    const cMinX = Math.floor(minX / CHUNK_SIZE);
    const cMaxX = Math.floor(maxX / CHUNK_SIZE);
    const cMinY = Math.floor(minY / CHUNK_SIZE);
    const cMaxY = Math.floor(maxY / CHUNK_SIZE);
    for (let cy = cMinY; cy <= cMaxY; cy++) {
      for (let cx = cMinX; cx <= cMaxX; cx++) {
        const chunk = this.chunks.get(`${cx},${cy}`);
        if (!chunk) continue;
        const fl = chunk.flowers;
        for (let i = 0; i < fl.length; i++) {
          const f = fl[i];
          if (f.x < minX || f.x > maxX || f.y < minY || f.y > maxY) continue;
          if (cb(f) === false) return;
        }
      }
    }
  }

  private tick = (now: number) => {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    if (this.phase === 'paused') {
      if (!this.renderedPausedFrame) {
        this.render();
        this.renderedPausedFrame = true;
      }
      this.rafId = null;
      return;
    }

    this.renderedPausedFrame = false;
    if (this.isDebugMode) {
      const cpuStart = performance.now();
      this.update(dt);
      this.render();
      const cpuMs = performance.now() - cpuStart;
      this.debugFpsAccum += Math.max(0.001, rawDt);
      this.debugCpuAccum += cpuMs;
      this.debugFrames += 1;
      if (this.debugFpsAccum >= 0.4) {
        this.debugFps = Math.max(1, Math.round(this.debugFrames / this.debugFpsAccum));
        this.debugFrameMs = Math.round((this.debugCpuAccum / this.debugFrames) * 10) / 10;
        this.debugFpsAccum = 0;
        this.debugCpuAccum = 0;
        this.debugFrames = 0;
        this.emitHudSnapshot();
      }
    } else {
      this.update(dt);
      this.render();
    }
    this.rafId = requestAnimationFrame(this.tick);
  };

  public start() {
    this.started = true;
    this.lastTime = performance.now();
    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  public destroy() {
    this.started = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
  }

  public setPhase(phase: GamePhase) {
    this.phase = phase;
    if (phase !== 'playing') {
      this.keys.clear();
      this.pointerTargetActive = false;
      this.isWalking = false;
    }
    if (phase === 'paused') {
      this.renderedPausedFrame = false;
      this.emitHudSnapshot();
    } else if (this.started && this.rafId === null) {
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  public clearInputs() {
    this.keys.clear();
    this.pointerTargetActive = false;
  }

  public handleKeyDown(code: string) {
    this.keys.add(code);
  }

  public handleKeyUp(code: string) {
    this.keys.delete(code);
  }

  public handlePointerMove(clientX: number, clientY: number, isDown: boolean) {
    if (this.phase !== 'playing') return;
    if (isDown && Boolean(this.callbacks.getSaveState().clickToMove)) {
      this.steerTowardClientPoint(clientX, clientY);
    }
  }

  public handlePointerDown(clientX: number, clientY: number) {
    if (this.phase !== 'playing') return;
    const rect = this.canvas.getBoundingClientRect();
    const wx = (clientX - rect.left) / this.cameraZoom + this.cameraX;
    const wy = (clientY - rect.top) / this.cameraZoom + this.cameraY;

    const hotspots = getEntityInfoHotspots();
    for (let i = hotspots.length - 1; i >= 0; i--) {
      const hs = hotspots[i];
      if (Math.hypot(wx - hs.x, wy - hs.y) <= hs.r + 7) {
        this.pointerTargetActive = false;
        this.callbacks.onInspectEntity?.({
          kind: hs.kind,
          isBoss: hs.isBoss,
          level: hs.level,
          screenX: clientX,
          screenY: clientY,
        });
        return;
      }
    }
    this.callbacks.onInspectEntity?.(null);

    const saveNow = this.callbacks.getSaveState();
    const slotMap = getHiveSlotMap(saveNow.bees, MAX_HIVE_SLOTS);
    const unlocked = Math.min(MAX_HIVE_SLOTS, saveNow.hiveSlots);
    for (let idx = 0; idx < unlocked; idx++) {
      const beeInSlot = slotMap[idx];
      if (!beeInSlot) continue;
      const cellPos = getHiveCellWorldPosition(idx);
      if (Math.hypot(wx - cellPos.x, wy - cellPos.y) <= 34) {
        this.pointerTargetActive = false;
        this.selectedBeeUid = beeInSlot.uid;
        this.callbacks.onSelectHiveBee?.(beeInSlot.uid);
        this.emitHudSnapshot();
        return;
      }
    }

    if (
      Math.hypot(wx - WIND_SHRINE_POS.x, wy - WIND_SHRINE_POS.y) <= 78 &&
      Math.hypot(this.playerX - WIND_SHRINE_POS.x, this.playerY - WIND_SHRINE_POS.y) <=
        WIND_SHRINE_POS.interactRadius + 40
    ) {
      this.pointerTargetActive = false;
      this.callbacks.onOpenWindShrine?.();
      return;
    }

    if (
      Math.hypot(wx - BLENDER_STATION_POS.x, wy - BLENDER_STATION_POS.y) <= 64 &&
      Math.hypot(
        this.playerX - BLENDER_STATION_POS.x,
        this.playerY - BLENDER_STATION_POS.y,
      ) <=
        BLENDER_STATION_POS.interactRadius + 150
    ) {
      this.pointerTargetActive = false;
      this.callbacks.onOpenBlender?.();
      return;
    }

    const save = this.callbacks.getSaveState();
    for (const p of save.planters ?? []) {
      const f = FIELD_BY_ID[p.fieldId];
      if (!f) continue;
      const px = p.x ?? f.cx;
      const py = p.y ?? f.cy;
      if (
        Math.hypot(wx - px, wy - py) <= 36 &&
        Math.hypot(this.playerX - px, this.playerY - py) <= 140
      ) {
        if (isPlanterReady(p)) {
          this.pointerTargetActive = false;
          this.harvestPlanterAtSlot(p.slot);
          return;
        }
      }
    }

    if (saveNow.clickToMove) {
      this.targetWorldX = wx;
      this.targetWorldY = wy;
      this.pointerTargetActive = true;
    } else {
      this.pointerTargetActive = false;
      if (getFieldAt(this.playerX, this.playerY)) {
        this.triggerNetSwing();
      }
    }
  }

  public handlePointerUp() {}

  private steerTowardClientPoint(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    this.targetWorldX = (clientX - rect.left) / this.cameraZoom + this.cameraX;
    this.targetWorldY = (clientY - rect.top) / this.cameraZoom + this.cameraY;
    this.pointerTargetActive = true;
  }

  public announceBanner(text: string, color = '#FDE047', subtext?: string) {
    this.showBanner(text, subtext, color, 2.2);
  }

  private showBanner(
    text: string,
    subtext: string | undefined,
    color: string,
    duration = 2.2,
  ) {
    this.activeBanner = {
      id: this.bannerSeq++,
      text,
      subtext,
      color,
    };
    this.bannerTimer = duration;
    this.emitHudSnapshot();
  }

  public notifyLocationChanged() {
    const save = this.callbacks.getSaveState();
    this.playerX = 0;
    this.playerY = HIVE_PLAZA.padY + 24;
    this.targetWorldX = 0;
    this.targetWorldY = HIVE_PLAZA.padY + 24;
    this.pointerTargetActive = false;
    this.mobBossCtrl.resetPlayerHp(this.getMaxPlayerHp(save));
    this.backpackPollenColors =
      save.pollen > 0 ? { white: save.pollen, blue: 0, red: 0 } : { white: 0, blue: 0, red: 0 };
    this.sprinklerCtrl.clear();
    this.worldEventCtrl.clear();
    this.cameraX = this.playerX - (this.width / this.cameraZoom) * 0.5;
    this.cameraY = this.playerY - (this.height / this.cameraZoom) * 0.5;
    this.lastAnnouncedFieldId = save.fieldId;

    this.tokenCtrl.clear();
    this.chunks.clear();
    this.harvestedCooldowns.clear();
    this.syncVisibleChunks(true);
    this.seedViewportAmbient();
    this.mobBossCtrl.init(save);
    this.syncBees(save);
    this.swarmCtrl.resetPositionsNear(this.playerX, this.playerY);
    this.emitHudSnapshot();
  }

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, rect.width || window.innerWidth);
    this.height = Math.max(320, rect.height || window.innerHeight);
    this.canvas.width = Math.round(this.width);
    this.canvas.height = Math.round(this.height);
    this.cameraZoom = getResponsiveCameraZoom(this.width) * this.userZoomScale;

    this.cameraX = this.playerX - (this.width / this.cameraZoom) * 0.5;
    this.cameraY = this.playerY - (this.height / this.cameraZoom) * 0.5;
    this.syncVisibleChunks(true);

    if (this.phase === 'paused') {
      this.render();
    }
  }

  public setZoomScale(scale: number) {
    const clamped = Math.max(0.5, Math.min(2.0, Math.round(scale * 20) / 20));
    if (Math.abs(clamped - this.userZoomScale) < 0.001) return;
    this.userZoomScale = clamped;
    this.cameraZoom = getResponsiveCameraZoom(this.width) * this.userZoomScale;
    this.cameraX = this.playerX - (this.width / this.cameraZoom) * 0.5;
    this.cameraY = this.playerY - (this.height / this.cameraZoom) * 0.5;
    this.syncVisibleChunks(true);
    this.emitHudSnapshot();
  }

  public adjustZoom(delta: number) {
    this.setZoomScale(this.userZoomScale + delta);
  }

  public setSelectedBeeUid(uid: string | null) {
    this.selectedBeeUid = uid;
    this.emitHudSnapshot();
  }

  private seedViewportAmbient() {
    const camX = this.cameraX;
    const camY = this.cameraY;
    const w = this.width / this.cameraZoom;
    const h = this.height / this.cameraZoom;

    this.butterflies = [];
    const bColors = THEME.effects.butterflyColors;
    for (let i = 0; i < 6; i++) {
      this.butterflies.push({
        x: camX + Math.random() * w,
        y: camY + Math.random() * h,
        vx: (i % 2 === 0 ? 1 : -1) * (18 + (i % 3) * 5),
        vy: (Math.random() - 0.5) * 14,
        wingPhase: i * 1.4,
        color: bColors[i % bColors.length],
      });
    }
  }

  public isInHiveZone(): boolean {
    return (
      Math.hypot(this.playerX - HIVE_PLAZA.padX, this.playerY - HIVE_PLAZA.padY) <=
      HIVE_ZONE_RADIUS
    );
  }

  private notifyBackpackFull() {
    if (this.fullWarnCooldown > 0) return;
    this.fullWarnCooldown = 2.0;
    this.backpackPulse = 1;
  }

  private notifyLockedGate(field: FieldDef) {
    if (this.gateWarnCooldown > 0) return;
    this.gateWarnCooldown = 2.4;
    this.showBanner(
      `Нужно ${field.requiredBees} пчёл!`,
      `${field.name} откроется при расширении роя`,
      '#FBBF24',
      2.2,
    );
  }

  private resolveCollisions(save: GameSaveState) {
    const limit = WORLD_HALF_SIZE - 64;
    this.playerX = Math.max(-limit, Math.min(limit, this.playerX));
    this.playerY = Math.max(-limit, Math.min(limit, this.playerY));

    const pad = 26;
    for (const field of FIELDS) {
      if (isFieldGateOpen(save, field.requiredBees)) continue;
      const minX = field.cx - field.halfW - pad;
      const maxX = field.cx + field.halfW + pad;
      const minY = field.cy - field.halfH - pad;
      const maxY = field.cy + field.halfH + pad;
      if (
        this.playerX > minX &&
        this.playerX < maxX &&
        this.playerY > minY &&
        this.playerY < maxY
      ) {
        const dLeft = this.playerX - minX;
        const dRight = maxX - this.playerX;
        const dTop = this.playerY - minY;
        const dBot = maxY - this.playerY;
        const m = Math.min(dLeft, dRight, dTop, dBot);
        if (m === dLeft) this.playerX = minX;
        else if (m === dRight) this.playerX = maxX;
        else if (m === dTop) this.playerY = minY;
        else this.playerY = maxY;

        this.pointerTargetActive = false;
        this.notifyLockedGate(field);
      }
    }
  }

  private isFlowerAccessible(f: FlowerEntity, save: GameSaveState): boolean {
    const field = FIELDS.find((fld) => fld.id === f.fieldId);
    if (!field) return false;
    return isFieldGateOpen(save, field.requiredBees);
  }

  private update(dt: number) {
    if (this.phase === 'paused') return;

    this.elapsedSec += dt;
    this.fullWarnCooldown = Math.max(0, this.fullWarnCooldown - dt);
    this.gateWarnCooldown = Math.max(0, this.gateWarnCooldown - dt);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.activeBanner = null;
      }
    }

    const save = this.callbacks.getSaveState();
    const backpackFull = isBackpackFull(save, this.buffs, this.elapsedSec);
    const activeTool = getCurrentTool(save);

    if (
      this.swarmCtrl.beeActors.length !== save.bees.length ||
      this.swarmCtrl.beeActors.some((b, i) => b.uid !== save.bees[i]?.uid)
    ) {
      this.syncBees(save);
    }

    const hasteStacks = getActiveBuffStacks(this.buffs, 'haste', this.elapsedSec);
    const oilStacks = getActiveBuffStacks(this.buffs, 'oil_boost', this.elapsedSec);
    const smoothieStacks = getActiveBuffStacks(this.buffs, 'super_smoothie_boost', this.elapsedSec);
    const glitchedDriveStacks = getActiveBuffStacks(this.buffs, 'glitched_drive_boost', this.elapsedSec);
    const giftedHasty = save.bees.some((b) => b.gifted && b.speciesId === 'hasty');
    const gearSpeedMult = 1 + getTotalSpeedBonus(save);
    const speedFactor =
      (1 +
        hasteStacks * HASTE_PLAYER_SPEED_PER_STACK +
        (oilStacks > 0 ? 0.2 : 0) +
        (smoothieStacks > 0 ? 0.15 : 0) +
        (glitchedDriveStacks > 0 ? 0.2 : 0)) *
      (giftedHasty ? 1.15 : 1.0) *
      gearSpeedMult;
    let dxDir = 0;
    let dyDir = 0;

    if (this.phase === 'playing') {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dyDir -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dyDir += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dxDir -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dxDir += 1;

      if (dxDir !== 0 || dyDir !== 0) {
        this.pointerTargetActive = false;
        const len = Math.hypot(dxDir, dyDir) || 1;
        const nx = dxDir / len;
        const ny = dyDir / len;
        const speedPx = PLAYER_BASE_SPEED * speedFactor;
        this.playerX += nx * speedPx * dt;
        this.playerY += ny * speedPx * dt;
        this.lastMoveDirX = nx;
        this.lastMoveDirY = ny;
        this.lookAngle = Math.atan2(ny, nx);
        if (dxDir !== 0) this.playerFacing = dxDir > 0 ? 1 : -1;
        this.isWalking = true;
        this.walkSpeedRatio = 1;
      } else if (this.pointerTargetActive && save.clickToMove) {
        const diffX = this.targetWorldX - this.playerX;
        const diffY = this.targetWorldY - this.playerY;
        const distPx = Math.hypot(diffX, diffY);
        if (distPx <= 8) {
          this.pointerTargetActive = false;
          this.isWalking = false;
          this.walkSpeedRatio = 0;
        } else {
          const stepPx = Math.min(distPx, PLAYER_BASE_SPEED * PLAYER_CLICK_SPEED_MULT * speedFactor * dt);
          const nx = diffX / distPx;
          const ny = diffY / distPx;
          this.playerX += nx * stepPx;
          this.playerY += ny * stepPx;
          this.lastMoveDirX = nx;
          this.lastMoveDirY = ny;
          this.lookAngle = Math.atan2(ny, nx);
          if (Math.abs(nx) > 0.12) this.playerFacing = nx > 0 ? 1 : -1;
          this.isWalking = true;
          this.walkSpeedRatio = 1;
        }
      } else {
        this.isWalking = false;
        this.walkSpeedRatio = Math.max(0, this.walkSpeedRatio - dt * 8);
      }

      this.resolveCollisions(save);

      if (this.converting && !this.isInHiveZone()) {
        this.converting = false;
      }

      this.fieldCheckAccum += dt;
      if (this.fieldCheckAccum >= 0.2) {
        this.fieldCheckAccum = 0;
        const curField = getFieldAt(this.playerX, this.playerY);
        if (curField && curField.id !== this.lastAnnouncedFieldId) {
          this.lastAnnouncedFieldId = curField.id;
          let isFirst = false;
          this.callbacks.setSaveState((prev) => {
            const res = discoverField(prev, curField.id);
            isFirst = res.firstTime;
            return res.state;
          });
          if (isFirst) soundEngine.playSuccess();
        } else if (!curField) {
          this.lastAnnouncedFieldId = null;
        }
      }
    } else if (this.phase === 'title') {
      this.playerX = Math.sin(this.elapsedSec * 0.35) * 140;
      this.playerY = 640 + Math.cos(this.elapsedSec * 0.45) * 70;
      const vx = Math.cos(this.elapsedSec * 0.35);
      const vy = -Math.sin(this.elapsedSec * 0.45);
      this.playerFacing = vx >= 0 ? 1 : -1;
      this.lookAngle = Math.atan2(vy, vx);
      this.isWalking = true;
      this.walkSpeedRatio = 0.45;
    } else {
      this.isWalking = false;
      this.walkSpeedRatio = 0;
    }

    const desiredCamX = this.playerX - (this.width / this.cameraZoom) * 0.5;
    const desiredCamY = this.playerY - (this.height / this.cameraZoom) * 0.5;
    const camLerp = Math.min(1, dt * 10);
    this.cameraX += (desiredCamX - this.cameraX) * camLerp;
    this.cameraY += (desiredCamY - this.cameraY) * camLerp;

    this.syncVisibleChunks(false);

    if (this.isWalking) {
      this.runCycle += dt * (this.phase === 'title' ? 5 : 10.5 * speedFactor);
    }

    this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 14);
    this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 14);
    this.backpackPulse = Math.max(0, this.backpackPulse - dt * 3);
    this.trauma = Math.max(0, this.trauma - dt * 2.8);
    this.electricFlash = Math.max(0, this.electricFlash - dt * 3.8);
    this.swingCooldown = Math.max(0, this.swingCooldown - dt);
    this.swingAnimTimer = Math.max(0, this.swingAnimTimer - dt);

    const curCoeff = getGatherCoefficient(save);
    for (let i = 0; i < this.activeFlowers.length; i++) {
      const f = this.activeFlowers[i];
      if (f.bounce > 0) {
        f.bounce = Math.max(0, f.bounce - dt * 5.2);
      }
      if (f.bloomPop > 0) {
        f.bloomPop = Math.max(0, f.bloomPop - dt * 2.8);
      }
      if (f.pollen <= 0 && f.regrowTimer > 0) {
        const regrowBoost = this.sprinklerCtrl.getRegrowBoostAt(f.fieldId, f.x, f.y);
        const cloudBoost =
          getActiveBuffStacks(this.buffs, 'cloud_boost', this.elapsedSec) > 0 ? 1.2 : 1.0;
        f.regrowTimer -= dt * regrowBoost * cloudBoost;
        if (f.regrowTimer <= 0) {
          f.regrowTimer = 0;
          this.harvestedCooldowns.delete(f.key);
          const field = FIELDS.find((fld) => fld.id === f.fieldId) ?? FIELDS[0];
          f.maxPollen = Math.max(
            4,
            Math.round(9 * curCoeff * field.pollenMult * f.pollenScale),
          );
          f.pollen = f.maxPollen;
          f.layers = f.maxLayers;
          f.bloomPop = 1.0;
        }
      }
    }

    this.pruneCooldownAccum += dt;
    if (this.pruneCooldownAccum >= 4.0) {
      this.pruneCooldownAccum = 0;
      for (const [k, entry] of this.harvestedCooldowns.entries()) {
        if (this.elapsedSec >= entry.until) {
          this.harvestedCooldowns.delete(k);
        }
      }
    }

    if (this.phase === 'playing' && !this.converting && this.swingCooldown <= 0) {
      const gatherRange = activeTool.range;
      const originX = this.playerX;
      const originY = this.playerY;

      let hasFlowerTarget = false;
      this.forEachFlowerInBox(
        originX - gatherRange,
        originX + gatherRange,
        originY - gatherRange,
        originY + gatherRange,
        (f) => {
          if (f.pollen <= 0.5 || !this.isFlowerAccessible(f, save)) return true;
          if (isPointInToolZone(originX, originY, this.lookAngle, activeTool, f.x, f.y)) {
            hasFlowerTarget = true;
            return false;
          }
          return true;
        },
      );

      if (hasFlowerTarget && backpackFull) {
        this.notifyBackpackFull();
      } else if (hasFlowerTarget) {
        this.triggerNetSwing();
      }
    }

    if (this.phase === 'playing') {
      this.tokenCtrl.update(dt, this.runtimeCtx);

      this.nearWindShrine =
        Math.hypot(this.playerX - WIND_SHRINE_POS.x, this.playerY - WIND_SHRINE_POS.y) <=
        WIND_SHRINE_POS.interactRadius;
      this.nearBlender =
        Math.hypot(this.playerX - BLENDER_STATION_POS.x, this.playerY - BLENDER_STATION_POS.y) <=
        BLENDER_STATION_POS.interactRadius;

      this.mobBossCtrl.update(dt, save, this.runtimeCtx);
      this.sprinklerCtrl.update(dt, save, backpackFull, this.runtimeCtx);
      this.worldEventCtrl.update(dt, save, this.runtimeCtx);

      this.planterTickAccum += dt;
      if (this.planterTickAccum >= 1.0) {
        const tickSec = this.planterTickAccum;
        this.planterTickAccum = 0;
        const hasPlanters = (save.planters?.length ?? 0) > 0;
        const hasNectars = Object.keys(save.nectars ?? {}).length > 0;
        const hasActiveBlender = Boolean(save.blenderQueue && !isBlenderReady(save.blenderQueue));
        if (hasPlanters || hasNectars || hasActiveBlender) {
          let newlyReadyName: string | null = null;
          let newlyFinishedBlenderName: string | null = null;
          const bonusSnapshot = new Map(this.pendingPlanterBonusByField);
          this.pendingPlanterBonusByField.clear();
          this.callbacks.setSaveState((prev) => {
            const prevReadySlots = new Set(
              (prev.planters ?? []).filter((p) => isPlanterReady(p)).map((p) => p.slot),
            );
            const wasBlenderReady = prev.blenderQueue ? isBlenderReady(prev.blenderQueue) : false;
            let next = advancePlanters(prev, tickSec);
            for (const [fldId, bonus] of bonusSnapshot.entries()) {
              next = boostPlantersOnField(next, fldId, bonus);
            }
            next = decayNectars(next, tickSec);
            next = advanceBlenderQueue(next, tickSec);
            for (const p of next.planters ?? []) {
              if (!prevReadySlots.has(p.slot) && isPlanterReady(p)) {
                newlyReadyName =
                  PLANTER_BY_ID[p.planterId as PlanterId]?.name ?? 'Плантатор';
                break;
              }
            }
            if (!wasBlenderReady && next.blenderQueue && isBlenderReady(next.blenderQueue)) {
              const r = BLENDER_RECIPE_BY_ID[next.blenderQueue.recipeId as BlenderRecipeId];
              const outDef = r ? UNIFIED_ITEM_DEFS[r.outputItemId] : null;
              newlyFinishedBlenderName = outDef?.name ?? 'Блендер';
            }
            return next;
          });
          if (newlyReadyName) {
            soundEngine.playSuccess();
            this.showBanner(
              `${newlyReadyName} созрел!`,
              'Соберите урожай на поле или в Магазине',
              '#4ADE80',
              2.6,
            );
          } else if (newlyFinishedBlenderName) {
            soundEngine.playSuccess();
            this.showBanner(
              `Блендер готов: ${newlyFinishedBlenderName}!`,
              'Заберите предмет в Магазине → Блендер',
              '#67E8F9',
              2.6,
            );
          }
        } else {
          this.pendingPlanterBonusByField.clear();
        }
      }
    }

    const activeField = getFieldAt(this.playerX, this.playerY) ?? getCurrentField(save);
    this.swarmCtrl.update(
      dt,
      save,
      activeField,
      1 + hasteStacks * HASTE_BEE_BONUS_PER_STACK,
      backpackFull,
      this.runtimeCtx,
    );

    this.convertSoundTimer = Math.max(0, this.convertSoundTimer - dt);
    if (this.phase === 'playing' && this.converting) {
      if (!this.isInHiveZone() || save.pollen <= 0) {
        this.converting = false;
      }
    }

    this.updateAmbientLife(dt);
    this.updateEffects(dt);

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.08) {
      this.hudSyncAccum = 0;
      this.emitHudSnapshot();
    }
  }

  private emitColoredPollenNumbers(addedByColor: PollenByColor, x: number, y: number) {
    if (addedByColor.white >= 0.5) {
      this.spawnRoutineGroupedText(
        x - 16,
        y,
        addedByColor.white,
        'pollen_white',
        POLLEN_COLOR_META.white.hex,
      );
    }
    if (addedByColor.blue >= 0.5) {
      this.spawnRoutineGroupedText(
        x + 8,
        y - 12,
        addedByColor.blue,
        'pollen_blue',
        POLLEN_COLOR_META.blue.hex,
      );
    }
    if (addedByColor.red >= 0.5) {
      this.spawnRoutineGroupedText(
        x + 28,
        y - 4,
        addedByColor.red,
        'pollen_red',
        POLLEN_COLOR_META.red.hex,
      );
    }
  }

  public triggerNetSwing() {
    if (this.phase !== 'playing' || this.swingCooldown > 0) return;
    const state = this.callbacks.getSaveState();
    const tool = getCurrentTool(state);
    const activeField = getFieldAt(this.playerX, this.playerY) ?? getCurrentField(state);
    const full = isBackpackFull(state, this.buffs, this.elapsedSec);

    const hasteStacks = getActiveBuffStacks(this.buffs, 'haste', this.elapsedSec);
    const hasteSwingMult = 1 + hasteStacks * HASTE_PLAYER_SWING_PER_STACK;
    const { critChance, critMultiplier } = getCritStats(
      this.buffs,
      state.bees,
      this.elapsedSec,
      state,
    );

    this.swingCooldown = tool.cooldown / hasteSwingMult;
    this.swingAnimDuration = Math.min(0.24, tool.cooldown * 0.72);
    this.swingAnimTimer = this.swingAnimDuration;
    this.swingCounter += 1;
    const swingIdx = this.swingCounter;
    this.scaleX = 1.14;
    this.scaleY = 0.88;
    soundEngine.playSwing();

    const originX = this.playerX;
    const originY = this.playerY;

    const arc = this.swingArcs[this.swingArcCursor];
    this.swingArcCursor = (this.swingArcCursor + 1) % SWING_ARC_POOL_SIZE;
    arc.active = true;
    arc.x = this.playerX;
    arc.y = this.playerY - 6;
    arc.lookAngle = this.lookAngle;
    arc.arcDeg = tool.arcDeg;
    arc.shape = tool.shape;
    arc.radius = tool.range;
    arc.color = tool.color;
    arc.maxLife = this.swingAnimDuration;
    arc.life = this.swingAnimDuration;

    const coeff = getGatherCoefficient(state);
    const swingPower = computeToolSwingPower(tool.power, coeff, activeField.pollenMult);
    const didCrit = Math.random() < critChance;
    const critMult = didCrit ? critMultiplier : 1;

    // Tool passive triggers (BSS-faithful per-N-swings effects)
    const pulsarWave = tool.id === 'pulsar' && swingIdx % 4 === 0;
    const electroChain = tool.id === 'electro_magnet' && swingIdx % 3 === 0;
    const bubbleWave = tool.id === 'bubble_wand' && swingIdx % 3 === 0;
    const scytheFlame = tool.id === 'scythe' && swingIdx % 3 === 0;
    const porcelainBeam = tool.id === 'porcelain_dipper' && swingIdx % 8 === 0;
    const petalShuriken = tool.id === 'petal_wand' && swingIdx % 3 === 0;
    const tideWave = tool.id === 'tide_popper' && swingIdx % 4 === 0;
    const darkSlash = tool.id === 'dark_scythe' && swingIdx % 3 === 0;
    const gummyOrb = tool.id === 'gummyballer' && swingIdx % 4 === 0;

    const effectiveZoneTool =
      pulsarWave || porcelainBeam || tideWave || gummyOrb
        ? {
            ...tool,
            range: Math.round(tool.range * (porcelainBeam ? 1.45 : 1.25)),
            shape: (pulsarWave || porcelainBeam ? 'pulse_ring' : tool.shape),
          }
        : tool;

    let hitFlowers = 0;
    const gatheredByColor: PollenByColor = { white: 0, blue: 0, red: 0 };
    let directHoneyBonus = 0;
    let hitGolden = false;
    let hitBuffFlower = false;
    const electroTargets: FlowerEntity[] = [];

    if (!full) {
      this.forEachFlowerInBox(
        originX - effectiveZoneTool.range,
        originX + effectiveZoneTool.range,
        originY - effectiveZoneTool.range,
        originY + effectiveZoneTool.range,
        (f) => {
          if (f.pollen <= 0.5 || !this.isFlowerAccessible(f, state)) return true;
          if (isPointInToolZone(originX, originY, this.lookAngle, effectiveZoneTool, f.x, f.y)) {
            hitFlowers += 1;
            const colorBuff = getColorPollenBuffMultiplier(
              this.buffs,
              f.pollenColor,
              this.elapsedSec,
              state,
              f.fieldId,
            );
            let passiveColorMult = 1.0;
            if (bubbleWave && f.pollenColor === 'blue') passiveColorMult *= 1.5;
            if (scytheFlame && f.pollenColor === 'red') passiveColorMult *= 1.5;
            if (tideWave && f.pollenColor === 'blue') passiveColorMult *= 2.2;
            if (darkSlash && f.pollenColor === 'red') passiveColorMult *= 2.2;
            if (gummyOrb && f.pollenColor === 'white') passiveColorMult *= 1.8;
            if (porcelainBeam) passiveColorMult *= 1.35;

            const passiveExtraLayers =
              porcelainBeam || tideWave || darkSlash || gummyOrb || petalShuriken ? 1 : 0;
            const toolLayerBreak = (tool.layerBreak ?? 1) + passiveExtraLayers;
            const take = this.harvestFlower(
              f,
              swingPower * colorBuff * passiveColorMult * critMult,
              toolLayerBreak,
            );

            if (electroChain && electroTargets.length < 4 && f.pollen > 0.5) {
              electroTargets.push(f);
            }

            let yieldPollen = take;
            if (f.specialType === 'golden') {
              hitGolden = true;
              directHoneyBonus += Math.max(
                4,
                Math.round(yieldPollen * 0.22 * activeField.honeyMult),
              );
            } else if (f.specialType === 'buff') {
              hitBuffFlower = true;
              directHoneyBonus += Math.max(
                2,
                Math.round(yieldPollen * 0.1 * activeField.honeyMult),
              );
            } else if (f.specialType === 'rich') {
              yieldPollen *= 1.15;
            }

            if (f.pollen <= 0.5) {
              this.markFlowerHarvested(f, f.regrowDuration);
            }
            let instantRatio = getInstantConversionRatio(
              state,
              f.pollenColor,
              this.buffs,
              this.elapsedSec,
              f.fieldId,
            );
            if (tool.id === 'honey_dipper') {
              instantRatio = Math.min(0.95, instantRatio + 0.12);
            } else if (petalShuriken) {
              instantRatio = Math.min(0.95, instantRatio + 0.25);
            } else if (gummyOrb) {
              instantRatio = Math.min(0.95, instantRatio + 0.3);
            }
            const instantHoney = yieldPollen * instantRatio;
            if (instantHoney > 0) {
              directHoneyBonus += instantHoney;
              yieldPollen -= instantHoney;
            }
            gatheredByColor[f.pollenColor] += yieldPollen;
            if (hitFlowers <= 4) {
              this.spawnParticles(
                f.x,
                f.y - 6,
                didCrit
                  ? '#F472B6'
                  : f.specialType === 'golden'
                    ? '#FDE047'
                    : POLLEN_COLOR_META[f.pollenColor].hex,
                didCrit ? 3 : 2,
                115,
              );
            }
          }
          return true;
        },
      );

      // Visual shockwaves & chain lightning for tool passives
      if (pulsarWave && hitFlowers > 0) {
        this.spawnShockwave(originX, originY - 8, effectiveZoneTool.range, '#C084FC');
      } else if (bubbleWave && hitFlowers > 0) {
        this.spawnShockwave(originX, originY - 8, tool.range * 1.15, '#38BDF8');
      } else if (scytheFlame && hitFlowers > 0) {
        this.spawnShockwave(originX, originY - 8, tool.range * 1.15, '#EF4444');
      } else if (porcelainBeam && hitFlowers > 0) {
        this.spawnShockwave(originX, originY - 8, effectiveZoneTool.range, '#F8FAFC');
      } else if (petalShuriken && hitFlowers > 0) {
        this.spawnShockwave(originX, originY - 8, tool.range * 1.15, '#F472B6');
      } else if (tideWave && hitFlowers > 0) {
        this.spawnShockwave(originX, originY - 8, effectiveZoneTool.range, '#0284C7');
      } else if (darkSlash && hitFlowers > 0) {
        this.spawnShockwave(originX, originY - 8, tool.range * 1.2, '#BE123C');
      } else if (gummyOrb && hitFlowers > 0) {
        this.spawnShockwave(originX, originY - 8, effectiveZoneTool.range, '#EC4899');
      }
      if (electroChain && electroTargets.length >= 1) {
        const pts: Array<{ x: number; y: number }> = [{ x: originX, y: originY - 14 }];
        for (const t of electroTargets) {
          pts.push({ x: t.x, y: t.y - 8 });
          const arcTake = this.harvestFlower(t, swingPower * 0.45, 1);
          gatheredByColor[t.pollenColor] += arcTake;
        }
        this.spawnLightning(pts, '#FACC15');
      }
    } else {
      this.notifyBackpackFull();
    }

    const grabbedToken = this.tokenCtrl.collectTokensInRadius(
      originX,
      originY,
      tool.range * 1.05,
      this.runtimeCtx,
    );

    const totalGathered =
      gatheredByColor.white + gatheredByColor.blue + gatheredByColor.red;

    if (hitFlowers > 0 || grabbedToken) {
      if (hitBuffFlower) {
        this.grantFlowerBuff();
      }

      const fieldSticker =
        hitFlowers > 0 && (hitGolden || hitFlowers >= 3)
          ? rollStickerDrop(
              'field',
              hitGolden ? Math.random() * 0.25 : Math.random(),
              Math.random(),
            )
          : null;

      if (didCrit && hitFlowers > 0 && !hitGolden) {
        this.spawnCritText(
          this.playerX + this.playerFacing * 10,
          this.playerY - 94,
          `КРИТ! +${Math.round(totalGathered)}`,
          '#F472B6',
        );
      }

      if (hitGolden) {
        this.trauma = Math.min(1, this.trauma + 0.25);
        this.spawnShockwave(this.playerX, this.playerY - 10, 140, '#FACC15');
        this.spawnCritText(
          this.playerX,
          this.playerY - 94,
          `ЗОЛОТОЙ! +${Math.round(totalGathered)}`,
          '#FDE047',
        );
      }

      if (fieldSticker) {
        this.spawnCritText(
          this.playerX,
          this.playerY - 118,
          `Стикер: ${fieldSticker.name}!`,
          fieldSticker.color,
        );
        this.showBanner(
          `Найден стикер: ${fieldSticker.name}!`,
          `Вклейте в Стопку наклеек во вкладке «Инвент.» → «Стикеры»`,
          fieldSticker.color,
          3.0,
        );
      }

      if (totalGathered > 0 || directHoneyBonus > 0 || fieldSticker) {
        let addedByColor: PollenByColor = { white: 0, blue: 0, red: 0 };
        let actualAdded = 0;
        let becameFull = false;
        this.callbacks.setSaveState((prev) => {
          let next = prev;
          if (totalGathered > 0) {
            const res = addColoredPollenBatch(next, gatheredByColor, this.buffs, this.elapsedSec);
            actualAdded = res.added;
            addedByColor = res.addedByColor;
            becameFull = res.isFull;
            next = res.state;
          }
          if (directHoneyBonus > 0) {
            next = addDirectHoney(next, directHoneyBonus);
          }
          if (fieldSticker) {
            next = addSticker(next, fieldSticker.id, 1);
          }
          return {
            ...next,
            stats: {
              ...next.stats,
              toolSwings: next.stats.toolSwings + 1,
            },
          };
        });
        if (actualAdded > 0) {
          this.addBackpackColors(addedByColor);
          this.backpackPulse = 1;
          this.worldEventCtrl.onFieldPollenGathered(activeField.id, actualAdded, this.runtimeCtx);
          if ((state.planters ?? []).some((p) => p.fieldId === activeField.id && !isPlanterReady(p))) {
            const curBonus = this.pendingPlanterBonusByField.get(activeField.id) ?? 0;
            this.pendingPlanterBonusByField.set(activeField.id, curBonus + 0.8);
          }
          soundEngine.playGather(didCrit ? 1.18 : 1.04);
          this.emitColoredPollenNumbers(
            addedByColor,
            this.playerX + this.playerFacing * 14,
            this.playerY - 72,
          );
        }
        if (becameFull) {
          this.notifyBackpackFull();
        }
        if (directHoneyBonus > 0) {
          this.spawnRoutineGroupedText(
            this.playerX - 18,
            this.playerY - 88,
            directHoneyBonus,
            'honey',
            '#F59E0B',
          );
        }
      }
    }
    this.emitHudSnapshot();
  }

  public placeSprinkler() {
    this.sprinklerCtrl.placeSprinkler(this.runtimeCtx);
  }

  private instantTeleportTo(
    endX: number,
    endY: number,
    targetFieldId: FieldId | null,
    accentColor: string,
  ): boolean {
    if (this.worldEventCtrl.antChallenge?.active) {
      this.showBanner(
        'Завершите испытание муравьёв!',
        'Нельзя покидать арену до конца таймера',
        '#EF4444',
        2.0,
      );
      return false;
    }
    this.clearInputs();
    this.converting = false;
    if (Math.abs(endX - this.playerX) > 10) {
      this.playerFacing = endX >= this.playerX ? 1 : -1;
    }
    this.lookAngle = Math.atan2(endY - this.playerY, endX - this.playerX);
    this.spawnShockwave(this.playerX, this.playerY, 72, accentColor);
    this.spawnParticles(this.playerX, this.playerY - 8, accentColor, 10, 145);

    this.playerX = endX;
    this.playerY = endY;
    this.playerAltitude = 0;
    this.swarmCtrl.resetPositionsNear(this.playerX, this.playerY);
    const viewW = this.width / this.cameraZoom;
    const viewH = this.height / this.cameraZoom;
    this.cameraX = this.playerX - viewW / 2;
    this.cameraY = this.playerY - viewH / 2;
    this.syncVisibleChunks(true);

    this.spawnShockwave(this.playerX, this.playerY, 110, accentColor);
    this.spawnParticles(this.playerX, this.playerY - 10, accentColor, 12, 165);
    soundEngine.playTokenPickup();

    if (targetFieldId) {
      const landedField = FIELD_BY_ID[targetFieldId];
      if (landedField) {
        this.lastAnnouncedFieldId = landedField.id;
        let isFirst = false;
        this.callbacks.setSaveState((prev) => {
          const res = discoverField(prev, landedField.id);
          isFirst = res.firstTime;
          return res.state;
        });
        if (isFirst) soundEngine.playSuccess();
      }
    } else {
      this.lastAnnouncedFieldId = null;
    }
    this.emitHudSnapshot();
    return true;
  }

  public teleportToField(fieldId: FieldId): boolean {
    const save = this.callbacks.getSaveState();
    const check = canTeleportToField(save, fieldId);
    if (!check.ok || !check.field) {
      if (check.field) {
        this.showBanner(
          `Нужно ${check.requiredBees} пчёл!`,
          `${check.field.name} пока закрыто`,
          '#FB7185',
          2.2,
        );
      }
      return false;
    }
    return this.instantTeleportTo(
      check.field.cx,
      check.field.cy,
      check.field.id,
      check.field.accentColor,
    );
  }

  public teleportToHive(): boolean {
    return this.instantTeleportTo(
      HIVE_PLAZA.padX,
      HIVE_PLAZA.padY + 24,
      null,
      '#FACC15',
    );
  }

  public interactNearby() {
    if (this.phase !== 'playing') return;
    if (this.nearWindShrine) {
      this.callbacks.onOpenWindShrine?.();
      return;
    }
    const save = this.callbacks.getSaveState();
    for (const p of save.planters ?? []) {
      const f = FIELD_BY_ID[p.fieldId];
      if (!f || !isPlanterReady(p)) continue;
      const px = p.x ?? f.cx;
      const py = p.y ?? f.cy;
      if (Math.hypot(this.playerX - px, this.playerY - py) <= 115) {
        this.harvestPlanterAtSlot(p.slot);
        return;
      }
    }
    if (this.nearBlender) {
      this.callbacks.onOpenBlender?.();
      return;
    }
    if (this.isInHiveZone()) {
      this.startConversion();
    }
  }

  public plantPlanterOnCurrentField(planterId: PlanterId, targetFieldId?: FieldId): boolean {
    const field = targetFieldId
      ? FIELD_BY_ID[targetFieldId]
      : getFieldAt(this.playerX, this.playerY);
    if (!field) {
      this.showBanner(
        'Встаньте на поле!',
        'Плантатор сажается на открытом цветочном поле',
        '#FBBF24',
        2.2,
      );
      return false;
    }
    const plantX = targetFieldId ? field.cx : this.playerX;
    const plantY = targetFieldId ? field.cy : this.playerY;
    let outcome: ReturnType<typeof plantPlanter> | null = null;
    this.callbacks.setSaveState((prev) => {
      const res = plantPlanter(
        prev,
        planterId,
        field.id,
        Date.now(),
        plantX,
        plantY,
      );
      outcome = res;
      return res.state;
    });
    const res = outcome as ReturnType<typeof plantPlanter> | null;
    if (!res || !res.ok) {
      this.showBanner(
        'Нельзя посадить плантатор',
        res?.message ?? 'Проверьте условия',
        '#FBBF24',
        2.0,
      );
      return false;
    }
    const def = PLANTER_BY_ID[planterId];
    soundEngine.playSprinklerPlace();
    this.spawnParticles(
      res.entry?.x ?? plantX,
      res.entry?.y ?? plantY,
      def?.accentColor ?? '#4ADE80',
      10,
      130,
    );
    this.showBanner(res.message, 'Растёт в реальном времени и от сбора', def?.accentColor ?? '#4ADE80', 2.2);
    this.emitHudSnapshot();
    return true;
  }

  public reclaimPlanterAtSlot(slot: number): boolean {
    let outcome: ReturnType<typeof reclaimPlanter> | null = null;
    this.callbacks.setSaveState((prev) => {
      const res = reclaimPlanter(prev, slot);
      outcome = res;
      return res.state;
    });
    const res = outcome as ReturnType<typeof reclaimPlanter> | null;
    if (!res || !res.ok) {
      this.showBanner('Ошибка', res?.message ?? 'Плантатор не найден', '#FBBF24', 1.8);
      return false;
    }
    soundEngine.playSprinklerPlace();
    this.showBanner(res.message, 'Слот плантатора освобождён', '#FBBF24', 2.0);
    this.emitHudSnapshot();
    return true;
  }

  public harvestPlanterAtSlot(slot: number): boolean {
    let outcome: ReturnType<typeof harvestPlanter> | null = null;
    let planterPos = { x: this.playerX, y: this.playerY };
    this.callbacks.setSaveState((prev) => {
      const entry = (prev.planters ?? []).find((p) => p.slot === slot);
      if (entry) {
        const f = FIELD_BY_ID[entry.fieldId];
        planterPos = { x: entry.x ?? f?.cx ?? this.playerX, y: entry.y ?? f?.cy ?? this.playerY };
      }
      const res = harvestPlanter(prev, slot, Math.random());
      outcome = res;
      return res.state;
    });
    const res = outcome as ReturnType<typeof harvestPlanter> | null;
    if (!res || !res.ok) {
      this.showBanner('Ещё рано!', res?.message ?? 'Плантатор ещё не вырос', '#FBBF24', 1.8);
      return false;
    }
    const nectarColor = res.nectarKind ? NECTAR_BY_ID[res.nectarKind].color : '#4ADE80';
    soundEngine.playQuestComplete();
    this.spawnShockwave(planterPos.x, planterPos.y, 120, nectarColor);
    this.spawnParticles(planterPos.x, planterPos.y, nectarColor, 14, 150);
    if (res.honeyGained > 0) {
      this.spawnHoneyOrbToCounter(planterPos.x, planterPos.y);
    }
    const dropSummary = Object.entries(res.itemsGained)
      .map(([id, cnt]) => `${UNIFIED_ITEM_DEFS[id as ItemId]?.shortName ?? id} ×${cnt}`)
      .slice(0, 3)
      .join(', ');
    this.showBanner(
      res.message,
      `+${res.honeyGained} мёда · +${res.treatsGained} угощ.${dropSummary ? ` · ${dropSummary}` : ''}`,
      nectarColor,
      2.8,
    );
    this.emitHudSnapshot();
    return true;
  }

  public plantMagicBeanOnCurrentField(): boolean {
    const save = this.callbacks.getSaveState();
    const targetField = getFieldAt(this.playerX, this.playerY) ?? getCurrentField(save);
    return this.worldEventCtrl.plantMagicBean(targetField, this.runtimeCtx);
  }

  public startHoneystormEvent(): boolean {
    return this.worldEventCtrl.startHoneystorm(this.runtimeCtx);
  }

  public startStickBugChallenge(): boolean {
    return this.worldEventCtrl.startStickBug(this.runtimeCtx);
  }

  public startMeteorShowerEvent(): boolean {
    return this.worldEventCtrl.startMeteorShower(this.runtimeCtx);
  }

  public startGumdropRainEvent(): boolean {
    return this.worldEventCtrl.startGumdropRain(this.runtimeCtx);
  }

  public startAntChallengeEvent(): boolean {
    return this.worldEventCtrl.startAntChallenge(this.runtimeCtx);
  }

  public startRoboChallenge(): boolean {
    return this.worldEventCtrl.startRoboChallenge(this.runtimeCtx);
  }

  public buyRoboUpgradeChoice(upgradeId: RoboUpgradeId): boolean {
    return this.worldEventCtrl.buyRoboUpgrade(upgradeId, this.runtimeCtx);
  }

  public skipRoboUpgradeChoice(): boolean {
    return this.worldEventCtrl.skipRoboUpgrade(this.runtimeCtx);
  }

  public rerollRoboUpgradeChoices(): boolean {
    return this.worldEventCtrl.rerollRoboUpgrades(this.runtimeCtx);
  }

  public abandonRoboChallenge(): boolean {
    return this.worldEventCtrl.abandonRoboChallenge(this.runtimeCtx);
  }

  public useInventoryBoost(itemId: ItemId): boolean {
    if (itemId === 'magic_bean') {
      return this.plantMagicBeanOnCurrentField();
    }
    const save = this.callbacks.getSaveState();
    const activeField = getFieldAt(this.playerX, this.playerY) ?? getCurrentField(save);
    const convMult = getConversionMultiplier(save, this.buffs, this.elapsedSec);
    let outcome: ReturnType<typeof useBoostItem> | null = null;
    this.callbacks.setSaveState((prev) => {
      const res = useBoostItem(prev, itemId, {
        activeFieldId: activeField.id,
        conversionMult: convMult,
        rng: Math.random(),
      });
      outcome = res;
      return res.state;
    });

    const res = outcome as ReturnType<typeof useBoostItem> | null;
    if (!res || !res.ok) {
      this.showBanner('Не удалось применить', res?.message ?? '', '#FBBF24', 1.8);
      return false;
    }

    if (res.convertedHoney && res.convertedHoney > 0) {
      this.backpackPollenColors = { white: 0, blue: 0, red: 0 };
      this.converting = false;
      this.spawnHoneyOrbToCounter(this.playerX, this.playerY - 12);
      this.spawnParticles(this.playerX, this.playerY - 10, '#38BDF8', 12, 150);
      soundEngine.playSellHoney();
      this.showBanner(res.message, 'Рюкзак мгновенно очищен!', '#38BDF8', 2.4);
      this.emitHudSnapshot();
      return true;
    }

    if (res.buffId) {
      this.buffs = applyBuffStack(this.buffs, res.buffId, this.elapsedSec);
    }

    if (res.refreshFlowers) {
      this.forEachFlowerInBox(
        this.playerX - 330,
        this.playerX + 330,
        this.playerY - 330,
        this.playerY + 330,
        (f) => {
          if (Math.hypot(f.x - this.playerX, f.y - this.playerY) <= 330) {
            f.pollen = f.maxPollen;
            f.layers = f.maxLayers;
            f.regrowTimer = 0;
            this.harvestedCooldowns.delete(f.key);
          }
          return true;
        },
      );
      this.spawnShockwave(this.playerX, this.playerY, 290, '#38BDF8');
    }

    const meta = res.buffId ? BUFF_META[res.buffId] : null;
    soundEngine.playAbility('buff');
    this.spawnParticles(this.playerX, this.playerY - 12, meta?.color ?? '#FDE047', 10, 140);
    this.showBanner(res.message, meta?.shortDesc, meta?.color ?? '#FDE047', 2.4);
    this.emitHudSnapshot();
    return true;
  }

  public useHotbarSlot(slot: number) {
    if (this.phase !== 'playing') return;
    const save = this.callbacks.getSaveState();
    const slots = getHotbarSlots(save);
    const itemId = slots[slot - 1];
    if (!itemId) return;

    if (itemId === 'sprinkler') {
      this.placeSprinkler();
      return;
    }
    if (itemId === 'treat') {
      if (save.treats <= 0) {
        this.showBanner('Нет угощений!', 'Купите угощения в Магазине', '#FBBF24', 1.8);
        return;
      }
      const targetBee = this.selectedBeeUid
        ? save.bees.find((b) => b.uid === this.selectedBeeUid)
        : undefined;
      if (!targetBee) {
        this.showBanner(
          'Выберите пчелу в улье!',
          'Нажмите на пчелу в улье на карте или в панели «Улей»',
          '#FBBF24',
          2.2,
        );
        return;
      }
      if (targetBee.level >= MAX_BEE_LEVEL) {
        this.showBanner('Макс. уровень пчелы!', 'Эта пчела уже 25 ур.', '#86EFAC', 1.8);
        return;
      }
      let leveled = false;
      let nextLevel = targetBee.level;
      this.callbacks.setSaveState((prev) => {
        const res = feedBeeTreats(prev, targetBee.uid, 1);
        if (res.ok && res.levelsGained > 0) {
          leveled = true;
          nextLevel += res.levelsGained;
        }
        return res.state;
      });
      soundEngine.playSuccess();
      const sp = BEE_SPECIES[targetBee.speciesId];
      if (leveled) {
        this.syncBees(this.callbacks.getSaveState());
        this.showBanner(`${sp.name} → Ур. ${nextLevel}!`, '+10 XP от угощения', '#86EFAC', 2.0);
      } else {
        this.spawnCritText(this.playerX, this.playerY - 68, '+10 XP пчеле', '#FDE047');
      }
      this.emitHudSnapshot();
      return;
    }

    const consumableIds: ReadonlyArray<string> = [
      'strawberry',
      'blueberry',
      'pineapple',
      'sunflower_seed',
      'stinger',
    ];
    if (consumableIds.includes(itemId)) {
      const cid = itemId as ConsumableItemId;
      let result: ReturnType<typeof consumeHotbarItem> | null = null;
      this.callbacks.setSaveState((prev) => {
        const res = consumeHotbarItem(prev, cid);
        result = res;
        return res.state;
      });

      const res = result as ReturnType<typeof consumeHotbarItem> | null;
      if (!res || !res.ok) {
        const meta = UNIFIED_ITEM_DEFS[cid];
        this.showBanner(
          `Закончились: ${meta?.name ?? cid}`,
          'Добудьте на полях или купите в Магазине',
          '#FBBF24',
          1.8,
        );
        return;
      }

      this.buffs = applyBuffStack(this.buffs, res.buffId, this.elapsedSec);
      if (res.healHp > 0) {
        const maxHp = this.getMaxPlayerHp(this.callbacks.getSaveState());
        this.mobBossCtrl.playerHp = Math.min(maxHp, this.mobBossCtrl.playerHp + res.healHp);
      }
      const bMeta = BUFF_META[res.buffId];
      soundEngine.playAbility('buff');
      this.spawnParticles(this.playerX, this.playerY - 12, bMeta.color, 8, 140);
      this.showBanner(`${bMeta.label}!`, bMeta.shortDesc, bMeta.color, 2.2);
      this.emitHudSnapshot();
      return;
    }

    this.useInventoryBoost(itemId as ItemId);
  }

  private grantFlowerBuff() {
    const roll = Math.random();
    if (roll < 0.28) {
      this.buffs = applyBuffStack(this.buffs, 'haste', this.elapsedSec);
      this.showBanner('Ускорение!', TOKEN_META.haste.shortDesc, TOKEN_META.haste.color, 1.8);
    } else if (roll < 0.54) {
      this.buffs = applyBuffStack(this.buffs, 'honey_mark', this.elapsedSec);
      this.showBanner('Медовая метка!', TOKEN_META.honey_mark.shortDesc, TOKEN_META.honey_mark.color, 1.8);
    } else if (roll < 0.8) {
      this.buffs = applyBuffStack(this.buffs, 'pollen_mark', this.elapsedSec);
      this.showBanner('Метка пыльцы!', TOKEN_META.pollen_mark.shortDesc, TOKEN_META.pollen_mark.color, 1.8);
    } else {
      this.buffs = applyBuffStack(this.buffs, 'focus', this.elapsedSec);
      this.showBanner('Фокус!', TOKEN_META.focus.shortDesc, TOKEN_META.focus.color, 1.8);
    }
    soundEngine.playAbility('buff');
  }

  public startConversion() {
    const state = this.callbacks.getSaveState();
    if (!this.isInHiveZone()) {
      this.showBanner('Подойдите к улью!', 'Встаньте на жёлтый круг улья [E]', '#FBBF24', 2.0);
      return;
    }
    if (state.pollen <= 0) {
      this.showBanner('Рюкзак пуст!', 'Соберите пыльцу на полях', '#FDE68A', 1.6);
      return;
    }
    for (const b of this.swarmCtrl.beeActors) {
      b.convertPhase = 'to_player';
      b.convertPollenCarry = 0;
    }
    this.converting = true;
  }

  private handleBeeConvertedAtHive(
    _bee: BeeActor,
    pollenAmount: number,
    cellPos: { x: number; y: number },
  ) {
    let gained = 0;
    let finished = false;
    let prevPollenSnap = 0;
    let nextPollenSnap = 0;
    this.callbacks.setSaveState((prev) => {
      if (prev.pollen <= 0) {
        finished = true;
        return prev;
      }
      prevPollenSnap = prev.pollen;
      const res = convertPollenAmount(prev, pollenAmount, this.buffs, this.elapsedSec);
      gained = res.honeyGained;
      nextPollenSnap = res.state.pollen;
      if (res.state.pollen <= 0) {
        finished = true;
      }
      return res.state;
    });
    this.drainBackpackColors(prevPollenSnap, nextPollenSnap);
    if (gained > 0) {
      if (this.convertSoundTimer <= 0) {
        this.convertSoundTimer = 0.14;
        soundEngine.playConvertTick();
      }
      this.spawnParticles(cellPos.x, cellPos.y, '#FDE047', 2, 70);
      this.spawnHoneyOrbToCounter(cellPos.x, cellPos.y);
      this.spawnRoutineGroupedText(
        cellPos.x,
        cellPos.y - 18,
        gained,
        'honey',
        '#F59E0B',
      );
    }
    if (finished) {
      this.converting = false;
      for (const b of this.swarmCtrl.beeActors) {
        b.convertPhase = 'to_player';
        b.convertPollenCarry = 0;
      }
      soundEngine.playSellHoney();
    }
  }

  public syncBees(state: GameSaveState) {
    this.swarmCtrl.syncBees(state, this.runtimeCtx);
  }

  private wrapCoord(val: number, min: number, span: number): number {
    const rel = (((val - min) % span) + span) % span;
    return min + rel;
  }

  private updateAmbientLife(dt: number) {
    const minX = this.cameraX - 80;
    const minY = this.cameraY - 80;
    const spanX = this.width / this.cameraZoom + 160;
    const spanY = this.height / this.cameraZoom + 160;

    for (const bf of this.butterflies) {
      bf.wingPhase += dt * 15;
      bf.x = this.wrapCoord(bf.x + bf.vx * dt, minX, spanX);
      bf.y = this.wrapCoord(
        bf.y + bf.vy * dt + Math.sin(this.elapsedSec * 2.5 + bf.wingPhase * 0.2) * 14 * dt,
        minY,
        spanY,
      );
    }
  }

  private spawnParticles(
    x: number,
    y: number,
    color: string,
    count: number,
    speed: number,
  ) {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.75) * speed;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * mag;
      p.vy = Math.sin(angle) * mag - 24;
      p.size = 4 + (i % 3);
      p.color = color;
      p.maxLife = 0.34 + Math.random() * 0.18;
      p.life = p.maxLife;
      p.gravity = 155;
    }
  }

  private spawnHoneyOrbToCounter(worldX: number, worldY: number) {
    const startX = (worldX - this.cameraX) * this.cameraZoom;
    const startY = (worldY - this.cameraY) * this.cameraZoom;
    const orb = this.orbs[this.orbCursor];
    this.orbCursor = (this.orbCursor + 1) % ORB_POOL_SIZE;
    orb.active = true;
    orb.startX = startX;
    orb.startY = startY;
    orb.ctrlX = (startX + 76) * 0.5 + (Math.random() - 0.5) * 80;
    orb.ctrlY = Math.min(startY, 44) - 50;
    orb.targetX = 76;
    orb.targetY = 38;
    orb.progress = 0;
    orb.duration = 0.5;
    orb.color = Math.random() < 0.5 ? '#F59E0B' : '#FDE047';
    orb.radius = 5;
  }

  private spawnHiveFlowOrb(startX: number, startY: number) {
    const orb = this.hiveFlowOrbs[this.hiveFlowCursor];
    this.hiveFlowCursor = (this.hiveFlowCursor + 1) % HIVE_FLOW_POOL_SIZE;
    const targetX = HIVE_PLAZA.hiveX + (Math.random() - 0.5) * 240;
    const targetY = HIVE_PLAZA.hiveY + 40 - Math.random() * 180;
    orb.active = true;
    orb.startX = startX;
    orb.startY = startY;
    orb.ctrlX = (startX + targetX) * 0.5 + (Math.random() - 0.5) * 52;
    orb.ctrlY = Math.min(startY, targetY) - 42;
    orb.targetX = targetX;
    orb.targetY = targetY;
    orb.progress = 0;
    orb.duration = 0.38;
    orb.color = Math.random() < 0.4 ? '#FBBF24' : '#FDE047';
    orb.radius = 4.6;
  }

  private resolveFloatY(x: number, baseY: number): number {
    let y = baseY;
    for (let pass = 0; pass < 3; pass++) {
      let shifted = false;
      for (let i = 0; i < this.floatingTexts.length; i++) {
        const other = this.floatingTexts[i];
        if (!other.active) continue;
        if (Math.abs(other.x - x) < 100 && Math.abs(other.y - y) < 26) {
          y -= 26;
          shifted = true;
        }
      }
      if (!shifted) break;
    }
    return Math.max(this.cameraY + 92, y);
  }

  private spawnRoutineGroupedText(
    x: number,
    y: number,
    amount: number,
    groupKey: FloatGroupKey,
    color: string,
  ) {
    const rounded = Math.round(amount);
    if (rounded <= 0) return;

    for (let i = 0; i < this.floatingTexts.length; i++) {
      const existing = this.floatingTexts[i];
      if (
        existing.active &&
        existing.priority === 'routine' &&
        existing.groupKey === groupKey &&
        existing.life > 0.15
      ) {
        existing.numericValue += rounded;
        existing.text =
          groupKey === 'honey'
            ? `+${existing.numericValue} мёда`
            : `+${existing.numericValue}`;
        existing.life = Math.min(existing.maxLife, existing.life + 0.35);
        existing.scale = Math.min(1.25, 0.92 + Math.log10(existing.numericValue + 1) * 0.12);
        existing.x = x;
        return;
      }
    }

    const ft = this.floatingTexts[this.floatCursor];
    this.floatCursor = (this.floatCursor + 1) % FLOAT_TEXT_POOL_SIZE;
    ft.active = true;
    ft.x = x;
    ft.y = this.resolveFloatY(x, y);
    ft.vy = -34;
    ft.numericValue = rounded;
    ft.text = groupKey === 'honey' ? `+${rounded} мёда` : `+${rounded}`;
    ft.color = color;
    ft.maxLife = 0.74;
    ft.life = ft.maxLife;
    ft.scale = 0.95;
    ft.priority = 'routine';
    ft.groupKey = groupKey;
  }

  private spawnCritText(x: number, y: number, text: string, color: string) {
    const ft = this.floatingTexts[this.floatCursor];
    this.floatCursor = (this.floatCursor + 1) % FLOAT_TEXT_POOL_SIZE;
    const viewW = this.width / this.cameraZoom;
    ft.active = true;
    ft.x = Math.max(this.cameraX + 90, Math.min(this.cameraX + viewW - 90, x));
    ft.y = this.resolveFloatY(ft.x, y);
    ft.vy = -28;
    ft.text = text;
    ft.color = color;
    ft.maxLife = 0.95;
    ft.life = ft.maxLife;
    ft.scale = 1.24;
    ft.priority = 'crit';
    ft.groupKey = 'none';
    ft.numericValue = 0;
  }

  private spawnShockwave(x: number, y: number, maxRadius: number, color: string) {
    const sw = this.shockwaves[this.shockCursor];
    this.shockCursor = (this.shockCursor + 1) % SHOCKWAVE_POOL_SIZE;
    sw.active = true;
    sw.x = x;
    sw.y = y;
    sw.radius = 12;
    sw.maxRadius = maxRadius;
    sw.color = color;
    sw.maxLife = 0.35;
    sw.life = sw.maxLife;
  }

  private spawnLightning(points: Array<{ x: number; y: number }>, color: string) {
    if (points.length < 2) return;
    const arc = this.lightningArcs[this.lightningCursor];
    this.lightningCursor = (this.lightningCursor + 1) % LIGHTNING_POOL_SIZE;
    arc.active = true;
    arc.points = points;
    arc.color = color;
    arc.maxLife = 0.28;
    arc.life = arc.maxLife;
  }

  private updateEffects(dt: number) {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
    }

    for (const orb of this.orbs) {
      if (!orb.active) continue;
      orb.progress += dt / orb.duration;
      if (orb.progress >= 1) orb.active = false;
    }

    for (const ft of this.floatingTexts) {
      if (!ft.active) continue;
      ft.life -= dt;
      if (ft.life <= 0) {
        ft.active = false;
        continue;
      }
      ft.y += ft.vy * dt;
    }

    for (const sw of this.shockwaves) {
      if (!sw.active) continue;
      sw.life -= dt;
      if (sw.life <= 0) {
        sw.active = false;
        continue;
      }
      const prog = 1 - sw.life / sw.maxLife;
      sw.radius = 14 + (sw.maxRadius - 14) * prog;
    }

    for (const arc of this.lightningArcs) {
      if (!arc.active) continue;
      arc.life -= dt;
      if (arc.life <= 0) arc.active = false;
    }

    for (const orb of this.hiveFlowOrbs) {
      if (!orb.active) continue;
      orb.progress += dt / orb.duration;
      if (orb.progress >= 1) {
        orb.active = false;
        this.spawnParticles(orb.targetX, orb.targetY, '#F59E0B', 2, 60);
      }
    }

    for (const sa of this.swingArcs) {
      if (!sa.active) continue;
      sa.life -= dt;
      if (sa.life <= 0) sa.active = false;
    }
  }

  public emitHudSnapshot() {
    const save = this.callbacks.getSaveState();
    const curField = getFieldAt(this.playerX, this.playerY);
    const coeff = getGatherCoefficient(save);
    const backpack = getBackpack(save.backpackId);
    const tool = getCurrentTool(save);
    const sprinkler = getCurrentSprinkler(save);
    const capacity = getBackpackCapacity(save, this.buffs, this.elapsedSec);
    const full = save.pollen >= capacity;
    const inHiveZone = this.isInHiveZone();
    const convertRate = getConvertRatePerSec(save, this.buffs, this.elapsedSec);
    const activeBuffs = getBuffHudEntries(this.buffs, this.elapsedSec);

    const mx = Math.round(this.playerX / 40);
    const my = Math.round(-this.playerY / 40);

    const bannerKey = this.activeBanner ? `${this.activeBanner.id}` : 'none';

    const nearestAliveBoss = this.mobBossCtrl.getNearestAliveBoss(
      this.playerX,
      this.playerY,
      save,
      880,
    );
    const bossKey = nearestAliveBoss
      ? `${nearestAliveBoss.kind}:${Math.round(nearestAliveBoss.hp)}/${nearestAliveBoss.level}:p${nearestAliveBoss.phase}`
      : 'no';
    const rogueHint = this.mobBossCtrl.getRogueHint();
    const rogueKey = rogueHint ? `${rogueHint.kind}:${rogueHint.fieldId}` : 'none';

    const locationName = curField
      ? curField.name
      : inHiveZone
        ? 'Улей (база)'
        : 'Тропа парка';
    const fieldColorLabel = curField
      ? curField.colorLabel
      : inHiveZone
        ? 'Сдача мёда'
        : 'Дорога к полям';
    const fieldMultLabel = curField ? `×${curField.pollenMult.toFixed(1)}` : '—';

    const buffKey = activeBuffs
      .map((b) => `${b.id}:${b.stacks}:${b.sec.toFixed(1)}`)
      .join(',');

    const hotbarSlots = getHotbarSlots(save);
    const hotbarCounts = {} as Record<HotbarAssignableId, number>;
    for (const hid of HOTBAR_ASSIGNABLE_ITEMS) {
      hotbarCounts[hid] =
        hid === 'sprinkler' ? (sprinkler ? sprinkler.maxPlaced : 0) : getItemCount(save, hid);
    }

    const nectars = getNectarHudEntries(save);
    const activePlanters = save.planters ?? [];
    const activePlantersCount = activePlanters.length;
    const readyPlantersCount = activePlanters.filter((p) => isPlanterReady(p)).length;
    let nearReadyPlanterSnap: HudSnapshot['nearReadyPlanter'] = null;
    for (const p of activePlanters) {
      const f = FIELD_BY_ID[p.fieldId];
      if (!f || !isPlanterReady(p)) continue;
      const px = p.x ?? f.cx;
      const py = p.y ?? f.cy;
      if (Math.hypot(this.playerX - px, this.playerY - py) <= 115) {
        const pDef = PLANTER_BY_ID[p.planterId as PlanterId];
        const nDef = NECTAR_BY_ID[FIELD_NECTAR_MAP[p.fieldId]];
        nearReadyPlanterSnap = {
          slot: p.slot,
          name: pDef?.name ?? p.planterId,
          nectarName: nDef?.shortName ?? 'Нектар',
          color: pDef?.accentColor ?? '#4ADE80',
        };
        break;
      }
    }
    const nectarKey = nectars.map((n) => `${n.id}:${Math.floor(n.seconds / 10)}`).join(',');
    const plantersKey = `${activePlantersCount}:${readyPlantersCount}:${nearReadyPlanterSnap ? nearReadyPlanterSnap.slot : 'no'}`;

    const nowMs = Date.now();
    const sprout = this.worldEventCtrl.activeSprout;
    const activeSproutSnap = sprout
      ? {
          tierId: sprout.tierId,
          tierName: SPROUT_TIER_BY_ID[sprout.tierId].name,
          fieldId: sprout.fieldId,
          fieldName: FIELD_BY_ID[sprout.fieldId].shortName,
          pollenRemaining: Math.ceil(sprout.pollenRemaining),
          pollenMax: sprout.pollenMax,
          remainingSec: Math.max(0, Math.ceil(sprout.remainingSec)),
          color: SPROUT_TIER_BY_ID[sprout.tierId].color,
        }
      : null;
    const honeystormRemainingSec = Math.ceil(this.worldEventCtrl.honeystormRemainingSec);
    const honeystormCooldownSec = getHoneystormCooldownRemainingSec(save, nowMs);
    const bug = this.worldEventCtrl.stickBug;
    const stickBugSnap =
      bug && bug.active
        ? {
            active: true,
            fieldId: bug.fieldId,
            fieldName: FIELD_BY_ID[bug.fieldId].shortName,
            hp: Math.ceil(bug.hp),
            maxHp: bug.maxHp,
            totalDamage: bug.totalDamage,
            remainingSec: Math.max(0, Math.ceil(bug.remainingSec)),
            totemsAlive: this.worldEventCtrl.stickTotems.filter((t) => t.hp > 0).length,
          }
        : null;
    const stickBugCooldownSec = getStickBugCooldownRemainingSec(save, nowMs);
    const magicBeanCount = getItemCount(save, 'magic_bean');

    const blenderQueue = save.blenderQueue ?? null;
    const blenderRemSec = blenderQueue
      ? Math.max(
          0,
          Math.ceil(
            (blenderQueue.durationSec - blenderQueue.progressSec) /
              Math.max(1, getBlenderSpeedMultiplier(save)),
          ),
        )
      : 0;
    const blenderKey = blenderQueue
      ? `${blenderQueue.recipeId}:${blenderRemSec}/${blenderQueue.durationSec}`
      : 'no';

    const roboRun = save.roboChallenge?.activeRun;
    const roboSnap =
      roboRun && roboRun.active
        ? {
            active: true,
            phase: roboRun.phase,
            round: roboRun.round,
            remainingSec: Math.max(0, Math.ceil(roboRun.remainingSec)),
            targetFieldId: roboRun.targetFieldId,
            targetFieldName: FIELD_BY_ID[roboRun.targetFieldId]?.shortName ?? roboRun.targetFieldId,
            pollenCollected: Math.round(roboRun.pollenCollected),
            targetPollen: roboRun.targetPollen,
            mobsDefeated: roboRun.mobsDefeated,
            targetMobs: roboRun.targetMobs,
            cogsInRun: roboRun.cogsInRun,
          }
        : null;
    const cogs = save.cogs ?? 0;
    const roboPassCount = getItemCount(save, 'robo_pass');
    const stickerBonuses = getStickerStackBonuses(save);
    const roboKey = roboSnap
      ? `${roboSnap.phase}:${roboSnap.round}:${roboSnap.remainingSec}:${roboSnap.pollenCollected}/${roboSnap.targetPollen}:${roboSnap.mobsDefeated}/${roboSnap.targetMobs}:${roboSnap.cogsInRun}`
      : 'no';

    const windRemSec = getWindShrineCooldownRemainingSec(save, nowMs);
    const nearWindShrineSnap = this.nearWindShrine
      ? {
          ready: windRemSec <= 0,
          remainingSec: windRemSec,
          unlocked: isWindShrineUnlocked(save),
        }
      : null;
    const activeFieldWinds = getActiveFieldWindsList(save, nowMs);
    const currentFieldWind = curField
      ? activeFieldWinds.find((w) => w.fieldId === curField.id) ?? null
      : null;
    const windKey = `${this.nearWindShrine ? `nw:${windRemSec}` : 'no'}|w:${activeFieldWinds.map((w) => `${w.fieldId}:${w.stacks}:${Math.floor(w.remainingSec / 10)}`).join(',')}`;

    const meteorShowerRemainingSec = Math.ceil(this.worldEventCtrl.meteorShowerRemainingSec);
    const meteorShowerCooldownSec = getMeteorShowerCooldownRemainingSec(save, nowMs);
    const gumdropRainRemainingSec = Math.ceil(this.worldEventCtrl.gumdropRainRemainingSec);
    const gumdropRainCooldownSec = getGumdropRainCooldownRemainingSec(save, nowMs);
    const antCh = this.worldEventCtrl.antChallenge;
    const antChallengeSnap =
      antCh && antCh.active
        ? {
            active: true,
            wave: antCh.wave,
            score: antCh.score,
            remainingSec: Math.max(0, Math.ceil(antCh.remainingSec)),
            mobsAlive: this.worldEventCtrl.antMobs.length,
            fieldName: FIELD_BY_ID[antCh.fieldId]?.shortName ?? antCh.fieldId,
          }
        : null;
    const antPassCount = getItemCount(save, 'ant_pass');
    const scheduledEvents = getScheduledEventsStatus(
      save,
      {
        sproutActive: Boolean(activeSproutSnap),
        sproutRemainingSec: activeSproutSnap?.remainingSec ?? 0,
        honeystormRemainingSec,
        meteorShowerRemainingSec,
        gumdropRainRemainingSec,
        stickBugRemainingSec: stickBugSnap?.remainingSec ?? 0,
        mondoChickActive: this.mobBossCtrl.bosses.some((b) => b.active && b.kind === 'mondo_chick'),
      },
      nowMs,
    );
    const readyEventsCount = scheduledEvents.filter((e) => e.unlocked && e.ready).length;
    const phase7EventsKey = `ms:${meteorShowerRemainingSec}/${meteorShowerCooldownSec}|gr:${gumdropRainRemainingSec}/${gumdropRainCooldownSec}|ac:${antChallengeSnap ? `${antChallengeSnap.wave}:${antChallengeSnap.score}:${antChallengeSnap.remainingSec}:${antChallengeSnap.mobsAlive}` : 'no'}|ap:${antPassCount}|re:${readyEventsCount}`;

    const eventsKey = `${activeSproutSnap ? `${activeSproutSnap.tierId}:${activeSproutSnap.pollenRemaining}:${activeSproutSnap.remainingSec}` : 'no'}|hs:${honeystormRemainingSec}/${honeystormCooldownSec}|sb:${stickBugSnap ? `${stickBugSnap.hp}:${stickBugSnap.totalDamage}:${stickBugSnap.remainingSec}:${stickBugSnap.totemsAlive}` : `cd${stickBugCooldownSec}`}|mb:${magicBeanCount}|bl:${blenderKey}:nb:${this.nearBlender ? 1 : 0}|rc:${roboKey}|cg:${cogs}|rp:${roboPassCount}|st:${stickerBonuses.stackedCount}/${stickerBonuses.totalOwnedCount}|${windKey}|${phase7EventsKey}`;

    const debugStats = this.isDebugMode
      ? {
          fps: this.debugFps,
          frameMs: this.debugFrameMs,
          spriteCount: getCharacterSpriteCacheStats().total + this.flowerSprites.size,
          chunkCount: this.visibleChunks.length,
          beeCount: this.swarmCtrl.beeActors.length,
          mobCount: this.mobBossCtrl.mobs.filter((m) => m.hp > 0).length,
        }
      : null;
    const debugKey = debugStats
      ? `|dbg:${debugStats.fps}:${debugStats.frameMs}:${debugStats.spriteCount}:${debugStats.chunkCount}:${debugStats.mobCount}`
      : '';

    const liveFieldId = curField?.id ?? null;
    const liveStats = getPlayerStatSummary(save, this.buffs, this.elapsedSec, liveFieldId, nowMs);
    const pollenBreakdowns = {
      white: getPollenMultiplierBreakdown(save, this.buffs, 'white', this.elapsedSec, liveFieldId, nowMs),
      blue: getPollenMultiplierBreakdown(save, this.buffs, 'blue', this.elapsedSec, liveFieldId, nowMs),
      red: getPollenMultiplierBreakdown(save, this.buffs, 'red', this.elapsedSec, liveFieldId, nowMs),
    };
    const statsKey = `${liveStats.whiteMult.toFixed(2)}:${liveStats.blueMult.toFixed(2)}:${liveStats.redMult.toFixed(2)}:${liveStats.speedMult.toFixed(2)}:${liveStats.critChance.toFixed(2)}`;

    const pColor = this.backpackPollenColors;
    const hotbarKey = hotbarSlots.map((id) => `${id}:${hotbarCounts[id]}`).join(',');
    const key = `${Math.round(save.honey)}|${Math.round(save.pollen)}/${capacity}|${backpack.id}|${save.tickets}|${tool.id}|${save.guardId ?? 'noguard'}|${save.sprinklerId ?? 'none'}:${this.sprinklerCtrl.placedSprinklers.length}|${Math.round(this.mobBossCtrl.playerHp)}|${inHiveZone}|${convertRate}|${save.bees.length}/${save.hiveSlots}|${curField?.id ?? 'road'}|${mx},${my}|${this.converting}|z:${this.userZoomScale.toFixed(2)}|sb:${this.selectedBeeUid ?? ''}|${buffKey}|${bannerKey}|${bossKey}|${rogueKey}|${hotbarKey}|${nectarKey}|${plantersKey}|${eventsKey}|${statsKey}|${Math.round(pColor.white)}:${Math.round(pColor.blue)}:${Math.round(pColor.red)}${debugKey}`;
    if (key === this.lastHudKey) return;
    this.lastHudKey = key;

    this.callbacks.onHudUpdate({
      honey: save.honey,
      pollen: save.pollen,
      tickets: save.tickets,
      capacity,
      backpackId: backpack.id,
      backpackName: backpack.name,
      isBackpackFull: full,
      inHiveZone,
      convertRate,
      toolId: tool.id,
      toolName: tool.name,
      guardId: save.guardId ?? null,
      sprinklerId: save.sprinklerId,
      placedSprinklersCount: this.sprinklerCtrl.placedSprinklers.length,
      maxSprinklers: sprinkler?.maxPlaced ?? 0,
      beeCount: save.bees.length,
      hiveSlots: save.hiveSlots,
      treats: save.treats,
      playerHp: Math.round(this.mobBossCtrl.playerHp),
      playerMaxHp: this.getMaxPlayerHp(save),
      fieldId: curField?.id ?? null,
      locationName,
      fieldColorLabel,
      fieldMultLabel,
      worldMeters: { x: mx, y: my },
      playerWorldPos: { x: Math.round(this.playerX), y: Math.round(this.playerY) },
      pollenMultiplier: coeff,
      pollenByColor: {
        white: Math.round(pColor.white),
        blue: Math.round(pColor.blue),
        red: Math.round(pColor.red),
      },
      liveStats,
      pollenBreakdowns,
      buffs: activeBuffs,
      hotbarSlots,
      hotbarCounts,
      converting: this.converting,
      banner: this.activeBanner,
      zoomScale: this.userZoomScale,
      selectedBeeUid: this.selectedBeeUid,
      bossBar: nearestAliveBoss
        ? {
            kind: nearestAliveBoss.kind,
            name: BOSS_BY_ID[nearestAliveBoss.kind].name,
            hp: nearestAliveBoss.hp,
            maxHp: nearestAliveBoss.maxHp,
            level: nearestAliveBoss.level,
            color: BOSS_BY_ID[nearestAliveBoss.kind].accentColor,
            phase: nearestAliveBoss.phase,
            isRogue: (BOSS_BY_ID[nearestAliveBoss.kind].spawnMode ?? 'fixed') !== 'fixed',
          }
        : null,
      rogueHint,
      nectars,
      activePlantersCount,
      readyPlantersCount,
      nearReadyPlanter: nearReadyPlanterSnap,
      activeSprout: activeSproutSnap,
      honeystormRemainingSec,
      honeystormCooldownSec,
      stickBugChallenge: stickBugSnap,
      stickBugCooldownSec,
      magicBeanCount,
      blenderQueue,
      cogs,
      roboPassCount,
      stackedStickersCount: stickerBonuses.stackedCount,
      totalOwnedStickersCount: stickerBonuses.totalOwnedCount,
      roboChallenge: roboSnap,
      nearWindShrine: nearWindShrineSnap,
      nearBlender: this.nearBlender,
      activeFieldWinds,
      currentFieldWind,
      meteorShowerRemainingSec,
      meteorShowerCooldownSec,
      gumdropRainRemainingSec,
      gumdropRainCooldownSec,
      antChallenge: antChallengeSnap,
      antPassCount,
      readyEventsCount,
      debugStats,
    });
  }

  private render() {
    clearEntityInfoHotspots();
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const save = this.callbacks.getSaveState();
    const camX = this.cameraX;
    const camY = this.cameraY;

    ctx.save();
    ctx.fillStyle = THEME.world.backdropBg;
    ctx.fillRect(0, 0, w, h);

    if (save.screenShake !== false && this.trauma > 0.01) {
      const shake = this.trauma * this.trauma * THEME.camera.shakeMaxPx;
      ctx.translate(
        Math.round((Math.random() - 0.5) * 2 * shake),
        Math.round((Math.random() - 0.5) * 2 * shake),
      );
    }

    const zoom = this.cameraZoom;
    const viewW = w / zoom;
    const viewH = h / zoom;
    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-Math.round(camX), -Math.round(camY));

    for (let i = 0; i < this.visibleChunks.length; i++) {
      const ch = this.visibleChunks[i];
      if (ch.bgCanvas) {
        ctx.drawImage(ch.bgCanvas, ch.worldX, ch.worldY);
      }
    }

    const viewMinX = camX - 80;
    const viewMaxX = camX + viewW + 80;
    const viewMinY = camY - 80;
    const viewMaxY = camY + viewH + 80;

    if (
      HIVE_PLAZA.hiveX >= viewMinX - 450 &&
      HIVE_PLAZA.hiveX <= viewMaxX + 450 &&
      HIVE_PLAZA.hiveY >= viewMinY - 500 &&
      HIVE_PLAZA.hiveY <= viewMaxY + 1300
    ) {
      drawBssHive(
        ctx,
        save,
        this.isInHiveZone(),
        this.converting,
        this.elapsedSec,
        this.selectedBeeUid,
      );
    }

    drawWindShrine(
      ctx,
      save,
      this.nearWindShrine,
      this.elapsedSec,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
    );

    drawBlenderStation(
      ctx,
      save,
      this.nearBlender,
      this.elapsedSec,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
    );

    drawFieldGatesSignsAndLandmarks(ctx, save, viewMinX, viewMaxX, viewMinY, viewMaxY);

    drawSprinklers(
      ctx,
      this.sprinklerCtrl.placedSprinklers,
      this.sprinklerCtrl.animPhase,
      this.elapsedSec,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
    );

    drawPlanters(
      ctx,
      save.planters ?? [],
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
      this.elapsedSec,
    );

    drawActiveSprout(
      ctx,
      this.worldEventCtrl.activeSprout,
      this.elapsedSec,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
    );

    if (this.phase === 'playing') {
      drawToolZoneIndicator(ctx, save, this.playerX, this.playerY, this.lookAngle);
      drawBossTelegraphs(
        ctx,
        this.mobBossCtrl.telegraphs,
        viewMinX,
        viewMaxX,
        viewMinY,
        viewMaxY,
      );
    }

    this.boostedFieldsCache.clear();
    if (getActiveBuffStacks(this.buffs, 'field_boost', this.elapsedSec) > 0) {
      if (save.fieldBoosterFieldId) this.boostedFieldsCache.add(save.fieldBoosterFieldId);
      if (save.fieldBoosterExtraFieldId) {
        this.boostedFieldsCache.add(save.fieldBoosterExtraFieldId);
      }
    }
    const activeWinds = getActiveFieldWindsList(save, Date.now());
    for (let w = 0; w < activeWinds.length; w++) {
      this.boostedFieldsCache.add(activeWinds[w].fieldId);
    }

    drawVisibleFlowersAndPlayer({
      ctx,
      activeFlowers: this.activeFlowers,
      sprites: this.flowerSprites,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
      playerY: this.playerY,
      elapsedSec: this.elapsedSec,
      placedSprinklers: this.sprinklerCtrl.placedSprinklers,
      boostedFieldIds: this.boostedFieldsCache,
      toolHighlight: {
        active: this.phase === 'playing' && !this.converting,
        playerX: this.playerX,
        playerY: this.playerY,
        lookAngle: this.lookAngle,
        tool: getCurrentTool(save),
        backpackFull: isBackpackFull(save),
      },
      drawPlayerFn: () =>
        drawPlayer(
          ctx,
          save,
          this.buffs,
          this.playerX,
          this.playerY,
          this.playerFacing,
          this.isWalking,
          this.walkSpeedRatio,
          this.runCycle,
          this.scaleX,
          this.scaleY,
          this.backpackPulse,
          this.swingAnimTimer,
          this.swingAnimDuration,
          this.elapsedSec,
          this.backpackPollenColors,
          this.playerAltitude,
        ),
    });

    drawLockedFieldOverlays(
      ctx,
      save,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
      this.elapsedSec,
    );

    drawFieldStingers(
      ctx,
      this.mobBossCtrl.stingers,
      this.elapsedSec,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
    );
    drawMobs(ctx, this.mobBossCtrl.mobs, viewMinX, viewMaxX, viewMinY, viewMaxY);
    drawBosses(ctx, this.mobBossCtrl.bosses, viewMinX, viewMaxX, viewMinY, viewMaxY);
    drawStickBugAndTotems(
      ctx,
      this.worldEventCtrl.stickBug,
      this.worldEventCtrl.stickTotems,
      this.elapsedSec,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
    );
    drawRoboMobs(
      ctx,
      this.worldEventCtrl.roboMobs,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
      this.elapsedSec,
    );
    drawAntChallengeMobs(
      ctx,
      this.worldEventCtrl.antMobs,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
      this.elapsedSec,
    );

    for (const token of this.tokenCtrl.tokens) {
      if (
        token.x < viewMinX ||
        token.x > viewMaxX ||
        token.y < viewMinY ||
        token.y > viewMaxY
      ) {
        continue;
      }
      drawAbilityToken(ctx, token);
    }

    for (const bee of this.swarmCtrl.beeActors) {
      drawBee(ctx, bee, this.activeFlowerByKey, this.elapsedSec);
    }

    drawHiveFlowOrbs(ctx, this.hiveFlowOrbs);
    drawSwingArcs(ctx, this.swingArcs);
    drawShockwaves(ctx, this.shockwaves);
    drawLightningArcs(ctx, this.lightningArcs);
    drawButterfliesAndParticles(ctx, this.butterflies, this.particles);
    drawHoneystormSkyAndDrops(
      ctx,
      this.worldEventCtrl.honeyDrops,
      this.worldEventCtrl.honeystormRemainingSec > 0,
      this.elapsedSec,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
    );
    drawMeteorShowerDrops(
      ctx,
      this.worldEventCtrl.meteors,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
      this.elapsedSec,
    );
    drawGumdropRainDrops(
      ctx,
      this.worldEventCtrl.gumdrops,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
    );

    if (this.phase === 'playing') {
      if (isBackpackFull(save, this.buffs, this.elapsedSec) && !this.isInHiveZone()) {
        drawHiveReturnArrow(ctx, this.playerX, this.playerY, this.elapsedSec);
      }
      drawFloatingTexts(ctx, this.floatingTexts);
    }

    ctx.restore();

    if (this.worldEventCtrl.honeystormRemainingSec > 0) {
      ctx.fillStyle = THEME.effects.honeystormTint;
      ctx.fillRect(0, 0, w, h);
    }
    drawScreenHoneyOrbs(ctx, this.orbs);
    drawElectricFlash(ctx, w, h, this.electricFlash);

    ctx.restore();
  }
}
