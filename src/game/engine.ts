import {
  BEAR_BY_ID,
  BEARS,
  BEE_SPECIES,
  BOSS_BY_ID,
  BOSSES,
  BUFF_META,
  DISPENSER_BY_ID,
  DISPENSERS,
  FIELD_BY_ID,
  FIELD_GATES,
  FIELD_MOB_SPAWNS,
  FIELDS,
  HIVE_PLAZA,
  HOTBAR_ITEMS,
  MAX_BEE_LEVEL,
  MOBS,
  POLLEN_COLOR_META,
  SPRINKLER_BY_ID,
  TOKEN_META,
  WORLD_HALF_SIZE,
} from './catalog';
import {
  addColoredPollenBatch,
  addDirectHoney,
  applyBuffStack,
  claimDispenser,
  consumeHotbarItem,
  convertPollenAmount,
  createInitialActiveBuffs,
  discoverField,
  feedBeeTreats,
  getActiveBuffStacks,
  getActiveQuestTrackers,
  getActiveSynergies,
  getBackpack,
  getBearQuestView,
  getBeeFlowerColorMultiplier,
  getBeePowerMultiplier,
  getBuffHudEntries,
  getColorPollenBuffMultiplier,
  getConvertRatePerSec,
  getCritStats,
  getCurrentField,
  getCurrentSprinkler,
  getCurrentTool,
  getDispenserStatus,
  getEquipmentBonuses,
  getFieldAt,
  getGatherCoefficient,
  getNearestField,
  getSwarmAttackMultiplier,
  isBackpackFull,
  isFieldGateOpen,
  isPointInToolZone,
  pickFlowerPollenColor,
  recordQuestProgress,
  sampleFlowerSpecialType,
} from './logic';
import { soundEngine } from './audio';
import {
  drawBee,
  drawBosses,
  drawBssHive,
  drawMobs,
  drawNpcBears,
  drawPlayer,
} from './render/characters';
import {
  drawAbilityToken,
  drawButterfliesAndParticles,
  drawElectricFlash,
  drawFloatingTexts,
  drawHiveFlowOrbs,
  drawLightningArcs,
  drawScreenHoneyOrbs,
  drawShockwaves,
  drawSwingArcs,
  drawToolZoneIndicator,
} from './render/effects';
import {
  buildFlowerSpriteCache,
  drawVisibleFlowersAndPlayer,
} from './render/flowers';
import type {
  AbilityTokenEntity,
  BeeActor,
  BossEntity,
  Butterfly,
  FloatGroupKey,
  FloatingText,
  FlowerEntity,
  FlyingOrb,
  HiveFlowOrb,
  LightningArc,
  MobEntity,
  Particle,
  Shockwave,
  SwingArc,
  WorldChunk,
} from './render/types';
import {
  drawDispensers,
  drawFieldGatesSignsAndLandmarks,
  drawSprinklers,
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
  BearId,
  DispenserId,
  FieldDef,
  FieldId,
  GamePhase,
  GameSaveState,
  HotbarItemId,
  HudSnapshot,
  PlacedSprinkler,
  PollenByColor,
  ConsumableItemId,
} from './types';

function hash2D(ix: number, iy: number): number {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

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
  onOpenBearDialog?: (bearId: BearId) => void;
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
  private cameraZoom: number = THEME.camera.zoom;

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
  private backpackPulse = 0;
  private fullWarnCooldown = 0;
  private gateWarnCooldown = 0;
  private trauma = 0;
  private electricFlash = 0;
  private backpackPollenColors: PollenByColor = { white: 0, blue: 0, red: 0 };
  private prevBeeCount = 0;

  private keys = new Set<string>();

  private converting = false;
  private convertTickTimer = 0;
  private convertSoundTimer = 0;
  private convertRemainder = 0;
  private hiveFlowTimer = 0;

  private chainExplosionCooldown = 2.0;
  private stormHasteCooldown = 3.0;
  private goldenAlchemyCooldown = 5.0;

  private nextEntityId = 1;
  private chunks = new Map<string, WorldChunk>();
  private visibleChunks: WorldChunk[] = [];
  private activeFlowers: FlowerEntity[] = [];
  private activeFlowerByKey = new Map<string, FlowerEntity>();
  private harvestedCooldowns = new Map<string, HarvestCooldownEntry>();
  private lastChunkRangeKey = '';
  private pruneCooldownAccum = 0;

  private tokens: AbilityTokenEntity[] = [];
  private beeActors: BeeActor[] = [];
  private butterflies: Butterfly[] = [];

  private playerHp = 100;
  private playerInvuln = 0;

  private mobs: MobEntity[] = [];
  private bosses: BossEntity[] = [];
  private placedSprinklers: PlacedSprinkler[] = [];
  private sprinklerHarvestAccum = 0;
  private sprinklerAnimPhase = 0;
  private nearBearId: BearId | null = null;
  private nearDispenserId: DispenserId | null = null;

  private buffs: ActiveBuffs = createInitialActiveBuffs();

  private activeBanner: BannerMessage | null = null;
  private bannerTimer = 0;
  private bannerSeq = 1;
  private lastAnnouncedFieldId: FieldId | null = null;
  private fieldCheckAccum = 0;

  private flowerSprites: Map<string, HTMLCanvasElement>;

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
  private lastHudKey = '';
  private resizeObserver: ResizeObserver | null = null;
  private started = false;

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

    const save = this.callbacks.getSaveState();
    this.prevBeeCount = save.bees.length;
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
    this.initMobsAndBosses(save);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
  }

  private getMaxPlayerHp(save: GameSaveState): number {
    return 100 + getEquipmentBonuses(save).maxHpBonus;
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
              } else {
                f.pollen = 0;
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
        let pollen = maxPollen;
        let regrowTimer = 0;
        const regrowDuration =
          specialType === 'golden' ? 6.8 : specialType === 'normal' ? 4.2 : 5.2;

        if (hc) {
          if (this.elapsedSec >= hc.until) {
            this.harvestedCooldowns.delete(fKey);
          } else {
            pollen = 0;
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
          pollenColor,
          x: fx,
          y: fy,
          pollen,
          maxPollen,
          pollenScale,
          specialType,
          regrowTimer,
          regrowDuration,
          spriteKey,
          wiltedKey,
          drawSize: baseDraw,
          bounce: 0,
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

  private markFlowerHarvested(f: FlowerEntity, regrowDur: number) {
    f.pollen = 0;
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
    this.update(dt);
    this.render();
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
    if (isDown) {
      this.steerTowardClientPoint(clientX, clientY);
    }
  }

  public handlePointerDown(clientX: number, clientY: number) {
    if (this.phase !== 'playing') return;
    const rect = this.canvas.getBoundingClientRect();
    const wx = (clientX - rect.left) / this.cameraZoom + this.cameraX;
    const wy = (clientY - rect.top) / this.cameraZoom + this.cameraY;

    for (const bear of BEARS) {
      if (
        Math.hypot(wx - bear.x, wy - bear.y) <= 44 &&
        Math.hypot(this.playerX - bear.x, this.playerY - bear.y) <= 170
      ) {
        this.pointerTargetActive = false;
        this.callbacks.onOpenBearDialog?.(bear.id);
        return;
      }
    }

    for (const disp of DISPENSERS) {
      if (
        Math.hypot(wx - disp.x, wy - disp.y) <= 42 &&
        Math.hypot(this.playerX - disp.x, this.playerY - disp.y) <= 130
      ) {
        this.pointerTargetActive = false;
        this.claimDispenserById(disp.id);
        return;
      }
    }

    this.targetWorldX = wx;
    this.targetWorldY = wy;
    this.pointerTargetActive = true;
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
    this.playerHp = this.getMaxPlayerHp(save);
    this.backpackPollenColors =
      save.pollen > 0 ? { white: save.pollen, blue: 0, red: 0 } : { white: 0, blue: 0, red: 0 };
    this.placedSprinklers = [];
    this.cameraX = this.playerX - (this.width / this.cameraZoom) * 0.5;
    this.cameraY = this.playerY - (this.height / this.cameraZoom) * 0.5;
    this.lastAnnouncedFieldId = save.fieldId;

    this.tokens = [];
    this.chunks.clear();
    this.harvestedCooldowns.clear();
    this.syncVisibleChunks(true);
    this.seedViewportAmbient();
    this.initMobsAndBosses(save);
    this.syncBees(save);
    for (let i = 0; i < this.beeActors.length; i++) {
      const b = this.beeActors[i];
      const ang = (i / Math.max(1, this.beeActors.length)) * Math.PI * 2;
      b.x = this.playerX + Math.cos(ang) * 44;
      b.y = this.playerY - 22 + Math.sin(ang) * 28;
      b.targetFlowerKey = null;
      b.state = 'patrol';
    }
    this.emitHudSnapshot();
  }

  private initMobsAndBosses(save: GameSaveState) {
    this.mobs = FIELD_MOB_SPAWNS.map((sp) => {
      const f = FIELD_BY_ID[sp.fieldId];
      const def = MOBS[sp.kind];
      const x = f.cx + sp.offsetX;
      const y = f.cy + sp.offsetY;
      return {
        id: sp.id,
        kind: sp.kind,
        fieldId: sp.fieldId,
        homeX: x,
        homeY: y,
        x,
        y,
        hp: def.maxHp,
        maxHp: def.maxHp,
        attackTimer: 0,
        respawnTimer: 0,
        hitFlash: 0,
        bobPhase: Math.random() * Math.PI * 2,
      };
    });

    this.bosses = BOSSES.map((b) => {
      const level = 1 + (save.stats.bossesByKind?.[b.kind] ?? 0);
      const maxHp = Math.round(b.baseHp * Math.pow(1.45, level - 1));
      return {
        kind: b.kind,
        homeX: b.x,
        homeY: b.y,
        x: b.x,
        y: b.y,
        hp: maxHp,
        maxHp,
        level,
        attackTimer: 0,
        respawnTimer: 0,
        hitFlash: 0,
        bobPhase: Math.random() * Math.PI * 2,
      };
    });
  }

  private getFieldBoostMultiplier(save: GameSaveState, fieldId: FieldId): number {
    if (
      save.fieldBoosterFieldId === fieldId &&
      getActiveBuffStacks(this.buffs, 'field_boost', this.elapsedSec) > 0
    ) {
      return 2.0;
    }
    return 1.0;
  }

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, rect.width || window.innerWidth);
    this.height = Math.max(320, rect.height || window.innerHeight);
    this.canvas.width = Math.round(this.width);
    this.canvas.height = Math.round(this.height);
    this.cameraZoom = getResponsiveCameraZoom(this.width);

    this.cameraX = this.playerX - (this.width / this.cameraZoom) * 0.5;
    this.cameraY = this.playerY - (this.height / this.cameraZoom) * 0.5;
    this.syncVisibleChunks(true);

    if (this.phase === 'paused') {
      this.render();
    }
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
    const limit = WORLD_HALF_SIZE - 56;
    this.playerX = Math.max(-limit, Math.min(limit, this.playerX));
    this.playerY = Math.max(-limit, Math.min(limit, this.playerY));

    const pad = 22;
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
    const backpackFull = isBackpackFull(save);
    const activeTool = getCurrentTool(save);

    if (
      this.beeActors.length !== save.bees.length ||
      this.beeActors.some((b, i) => b.uid !== save.bees[i]?.uid)
    ) {
      this.syncBees(save);
    }

    const hasteStacks = getActiveBuffStacks(this.buffs, 'haste', this.elapsedSec);
    const giftedHasty = save.bees.some((b) => b.gifted && b.speciesId === 'hasty');
    const gearSpeedMult = 1 + getEquipmentBonuses(save).speedBonus;
    const speedFactor = (1 + hasteStacks * 0.1) * (giftedHasty ? 1.15 : 1.0) * gearSpeedMult;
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
        const speedPx = 370 * speedFactor;
        this.playerX += nx * speedPx * dt;
        this.playerY += ny * speedPx * dt;
        this.lastMoveDirX = nx;
        this.lastMoveDirY = ny;
        this.lookAngle = Math.atan2(ny, nx);
        if (dxDir !== 0) this.playerFacing = dxDir > 0 ? 1 : -1;
        this.isWalking = true;
        this.walkSpeedRatio = 1;
      } else if (this.pointerTargetActive) {
        const diffX = this.targetWorldX - this.playerX;
        const diffY = this.targetWorldY - this.playerY;
        const distPx = Math.hypot(diffX, diffY);
        if (distPx <= 8) {
          this.pointerTargetActive = false;
          this.isWalking = false;
          this.walkSpeedRatio = 0;
        } else {
          const stepPx = Math.min(distPx, 355 * speedFactor * dt);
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
        this.convertRemainder = 0;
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
          this.showBanner(
            curField.name,
            `${curField.colorLabel} · ×${curField.pollenMult.toFixed(1)} пыльцы`,
            curField.accentColor,
            2.0,
          );
        } else if (!curField) {
          this.lastAnnouncedFieldId = null;
        }
      }
    } else if (this.phase === 'title') {
      this.playerX = Math.sin(this.elapsedSec * 0.35) * 90;
      this.playerY = 340 + Math.cos(this.elapsedSec * 0.45) * 48;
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
      if (f.pollen <= 0 && f.regrowTimer > 0) {
        let regrowBoost = 1;
        for (let sIdx = 0; sIdx < this.placedSprinklers.length; sIdx++) {
          const sp = this.placedSprinklers[sIdx];
          if (sp.fieldId !== f.fieldId) continue;
          const sDef = SPRINKLER_BY_ID[sp.sprinklerId];
          if (sDef && Math.hypot(f.x - sp.x, f.y - sp.y) <= sDef.radius) {
            regrowBoost = Math.max(regrowBoost, sDef.regrowBoost);
          }
        }
        f.regrowTimer -= dt * regrowBoost;
        if (f.regrowTimer <= 0) {
          f.regrowTimer = 0;
          this.harvestedCooldowns.delete(f.key);
          const field = FIELDS.find((fld) => fld.id === f.fieldId) ?? FIELDS[0];
          f.maxPollen = Math.max(
            4,
            Math.round(9 * curCoeff * field.pollenMult * f.pollenScale),
          );
          f.pollen = f.maxPollen;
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

      let hasEnemyTarget = false;
      const hitEnemyRange = gatherRange * 1.25;
      for (const m of this.mobs) {
        if (m.hp > 0 && Math.hypot(m.x - originX, m.y - originY) <= hitEnemyRange) {
          hasEnemyTarget = true;
          break;
        }
      }
      if (!hasEnemyTarget) {
        for (const b of this.bosses) {
          if (b.hp > 0 && Math.hypot(b.x - originX, b.y - originY) <= hitEnemyRange + 16) {
            hasEnemyTarget = true;
            break;
          }
        }
      }

      if (hasFlowerTarget && backpackFull && !hasEnemyTarget) {
        this.notifyBackpackFull();
      } else if (hasFlowerTarget || hasEnemyTarget) {
        this.triggerNetSwing();
      }
    }

    if (this.phase === 'playing') {
      const tokenMagnetRange = 88;
      const tokenMagnetSpeed = 210;
      for (let i = this.tokens.length - 1; i >= 0; i--) {
        const token = this.tokens[i];
        token.life -= dt;
        token.pulse += dt * 5;
        const dx = this.playerX - token.x;
        const dy = this.playerY - token.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 44 && dist <= tokenMagnetRange) {
          const pull = Math.min(dist, tokenMagnetSpeed * dt);
          token.x += (dx / dist) * pull;
          token.y += (dy / dist) * pull;
        }
        if (dist <= 46) {
          this.activateAbilityToken(token);
          this.tokens.splice(i, 1);
          continue;
        }
        if (token.life <= 0) {
          this.tokens.splice(i, 1);
        }
      }

      let closestBear: BearId | null = null;
      let closestBearDist = 96;
      for (const bear of BEARS) {
        const d = Math.hypot(this.playerX - bear.x, this.playerY - bear.y);
        if (d <= closestBearDist) {
          closestBearDist = d;
          closestBear = bear.id;
        }
      }
      this.nearBearId = closestBear;

      let closestDisp: DispenserId | null = null;
      let closestDispDist = 68;
      for (const disp of DISPENSERS) {
        const d = Math.hypot(this.playerX - disp.x, this.playerY - disp.y);
        if (d <= closestDispDist) {
          closestDispDist = d;
          closestDisp = disp.id;
        }
      }
      this.nearDispenserId = closestDisp;

      this.updateMobsAndBosses(dt, save);
      this.updateSprinklers(dt, save, backpackFull);
    }

    const activeField = getFieldAt(this.playerX, this.playerY) ?? getCurrentField(save);
    this.updateBees(dt, save, activeField, 1 + hasteStacks * 0.15, backpackFull);

    if (this.phase === 'playing' && this.converting) {
      if (!this.isInHiveZone() || save.pollen <= 0) {
        this.converting = false;
        this.convertRemainder = 0;
      } else {
        const ratePerSec = getConvertRatePerSec(save, this.buffs, this.elapsedSec);
        this.convertRemainder += ratePerSec * dt;
        this.hiveFlowTimer -= dt;
        this.convertSoundTimer -= dt;
        this.convertTickTimer -= dt;

        if (this.hiveFlowTimer <= 0 && save.pollen > 0) {
          this.hiveFlowTimer = 0.08;
          this.spawnHiveFlowOrb(this.playerX - 10 * this.playerFacing, this.playerY - 22);
        }

        if (this.convertTickTimer <= 0 && this.convertRemainder >= 1) {
          this.convertTickTimer = 0.11;
          const batch = this.convertRemainder;
          this.convertRemainder = 0;
          let gained = 0;
          let finished = false;
          let prevPollenSnap = save.pollen;
          let nextPollenSnap = save.pollen;
          this.callbacks.setSaveState((prev) => {
            if (prev.pollen <= 0) {
              finished = true;
              return prev;
            }
            prevPollenSnap = prev.pollen;
            const res = convertPollenAmount(prev, batch, this.buffs, this.elapsedSec);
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
              this.convertSoundTimer = 0.12;
              soundEngine.playConvertTick();
            }
            this.spawnHoneyOrbToCounter(
              HIVE_PLAZA.hiveX + (Math.random() - 0.5) * 48,
              HIVE_PLAZA.hiveY - 36,
            );
            this.spawnRoutineGroupedText(
              this.playerX - 8,
              this.playerY - 72,
              gained,
              'honey',
              '#F59E0B',
            );
          }
          if (finished) {
            this.converting = false;
            this.convertRemainder = 0;
            soundEngine.playSellHoney();
          }
        }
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
    const full = isBackpackFull(state);

    const hasteStacks = getActiveBuffStacks(this.buffs, 'haste', this.elapsedSec);
    const hasteSwingMult = 1 + hasteStacks * 0.08;
    const { critChance, critMultiplier } = getCritStats(
      this.buffs,
      state.bees,
      this.elapsedSec,
    );

    this.swingCooldown = tool.cooldown / hasteSwingMult;
    this.swingAnimDuration = Math.min(0.24, tool.cooldown * 0.72);
    this.swingAnimTimer = this.swingAnimDuration;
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
    const swingPower = tool.power * coeff * activeField.pollenMult;
    const didCrit = Math.random() < critChance;
    const critMult = didCrit ? critMultiplier : 1;

    let hitFlowers = 0;
    const gatheredByColor: PollenByColor = { white: 0, blue: 0, red: 0 };
    let directHoneyBonus = 0;
    let hitGolden = false;
    let hitBuffFlower = false;

    if (!full) {
      this.forEachFlowerInBox(
        originX - tool.range,
        originX + tool.range,
        originY - tool.range,
        originY + tool.range,
        (f) => {
          if (f.pollen <= 0.5 || !this.isFlowerAccessible(f, state)) return true;
          if (isPointInToolZone(originX, originY, this.lookAngle, tool, f.x, f.y)) {
            hitFlowers += 1;
            const colorBuff = getColorPollenBuffMultiplier(
              this.buffs,
              f.pollenColor,
              this.elapsedSec,
              state,
            );
            const fieldBoost = this.getFieldBoostMultiplier(state, f.fieldId);
            const take = Math.min(
              f.pollen,
              swingPower * colorBuff * fieldBoost * critMult,
            );
            f.pollen -= take;
            f.bounce = 1.0;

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
    } else {
      this.notifyBackpackFull();
    }

    let hitEnemy = false;
    const attackMult = getSwarmAttackMultiplier(this.buffs, state.bees, this.elapsedSec, state);
    const swingDmg = Math.max(12, swingPower * 0.52 * critMult * attackMult);
    for (const mob of this.mobs) {
      if (
        mob.hp > 0 &&
        Math.hypot(mob.x - originX, mob.y - originY) <= tool.range * 1.25
      ) {
        hitEnemy = true;
        this.damageMob(mob, swingDmg);
      }
    }
    for (const boss of this.bosses) {
      if (
        boss.hp > 0 &&
        Math.hypot(boss.x - originX, boss.y - originY) <= tool.range * 1.35 + 16
      ) {
        hitEnemy = true;
        this.damageBoss(boss, swingDmg);
      }
    }

    let grabbedToken = false;
    for (let i = this.tokens.length - 1; i >= 0; i--) {
      const t = this.tokens[i];
      if (Math.hypot(t.x - originX, t.y - originY) <= tool.range * 1.05) {
        this.activateAbilityToken(t);
        this.tokens.splice(i, 1);
        grabbedToken = true;
      }
    }

    const totalGathered =
      gatheredByColor.white + gatheredByColor.blue + gatheredByColor.red;

    if (hitFlowers > 0 || grabbedToken || hitEnemy) {
      if (hitBuffFlower) {
        this.grantFlowerBuff();
      }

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

      if (totalGathered > 0 || directHoneyBonus > 0) {
        let addedByColor: PollenByColor = { white: 0, blue: 0, red: 0 };
        let actualAdded = 0;
        let becameFull = false;
        this.callbacks.setSaveState((prev) => {
          let next = prev;
          if (totalGathered > 0) {
            const res = addColoredPollenBatch(next, gatheredByColor);
            actualAdded = res.added;
            addedByColor = res.addedByColor;
            becameFull = res.isFull;
            next = recordQuestProgress(res.state, {
              fieldId: activeField.id,
              pollenByColor: res.addedByColor,
            });
          }
          if (directHoneyBonus > 0) {
            next = addDirectHoney(next, directHoneyBonus);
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

  private updateMobsAndBosses(dt: number, save: GameSaveState) {
    const maxHp = this.getMaxPlayerHp(save);
    this.playerInvuln = Math.max(0, this.playerInvuln - dt);
    if (this.playerInvuln <= 0 && this.playerHp < maxHp) {
      this.playerHp = Math.min(maxHp, this.playerHp + 4.5 * dt);
    }

    for (const mob of this.mobs) {
      mob.bobPhase += dt * 4.5;
      mob.hitFlash = Math.max(0, mob.hitFlash - dt);
      mob.attackTimer = Math.max(0, mob.attackTimer - dt);

      const def = MOBS[mob.kind];
      if (mob.hp <= 0) {
        mob.respawnTimer -= dt;
        if (mob.respawnTimer <= 0) {
          mob.hp = def.maxHp;
          mob.maxHp = def.maxHp;
          mob.x = mob.homeX;
          mob.y = mob.homeY;
        }
        continue;
      }

      const field = FIELD_BY_ID[mob.fieldId];
      if (!isFieldGateOpen(save, field.requiredBees)) continue;

      const dx = this.playerX - mob.x;
      const dy = this.playerY - mob.y;
      const dist = Math.hypot(dx, dy);
      const playerNearField =
        Math.abs(this.playerX - field.cx) <= field.halfW + 90 &&
        Math.abs(this.playerY - field.cy) <= field.halfH + 90;

      if (playerNearField && dist <= def.aggroRadius) {
        if (dist > 22) {
          const step = Math.min(dist, def.speed * dt);
          mob.x += (dx / dist) * step;
          mob.y += (dy / dist) * step;
          mob.x = Math.max(
            field.cx - field.halfW - 40,
            Math.min(field.cx + field.halfW + 40, mob.x),
          );
          mob.y = Math.max(
            field.cy - field.halfH - 40,
            Math.min(field.cy + field.halfH + 40, mob.y),
          );
        }
        if (dist <= 30 && mob.attackTimer <= 0) {
          mob.attackTimer = def.attackCooldown;
          this.damagePlayer(def.damage, def.name);
        }
      } else {
        const patrolX = mob.homeX + Math.cos(this.elapsedSec * 0.9 + mob.bobPhase * 0.2) * 34;
        const patrolY = mob.homeY + Math.sin(this.elapsedSec * 0.8 + mob.bobPhase * 0.2) * 26;
        const pdx = patrolX - mob.x;
        const pdy = patrolY - mob.y;
        const pDist = Math.hypot(pdx, pdy);
        if (pDist > 2) {
          const step = Math.min(pDist, def.speed * 0.45 * dt);
          mob.x += (pdx / pDist) * step;
          mob.y += (pdy / pDist) * step;
        }
      }
    }

    for (const boss of this.bosses) {
      boss.bobPhase += dt * 2.6;
      boss.hitFlash = Math.max(0, boss.hitFlash - dt);
      boss.attackTimer = Math.max(0, boss.attackTimer - dt);

      const def = BOSS_BY_ID[boss.kind];
      if (boss.hp <= 0) {
        boss.respawnTimer -= dt;
        if (boss.respawnTimer <= 0) {
          const lvl = 1 + (save.stats.bossesByKind?.[boss.kind] ?? 0);
          boss.level = lvl;
          boss.maxHp = Math.round(def.baseHp * Math.pow(1.45, lvl - 1));
          boss.hp = boss.maxHp;
          boss.x = boss.homeX;
          boss.y = boss.homeY;
        }
        continue;
      }

      const dx = this.playerX - boss.x;
      const dy = this.playerY - boss.y;
      const dist = Math.hypot(dx, dy);
      const fromHome = Math.hypot(this.playerX - boss.homeX, this.playerY - boss.homeY);

      if (dist <= def.aggroRadius && fromHome <= 440) {
        if (dist > 34) {
          const step = Math.min(dist, def.speed * dt);
          boss.x += (dx / dist) * step;
          boss.y += (dy / dist) * step;
        }
        if (dist <= 44 && boss.attackTimer <= 0) {
          boss.attackTimer = def.attackCooldown;
          this.damagePlayer(def.damage, def.name);
        }
      } else {
        const hdx = boss.homeX - boss.x;
        const hdy = boss.homeY - boss.y;
        const hDist = Math.hypot(hdx, hdy);
        if (hDist > 4) {
          const step = Math.min(hDist, def.speed * 0.7 * dt);
          boss.x += (hdx / hDist) * step;
          boss.y += (hdy / hDist) * step;
        }
      }
    }
  }

  private damagePlayer(dmg: number, attackerName: string) {
    if (this.playerInvuln > 0 || this.phase !== 'playing') return;
    const save = this.callbacks.getSaveState();
    const bonuses = getEquipmentBonuses(save);
    const mitigated = Math.max(1, Math.round(dmg * (1 - bonuses.defenseBonus)));
    this.playerHp = Math.max(0, this.playerHp - mitigated);
    this.playerInvuln = 0.75;
    this.trauma = Math.min(1, this.trauma + 0.22);
    soundEngine.playHurt();
    this.spawnCritText(this.playerX, this.playerY - 76, `-${mitigated} HP`, '#F87171');
    this.spawnParticles(this.playerX, this.playerY - 12, '#EF4444', 5, 130);

    if (this.playerHp <= 0) {
      this.playerHp = this.getMaxPlayerHp(save);
      this.playerX = 0;
      this.playerY = HIVE_PLAZA.padY + 24;
      this.pointerTargetActive = false;
      this.converting = false;
      this.backpackPollenColors = { white: 0, blue: 0, red: 0 };
      this.callbacks.setSaveState((prev) => ({ ...prev, pollen: 0 }));
      this.showBanner(
        `Вас одолел: ${attackerName}!`,
        'Пыльца из рюкзака потеряна, вы возвращены к улью',
        '#EF4444',
        3.0,
      );
    }
  }

  private damageMob(mob: MobEntity, dmg: number) {
    if (mob.hp <= 0) return;
    const def = MOBS[mob.kind];
    mob.hp = Math.max(0, mob.hp - dmg);
    mob.hitFlash = 0.16;
    if (mob.hp > 0) soundEngine.playHit();
    this.spawnParticles(mob.x, mob.y - 10, def.accentColor, 3, 110);

    if (mob.hp <= 0) {
      mob.respawnTimer = def.respawnSec;
      const gotTicket = Math.random() < def.ticketChance ? 1 : 0;
      const gotBerry = def.berryDrop && Math.random() < 0.45 ? def.berryDrop : null;
      this.spawnShockwave(mob.x, mob.y, 70, def.bodyColor);
      this.spawnParticles(mob.x, mob.y - 10, '#FBBF24', 8, 150);
      this.spawnHoneyOrbToCounter(mob.x, mob.y - 12);

      this.callbacks.setSaveState((prev) => {
        let next = addDirectHoney(prev, def.rewardHoney);
        const nextItems = { ...next.items };
        if (gotBerry) {
          nextItems[gotBerry] = (nextItems[gotBerry] ?? 0) + 1;
        }
        next = {
          ...next,
          treats: next.treats + def.rewardTreats,
          tickets: next.tickets + gotTicket,
          items: nextItems,
          stats: {
            ...next.stats,
            mobsDefeated: (next.stats.mobsDefeated ?? 0) + 1,
            mobsByKind: {
              ...(next.stats.mobsByKind ?? {}),
              [mob.kind]: ((next.stats.mobsByKind ?? {})[mob.kind] ?? 0) + 1,
            },
          },
        };
        return recordQuestProgress(next, { mobKind: mob.kind });
      });

      soundEngine.playSuccess();
      const extraParts = [
        `+${def.rewardHoney} мёда`,
        `+${def.rewardTreats} угощ.`,
        gotTicket > 0 ? '+1 билет' : null,
      ]
        .filter(Boolean)
        .join(' · ');
      this.spawnCritText(mob.x, mob.y - 36, `${def.name}: победа!`, '#FDE047');
      this.showBanner(`${def.name} побеждён!`, extraParts, '#86EFAC', 2.0);
    }
  }

  private damageBoss(boss: BossEntity, dmg: number) {
    if (boss.hp <= 0) return;
    const def = BOSS_BY_ID[boss.kind];
    boss.hp = Math.max(0, boss.hp - dmg);
    boss.hitFlash = 0.18;
    if (boss.hp > 0) soundEngine.playHit();
    this.spawnParticles(boss.x, boss.y - 18, def.accentColor, 4, 130);

    if (boss.hp <= 0) {
      boss.respawnTimer = def.respawnSec;
      const scale = Math.pow(1.35, boss.level - 1);
      const rewardHoney = Math.round(def.rewardHoney * scale);
      const rewardTreats = Math.round(def.rewardTreats * scale);
      const rewardTickets = def.rewardTickets + Math.floor((boss.level - 1) * 1.5);
      this.trauma = Math.min(1, this.trauma + 0.32);
      this.spawnShockwave(boss.x, boss.y - 16, 210, def.accentColor);
      this.spawnParticles(boss.x, boss.y - 20, '#FBBF24', 14, 210);
      for (let i = 0; i < 6; i++) {
        this.spawnHoneyOrbToCounter(
          boss.x + (Math.random() - 0.5) * 44,
          boss.y - 24,
        );
      }

      this.callbacks.setSaveState((prev) => {
        const withHoney = addDirectHoney(prev, rewardHoney);
        const next: GameSaveState = {
          ...withHoney,
          treats: withHoney.treats + rewardTreats,
          tickets: withHoney.tickets + rewardTickets,
          stats: {
            ...withHoney.stats,
            bearBossDefeats: (withHoney.stats.bearBossDefeats ?? 0) + 1,
            bossesDefeated: (withHoney.stats.bossesDefeated ?? 0) + 1,
            bossesByKind: {
              ...(withHoney.stats.bossesByKind ?? {}),
              [boss.kind]: ((withHoney.stats.bossesByKind ?? {})[boss.kind] ?? 0) + 1,
            },
          },
        };
        return recordQuestProgress(next, { bossKind: boss.kind });
      });

      soundEngine.playQuestComplete();
      this.showBanner(
        `${def.name} (Ур. ${boss.level}) побеждён!`,
        `+${rewardHoney} мёда · +${rewardTreats} угощ. · +${rewardTickets} билетов`,
        def.accentColor,
        3.2,
      );
    }
  }

  public placeSprinkler() {
    if (this.phase !== 'playing') return;
    const save = this.callbacks.getSaveState();
    const def = getCurrentSprinkler(save);
    if (!def) {
      this.showBanner(
        'Нет спринклера!',
        'Купите Спринклер в Магазине',
        '#38BDF8',
        2.1,
      );
      return;
    }
    const field = getFieldAt(this.playerX, this.playerY);
    if (!field) {
      this.showBanner(
        'Встаньте на поле!',
        'Спринклер устанавливается только на цветочном поле',
        '#FBBF24',
        2.0,
      );
      return;
    }
    if (!isFieldGateOpen(save, field.requiredBees)) return;

    const existingNearIdx = this.placedSprinklers.findIndex(
      (s) => Math.hypot(s.x - this.playerX, s.y - this.playerY) <= 44,
    );
    if (existingNearIdx >= 0) {
      this.placedSprinklers.splice(existingNearIdx, 1);
    } else if (this.placedSprinklers.length >= def.maxPlaced) {
      this.placedSprinklers.shift();
    }

    this.placedSprinklers.push({
      id: `sp-${Date.now()}-${Math.random()}`,
      sprinklerId: def.id,
      fieldId: field.id,
      x: this.playerX,
      y: this.playerY,
    });
    this.spawnShockwave(this.playerX, this.playerY, def.radius * 0.65, def.accentColor);
    this.spawnParticles(this.playerX, this.playerY, def.accentColor, 8, 120);
    soundEngine.playSprinklerPlace();
    this.showBanner(
      `${def.name} установлен!`,
      `${this.placedSprinklers.length}/${def.maxPlaced} на полях`,
      def.accentColor,
      1.8,
    );
    this.emitHudSnapshot();
  }

  private updateSprinklers(dt: number, save: GameSaveState, backpackFull: boolean) {
    if (this.placedSprinklers.length === 0) return;
    this.sprinklerAnimPhase += dt * 4.2;
    this.sprinklerHarvestAccum += dt;
    if (this.sprinklerHarvestAccum < 0.5) return;
    const stepSec = this.sprinklerHarvestAccum;
    this.sprinklerHarvestAccum = 0;

    if (backpackFull) return;

    const coeff = getGatherCoefficient(save);
    for (const sp of this.placedSprinklers) {
      const def = SPRINKLER_BY_ID[sp.sprinklerId];
      const field = FIELD_BY_ID[sp.fieldId];
      if (!def || !field) continue;

      const batch: PollenByColor = { white: 0, blue: 0, red: 0 };
      const r = def.radius;
      const rSq = r * r;
      let hits = 0;
      const fieldBoost = this.getFieldBoostMultiplier(save, field.id);

      this.forEachFlowerInBox(sp.x - r, sp.x + r, sp.y - r, sp.y + r, (f) => {
        if (f.pollen <= 0.5 || hits >= 6 || !this.isFlowerAccessible(f, save)) {
          return true;
        }
        const dx = f.x - sp.x;
        const dy = f.y - sp.y;
        if (dx * dx + dy * dy <= rSq) {
          const colorBuff = getColorPollenBuffMultiplier(
            this.buffs,
            f.pollenColor,
            this.elapsedSec,
            save,
          );
          const want =
            def.powerPerSec *
            stepSec *
            0.35 *
            coeff *
            field.pollenMult *
            colorBuff *
            fieldBoost;
          const take = Math.min(f.pollen, want);
          f.pollen -= take;
          f.bounce = 0.75;
          if (f.pollen <= 0.5) {
            this.markFlowerHarvested(f, f.regrowDuration);
          }
          batch[f.pollenColor] += take;
          hits++;
        }
        return true;
      });

      const total = batch.white + batch.blue + batch.red;
      if (total > 0) {
        let addedByColor: PollenByColor = { white: 0, blue: 0, red: 0 };
        let added = 0;
        this.callbacks.setSaveState((prev) => {
          const res = addColoredPollenBatch(prev, batch);
          added = res.added;
          addedByColor = res.addedByColor;
          return recordQuestProgress(res.state, {
            fieldId: field.id,
            pollenByColor: res.addedByColor,
          });
        });
        if (added > 0) {
          this.addBackpackColors(addedByColor);
          this.spawnParticles(sp.x, sp.y - 6, def.accentColor, 2, 70);
          this.emitColoredPollenNumbers(addedByColor, sp.x, sp.y - 26);
        }
      }
    }
  }

  public claimDispenserById(dispenserId: DispenserId) {
    const def = DISPENSER_BY_ID[dispenserId];
    if (!def) return;
    let outcome: ReturnType<typeof claimDispenser> | null = null;
    this.callbacks.setSaveState((prev) => {
      const res = claimDispenser(prev, dispenserId, Date.now());
      outcome = res;
      return res.state;
    });

    const res = outcome as ReturnType<typeof claimDispenser> | null;
    if (!res) return;

    if (!res.ok) {
      const mins = Math.ceil(res.remainingSec / 60);
      this.showBanner(
        `${def.name} заряжается`,
        `Подождите ещё ${mins} мин.`,
        '#FBBF24',
        2.0,
      );
      return;
    }

    if (res.boostedFieldId) {
      this.buffs = applyBuffStack(this.buffs, 'field_boost', this.elapsedSec);
    }
    if (res.grantHaste) {
      this.buffs = applyBuffStack(this.buffs, 'haste', this.elapsedSec);
      this.buffs = applyBuffStack(this.buffs, 'haste', this.elapsedSec);
    }

    this.spawnParticles(def.x, def.y - 16, def.accentColor, 10, 150);
    soundEngine.playSuccess();
    this.showBanner(`${def.name}!`, res.rewardText, def.accentColor, 2.8);
    this.emitHudSnapshot();
  }

  public interactNearby() {
    if (this.phase !== 'playing') return;
    if (this.nearBearId) {
      this.callbacks.onOpenBearDialog?.(this.nearBearId);
      return;
    }
    if (this.nearDispenserId) {
      this.claimDispenserById(this.nearDispenserId);
      return;
    }
    if (this.isInHiveZone()) {
      this.startConversion();
    }
  }

  public useHotbarSlot(slot: number) {
    if (this.phase !== 'playing') return;
    if (slot === 1) {
      this.placeSprinkler();
      return;
    }
    if (slot === 2) {
      const save = this.callbacks.getSaveState();
      if (save.treats <= 0) {
        this.showBanner('Нет угощений!', 'Купите угощения в Магазине', '#FBBF24', 1.8);
        return;
      }
      const targetBee = [...save.bees]
        .filter((b) => b.level < MAX_BEE_LEVEL)
        .sort((a, b) => a.level - b.level)[0];
      if (!targetBee) {
        this.showBanner('Все пчёлы 25 ур.!', 'Максимальный уровень роя', '#86EFAC', 1.8);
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

    const consumableMap: ConsumableItemId[] = [
      'strawberry',
      'blueberry',
      'pineapple',
      'sunflower_seed',
      'stinger',
    ];
    const itemId = consumableMap[slot - 3];
    if (!itemId) return;

    let result: ReturnType<typeof consumeHotbarItem> | null = null;
    this.callbacks.setSaveState((prev) => {
      const res = consumeHotbarItem(prev, itemId);
      result = res;
      return res.state;
    });

    const res = result as ReturnType<typeof consumeHotbarItem> | null;
    if (!res || !res.ok) {
      const meta = HOTBAR_ITEMS.find((h) => h.id === itemId);
      this.showBanner(
        `Закончились: ${meta?.name ?? itemId}`,
        'Купите за билеты в Магазине',
        '#FBBF24',
        1.8,
      );
      return;
    }

    this.buffs = applyBuffStack(this.buffs, res.buffId, this.elapsedSec);
    if (res.healHp > 0) {
      const maxHp = this.getMaxPlayerHp(this.callbacks.getSaveState());
      this.playerHp = Math.min(maxHp, this.playerHp + res.healHp);
    }
    const bMeta = BUFF_META[res.buffId];
    soundEngine.playAbility('buff');
    this.spawnParticles(this.playerX, this.playerY - 12, bMeta.color, 8, 140);
    this.showBanner(`${bMeta.label}!`, bMeta.shortDesc, bMeta.color, 2.2);
    this.emitHudSnapshot();
  }

  private grantFlowerBuff() {
    const roll = Math.random();
    if (roll < 0.28) {
      this.buffs = applyBuffStack(this.buffs, 'haste', this.elapsedSec);
      this.showBanner('Ускорение!', '+10% скорости за стак', TOKEN_META.haste.color, 1.8);
    } else if (roll < 0.54) {
      this.buffs = applyBuffStack(this.buffs, 'honey_mark', this.elapsedSec);
      this.showBanner('Медовая метка!', '+35% конвертации у улья', TOKEN_META.honey_mark.color, 1.8);
    } else if (roll < 0.8) {
      this.buffs = applyBuffStack(this.buffs, 'pollen_mark', this.elapsedSec);
      this.showBanner('Метка пыльцы!', '+30% пыльцы с цветов', TOKEN_META.pollen_mark.color, 1.8);
    } else {
      this.buffs = applyBuffStack(this.buffs, 'focus', this.elapsedSec);
      this.showBanner('Фокус!', '+5% шанса крита за стак', TOKEN_META.focus.color, 1.8);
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
    this.converting = true;
    this.convertTickTimer = 0;
    this.hiveFlowTimer = 0;
  }

  public syncBees(state: GameSaveState) {
    const newCount = state.bees.length;
    if (newCount > this.prevBeeCount) {
      const unlockedGate = FIELD_GATES.find(
        (g) => this.prevBeeCount < g && newCount >= g,
      );
      if (unlockedGate) {
        soundEngine.playGateOpen();
        this.showBanner(
          `Открыты ворота ${unlockedGate} пчёл!`,
          'Новые поля доступны на карте',
          '#86EFAC',
          2.6,
        );
      }
    }
    this.prevBeeCount = newCount;

    const existingMap = new Map(this.beeActors.map((b) => [b.uid, b]));
    const nextActors: BeeActor[] = state.bees.map((owned, idx) => {
      const existing = existingMap.get(owned.uid);
      if (existing) {
        existing.speciesId = owned.speciesId;
        existing.level = owned.level;
        existing.gifted = owned.gifted;
        return existing;
      }
      const angle = (idx / Math.max(1, state.bees.length)) * Math.PI * 2;
      return {
        uid: owned.uid,
        speciesId: owned.speciesId,
        level: owned.level,
        gifted: owned.gifted,
        x: this.playerX - 24 + Math.cos(angle) * 44,
        y: this.playerY - 18 + Math.sin(angle) * 36,
        vx: 0,
        vy: 0,
        altitude: owned.speciesId === 'royal' ? 30 : 18,
        state: 'patrol',
        targetFlowerKey: null,
        harvestTimer: 0,
        abilityTimer: idx === 0 ? 1.5 : 2.2 + idx * 0.75 + Math.random() * 1.4,
        wingPhase: Math.random() * Math.PI * 2,
        orbitAngle: angle,
        zigPhase: Math.random() * Math.PI * 2,
        dashCooldown: 0,
        chainRemaining: 0,
        staticCharge: 0,
        divePhase: 0,
        attackTimer: 0.4 + Math.random() * 0.6,
      };
    });
    this.beeActors = nextActors;
  }

  private updateBees(
    dt: number,
    save: GameSaveState,
    activeField: FieldDef,
    hasteMult: number,
    backpackFull: boolean,
  ) {
    const activeSynergies = getActiveSynergies(save.bees);
    const coeff = getGatherCoefficient(save);
    const { critChance, critMultiplier } = getCritStats(
      this.buffs,
      save.bees,
      this.elapsedSec,
    );
    const giftedRoyal = save.bees.some((b) => b.gifted && b.speciesId === 'royal');
    const royalSwarmSpeedMult = giftedRoyal ? 1.2 : 1.0;

    this.chainExplosionCooldown = Math.max(0, this.chainExplosionCooldown - dt);
    this.stormHasteCooldown = Math.max(0, this.stormHasteCooldown - dt);
    this.goldenAlchemyCooldown = Math.max(0, this.goldenAlchemyCooldown - dt);

    const beeBatch: PollenByColor = { white: 0, blue: 0, red: 0 };
    let directHoneyFromBees = 0;

    const royalPositions: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < this.beeActors.length; i++) {
      if (this.beeActors[i].speciesId === 'royal') {
        royalPositions.push({ x: this.beeActors[i].x, y: this.beeActors[i].y });
      }
    }

    const claimedFlowers = new Set<string>();
    for (let i = 0; i < this.beeActors.length; i++) {
      const k = this.beeActors[i].targetFlowerKey;
      if (k !== null) claimedFlowers.add(k);
    }

    for (let i = 0; i < this.beeActors.length; i++) {
      const bee = this.beeActors[i];
      const species = BEE_SPECIES[bee.speciesId];
      bee.wingPhase += dt * (bee.speciesId === 'shocked' ? 46 : 34);
      bee.orbitAngle += dt * (bee.speciesId === 'royal' ? 1.5 : 2.1);
      bee.zigPhase += dt * 9.5;
      bee.dashCooldown = Math.max(0, bee.dashCooldown - dt);
      bee.attackTimer = Math.max(0, bee.attackTimer - dt);

      if (this.phase === 'playing' && bee.attackTimer <= 0) {
        const owned = save.bees[i];
        const beePowerMult = owned ? getBeePowerMultiplier(owned) : 1;
        const attackMult = getSwarmAttackMultiplier(this.buffs, save.bees, this.elapsedSec, save);
        const braveMult = bee.speciesId === 'brave' ? 2.0 : 1.0;
        const beeDmg = Math.max(
          5,
          species.gatherAmount * 0.65 * beePowerMult * attackMult * braveMult,
        );
        let attacked = false;
        for (const boss of this.bosses) {
          if (
            boss.hp > 0 &&
            Math.hypot(boss.x - this.playerX, boss.y - this.playerY) <= 320 &&
            Math.hypot(boss.x - bee.x, boss.y - bee.y) <= 280
          ) {
            bee.attackTimer = 0.85 / species.gatherSpeed;
            this.damageBoss(boss, beeDmg);
            attacked = true;
            break;
          }
        }
        if (!attacked) {
          for (const mob of this.mobs) {
            if (
              mob.hp > 0 &&
              Math.hypot(mob.x - this.playerX, mob.y - this.playerY) <= 260 &&
              Math.hypot(mob.x - bee.x, mob.y - bee.y) <= 240
            ) {
              bee.attackTimer = 0.85 / species.gatherSpeed;
              this.damageMob(mob, beeDmg);
              break;
            }
          }
        }
      }

      if (bee.gifted && Math.random() < dt * 2.4) {
        this.spawnParticles(bee.x, bee.y - bee.altitude, '#FDE047', 1, 35);
      }

      let commanderBoost = royalSwarmSpeedMult;
      for (const rp of royalPositions) {
        if (Math.hypot(bee.x - rp.x, bee.y - rp.y) <= 145) {
          commanderBoost = Math.max(commanderBoost, 1.32);
          break;
        }
      }

      const moveSpeed = 290 * species.gatherSpeed * hasteMult * commanderBoost;

      if (this.phase === 'playing') {
        const giftedCdFactor = bee.gifted ? 1.15 : 1.0;
        bee.abilityTimer -= dt * (hasteMult > 1 ? 1.15 : 1) * giftedCdFactor;
        if (bee.abilityTimer <= 0) {
          bee.abilityTimer = species.abilityCooldown * (0.85 + Math.random() * 0.3);
          this.spawnAbilityTokenNearPlayer(bee);
        }
      }

      if (this.phase === 'title' || backpackFull) {
        const targetX = this.playerX + Math.cos(bee.orbitAngle + i) * 72;
        const targetY = this.playerY - 12 + Math.sin(bee.orbitAngle * 1.3 + i) * 44;
        bee.altitude += (22 - bee.altitude) * Math.min(1, dt * 6);
        this.steerBeeBySpecies(bee, targetX, targetY, moveSpeed * 0.85, dt);
        bee.state = 'patrol';
        bee.targetFlowerKey = null;
        continue;
      }

      if (bee.state === 'patrol' || bee.state === 'seeking') {
        let target =
          bee.targetFlowerKey !== null
            ? this.activeFlowerByKey.get(bee.targetFlowerKey)
            : undefined;

        const maxSearchDist =
          bee.speciesId === 'royal' || bee.speciesId === 'looker' ? 560 : 440;
        if (
          !target ||
          target.pollen <= 0.5 ||
          !this.isFlowerAccessible(target, save) ||
          Math.hypot(target.x - this.playerX, target.y - this.playerY) > maxSearchDist
        ) {
          if (bee.targetFlowerKey) claimedFlowers.delete(bee.targetFlowerKey);
          target = this.pickFlowerForBee(bee, claimedFlowers, save);
          bee.targetFlowerKey = target ? target.key : null;
          if (target) claimedFlowers.add(target.key);
        }

        if (!target) {
          const side = i % 2 === 0 ? 1 : -1;
          const rank = Math.floor(i / 2) + 1;
          const forwardLead = this.isWalking ? 44 : 0;
          const formX =
            this.playerX +
            this.lastMoveDirX * forwardLead -
            this.lastMoveDirX * rank * 22 +
            -this.lastMoveDirY * side * (28 + rank * 18) +
            Math.cos(bee.orbitAngle) * 14;
          const formY =
            this.playerY +
            this.lastMoveDirY * forwardLead -
            this.lastMoveDirY * rank * 16 +
            this.lastMoveDirX * side * (22 + rank * 14) +
            Math.sin(bee.orbitAngle) * 12;
          const targetAlt = bee.speciesId === 'royal' ? 30 : 20;
          bee.altitude += (targetAlt - bee.altitude) * Math.min(1, dt * 6);
          this.steerBeeBySpecies(bee, formX, formY, moveSpeed, dt);
          bee.state = 'patrol';
        } else {
          bee.state = 'seeking';
          const wantAlt =
            bee.speciesId === 'bomber' || bee.speciesId === 'rascal'
              ? 34
              : bee.speciesId === 'royal'
                ? 30
                : 20;
          bee.altitude += (wantAlt - bee.altitude) * Math.min(1, dt * 7);

          const horizDist = Math.hypot(target.x - bee.x, target.y - bee.y);
          if (
            bee.speciesId === 'shocked' &&
            bee.dashCooldown <= 0 &&
            horizDist > 140
          ) {
            const oldX = bee.x;
            const oldY = bee.y;
            bee.x = target.x - 10;
            bee.y = target.y - 6;
            bee.dashCooldown = 1.45;
            this.spawnLightning(
              [
                { x: oldX, y: oldY - bee.altitude },
                { x: bee.x, y: bee.y - bee.altitude },
              ],
              '#38BDF8',
            );
          } else {
            this.steerBeeBySpecies(bee, target.x, target.y, moveSpeed, dt);
          }

          if (
            (bee.speciesId === 'bomber' || bee.speciesId === 'rascal') &&
            horizDist < 38
          ) {
            bee.state = 'dive';
            bee.divePhase = 0;
          } else if (horizDist < 20) {
            bee.state = 'harvesting';
            bee.harvestTimer = 0.24 / (species.gatherSpeed * hasteMult * commanderBoost);
          }
        }
      } else if (bee.state === 'dive') {
        const target =
          bee.targetFlowerKey !== null
            ? this.activeFlowerByKey.get(bee.targetFlowerKey)
            : undefined;
        if (!target || target.pollen <= 0.5) {
          bee.state = 'patrol';
          bee.targetFlowerKey = null;
          continue;
        }
        bee.divePhase += dt * 4.8;
        bee.altitude = Math.max(6, 36 * (1 - bee.divePhase));
        this.steerBeeBySpecies(bee, target.x, target.y, moveSpeed * 1.45, dt);

        if (bee.divePhase >= 1) {
          const owned = save.bees[i];
          const beePowerMult = owned ? getBeePowerMultiplier(owned) : 1;
          const flowerField =
            FIELDS.find((fld) => fld.id === target.fieldId) ?? activeField;
          const baseSplash =
            species.gatherAmount *
            0.85 *
            beePowerMult *
            coeff *
            flowerField.pollenMult *
            flowerField.bomberMult;

          let splashHits = 0;
          this.forEachFlowerInBox(
            target.x - 75,
            target.x + 75,
            target.y - 75,
            target.y + 75,
            (f) => {
              if (f.pollen <= 0.5 || splashHits >= 4 || !this.isFlowerAccessible(f, save)) {
                return true;
              }
              if (Math.hypot(f.x - target.x, f.y - target.y) <= 78) {
                const colorMatch = getBeeFlowerColorMultiplier(species.color, f.pollenColor);
                const colorBuff = getColorPollenBuffMultiplier(
                  this.buffs,
                  f.pollenColor,
                  this.elapsedSec,
                  save,
                );
                const fieldBoost = this.getFieldBoostMultiplier(save, f.fieldId);
                const take = Math.min(
                  f.pollen,
                  baseSplash * colorMatch * colorBuff * fieldBoost,
                );
                f.pollen -= take;
                f.bounce = 1.0;
                if (f.pollen <= 0.5) {
                  this.markFlowerHarvested(f, f.regrowDuration);
                }
                beeBatch[f.pollenColor] += take;
                splashHits++;
              }
              return true;
            },
          );

          const splashColor = species.color === 'red' ? '#FB7185' : '#FB923C';
          this.spawnShockwave(target.x, target.y, 60, splashColor);
          this.spawnParticles(target.x, target.y - 8, splashColor, 4, 130);

          const attackMult = getSwarmAttackMultiplier(this.buffs, save.bees, this.elapsedSec, save);
          for (const mob of this.mobs) {
            if (mob.hp > 0 && Math.hypot(mob.x - target.x, mob.y - target.y) <= 130) {
              this.damageMob(mob, baseSplash * 0.8 * attackMult);
            }
          }
          for (const boss of this.bosses) {
            if (boss.hp > 0 && Math.hypot(boss.x - target.x, boss.y - target.y) <= 160) {
              this.damageBoss(boss, baseSplash * 0.9 * attackMult);
            }
          }

          bee.altitude = 24;
          bee.targetFlowerKey = null;
          bee.state = 'seeking';
        }
      } else if (bee.state === 'harvesting') {
        const target =
          bee.targetFlowerKey !== null
            ? this.activeFlowerByKey.get(bee.targetFlowerKey)
            : undefined;
        if (!target || target.pollen <= 0.5) {
          bee.state = 'patrol';
          bee.targetFlowerKey = null;
          continue;
        }
        bee.altitude += (11 - bee.altitude) * Math.min(1, dt * 10);
        this.steerBeeBySpecies(bee, target.x, target.y, moveSpeed * 0.35, dt);
        bee.harvestTimer -= dt;
        if (bee.harvestTimer <= 0) {
          const owned = save.bees[i];
          const beePowerMult = owned ? getBeePowerMultiplier(owned) : 1;
          const flowerField =
            FIELDS.find((fld) => fld.id === target.fieldId) ?? activeField;
          const colorMatch = getBeeFlowerColorMultiplier(
            species.color,
            target.pollenColor,
          );
          const colorBuff = getColorPollenBuffMultiplier(
            this.buffs,
            target.pollenColor,
            this.elapsedSec,
            save,
          );
          const critMult = Math.random() < critChance ? critMultiplier : 1;
          const fieldBoost = this.getFieldBoostMultiplier(save, flowerField.id);

          const want =
            species.gatherAmount *
            beePowerMult *
            coeff *
            flowerField.pollenMult *
            colorMatch *
            colorBuff *
            fieldBoost *
            critMult;

          const taken = Math.min(target.pollen, want);
          target.pollen -= taken;
          target.bounce = 0.85;
          if (target.pollen <= 0.5) {
            this.markFlowerHarvested(target, target.regrowDuration);
          }
          beeBatch[target.pollenColor] += taken;

          if (bee.speciesId === 'honey') {
            const directHoney = Math.max(
              1,
              Math.round(taken * 0.2 * flowerField.honeyMult),
            );
            directHoneyFromBees += directHoney;
            this.spawnParticles(target.x, target.y - 10, '#F59E0B', 3, 95);
          }

          if (bee.speciesId === 'bubble' || bee.speciesId === 'tadpole') {
            this.spawnShockwave(target.x, target.y, 44, '#60A5FA');
          } else if (bee.speciesId === 'fuzzy' || bee.speciesId === 'spicy') {
            const burstColor = bee.speciesId === 'spicy' ? '#FB7185' : '#E879F9';
            this.spawnShockwave(target.x, target.y, 52, burstColor);
          }

          if (bee.speciesId === 'shocked') {
            bee.staticCharge += 1;
            if (bee.staticCharge >= 3) {
              bee.staticCharge = 0;
              const chainPts: Array<{ x: number; y: number }> = [
                { x: target.x, y: target.y - 10 },
              ];
              let chainHits = 0;
              this.forEachFlowerInBox(
                target.x - 120,
                target.x + 120,
                target.y - 120,
                target.y + 120,
                (f) => {
                  if (
                    f.key === target.key ||
                    f.pollen <= 0.5 ||
                    chainHits >= 3 ||
                    !this.isFlowerAccessible(f, save)
                  ) {
                    return true;
                  }
                  const extra = Math.min(f.pollen, want * 0.75);
                  f.pollen -= extra;
                  f.bounce = 0.9;
                  if (f.pollen <= 0.5) {
                    this.markFlowerHarvested(f, f.regrowDuration);
                  }
                  beeBatch[f.pollenColor] += extra;
                  chainHits++;
                  chainPts.push({ x: f.x, y: f.y - 10 });
                  this.spawnParticles(f.x, f.y - 8, '#38BDF8', 2, 110);
                  return true;
                },
              );
              if (chainPts.length >= 2) {
                this.spawnLightning(chainPts, '#38BDF8');
              }
            }
          }

          this.spawnParticles(
            target.x,
            target.y - 10,
            POLLEN_COLOR_META[target.pollenColor].hex,
            2,
            85,
          );

          if (bee.speciesId === 'basic') {
            bee.chainRemaining = (bee.chainRemaining + 1) % 3;
          }
          claimedFlowers.delete(target.key);
          bee.targetFlowerKey = null;
          bee.state = 'seeking';
        }
      }
    }

    if (this.phase === 'playing') {
      if (
        this.chainExplosionCooldown <= 0 &&
        activeSynergies.some((s) => s.id === 'chain_explosion')
      ) {
        const bombers = this.beeActors.filter((b) => b.speciesId === 'bomber');
        const shockeds = this.beeActors.filter((b) => b.speciesId === 'shocked');
        let pairMid: { x: number; y: number } | null = null;
        for (const b of bombers) {
          for (const s of shockeds) {
            if (Math.hypot(b.x - s.x, b.y - s.y) <= 145) {
              pairMid = { x: (b.x + s.x) * 0.5, y: (b.y + s.y) * 0.5 };
              break;
            }
          }
          if (pairMid) break;
        }
        if (pairMid) {
          this.chainExplosionCooldown = 6.2;
          this.triggerChainExplosionSynergy(pairMid.x, pairMid.y, save, activeField);
        }
      }

      if (
        this.stormHasteCooldown <= 0 &&
        hasteMult > 1 &&
        activeSynergies.some((s) => s.id === 'storm_haste')
      ) {
        this.stormHasteCooldown = 2.6;
        let sparkTarget: FlowerEntity | undefined;
        this.forEachFlowerInBox(
          this.playerX - 300,
          this.playerX + 300,
          this.playerY - 300,
          this.playerY + 300,
          (f) => {
            if (f.pollen > 0.5 && this.isFlowerAccessible(f, save)) {
              sparkTarget = f;
              return false;
            }
            return true;
          },
        );
        if (sparkTarget) {
          const take = Math.min(
            sparkTarget.pollen,
            15 * coeff * activeField.pollenMult,
          );
          sparkTarget.pollen -= take;
          sparkTarget.bounce = 0.9;
          if (sparkTarget.pollen <= 0.5) {
            this.markFlowerHarvested(sparkTarget, sparkTarget.regrowDuration);
          }
          this.spawnLightning(
            [
              { x: this.playerX, y: this.playerY - 12 },
              { x: sparkTarget.x, y: sparkTarget.y },
            ],
            '#38BDF8',
          );
          beeBatch[sparkTarget.pollenColor] += take;
        }
      }

      if (
        this.goldenAlchemyCooldown <= 0 &&
        activeSynergies.some((s) => s.id === 'golden_alchemy')
      ) {
        this.goldenAlchemyCooldown = 7.5;
        const bonus = Math.max(5, Math.round(9 * activeField.honeyMult));
        directHoneyFromBees += bonus;
        this.spawnHoneyOrbToCounter(this.playerX, this.playerY - 22);
      }
    }

    const totalBeePollen = beeBatch.white + beeBatch.blue + beeBatch.red;
    if (totalBeePollen > 0 || directHoneyFromBees > 0) {
      let addedPollen = 0;
      let addedByColor: PollenByColor = { white: 0, blue: 0, red: 0 };
      let filledNow = false;
      this.callbacks.setSaveState((prev) => {
        let next = prev;
        if (totalBeePollen > 0) {
          const res = addColoredPollenBatch(next, beeBatch);
          addedPollen = res.added;
          addedByColor = res.addedByColor;
          filledNow = res.isFull;
          next = recordQuestProgress(res.state, {
            fieldId: activeField.id,
            pollenByColor: res.addedByColor,
          });
        }
        if (directHoneyFromBees > 0) {
          next = addDirectHoney(next, directHoneyFromBees);
        }
        return next;
      });
      if (addedPollen > 0) {
        this.addBackpackColors(addedByColor);
        this.backpackPulse = 0.55;
        soundEngine.playGather(0.95);
        this.emitColoredPollenNumbers(
          addedByColor,
          this.playerX - 10,
          this.playerY - 68,
        );
      }
      if (filledNow) {
        this.notifyBackpackFull();
      }
      if (directHoneyFromBees > 0) {
        this.spawnRoutineGroupedText(
          this.playerX + 12,
          this.playerY - 82,
          directHoneyFromBees,
          'honey',
          '#F59E0B',
        );
      }
    }
  }

  private triggerChainExplosionSynergy(
    cx: number,
    cy: number,
    save: GameSaveState,
    activeField: FieldDef,
  ) {
    const coeff = getGatherCoefficient(save);
    const nearby: FlowerEntity[] = [];
    this.forEachFlowerInBox(cx - 220, cx + 220, cy - 220, cy + 220, (f) => {
      if (f.pollen > 0.5 && this.isFlowerAccessible(f, save)) nearby.push(f);
      return true;
    });
    const candidates = nearby
      .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))
      .slice(0, 5);

    if (candidates.length === 0) return;

    const points: Array<{ x: number; y: number }> = [{ x: cx, y: cy }];
    const batch: PollenByColor = { white: 0, blue: 0, red: 0 };
    const hitAmount = 26 * coeff * activeField.pollenMult * activeField.bomberMult;

    for (const f of candidates) {
      points.push({ x: f.x, y: f.y });
      const take = Math.min(f.pollen, hitAmount);
      f.pollen -= take;
      f.bounce = 1.0;
      if (f.pollen <= 0.5) {
        this.markFlowerHarvested(f, f.regrowDuration);
      }
      batch[f.pollenColor] += take;
      this.spawnShockwave(f.x, f.y, 64, '#FB923C');
      this.spawnParticles(f.x, f.y, '#FB923C', 3, 130);
    }

    this.spawnLightning(points, '#38BDF8');
    this.electricFlash = 0.25;
    this.trauma = Math.min(1, this.trauma + 0.28);
    soundEngine.playAbility('bomb');
    soundEngine.playAbility('bolt');

    let added = 0;
    let addedByColor: PollenByColor = { white: 0, blue: 0, red: 0 };
    this.callbacks.setSaveState((prev) => {
      const res = addColoredPollenBatch(prev, batch);
      added = res.added;
      addedByColor = res.addedByColor;
      const withStats = {
        ...res.state,
        stats: {
          ...res.state.stats,
          synergiesTriggered: (res.state.stats.synergiesTriggered ?? 0) + 1,
        },
      };
      return recordQuestProgress(withStats, {
        fieldId: activeField.id,
        pollenByColor: res.addedByColor,
      });
    });

    if (added > 0) {
      this.addBackpackColors(addedByColor);
    }
    this.spawnCritText(cx, cy - 34, `ЦЕПНОЙ ВЗРЫВ! +${Math.round(added)}`, '#FB923C');
  }

  private steerBeeBySpecies(
    bee: BeeActor,
    tx: number,
    ty: number,
    speed: number,
    dt: number,
  ) {
    const dx = tx - bee.x;
    const dy = ty - bee.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 1) return;

    let nx = dx / dist;
    let ny = dy / dist;

    if (bee.speciesId === 'shocked' || bee.speciesId === 'hasty') {
      const zig = Math.sin(bee.zigPhase * 2.1) * 0.48;
      nx += -ny * zig;
      ny += nx * zig;
    } else if (bee.speciesId === 'bomber' || bee.speciesId === 'rascal') {
      ny += dist > 45 ? -0.22 : 0.22;
    } else if (bee.speciesId === 'honey' || bee.speciesId === 'music') {
      ny += Math.sin(bee.zigPhase * 0.55) * 0.28;
    } else if (bee.speciesId === 'royal' || bee.speciesId === 'fuzzy') {
      const swoop = Math.cos(bee.orbitAngle * 1.6) * 0.3;
      nx += -ny * swoop;
      ny += nx * swoop;
    }

    const normLen = Math.hypot(nx, ny) || 1;
    nx /= normLen;
    ny /= normLen;

    const step = Math.min(dist, speed * dt);
    bee.vx = nx * speed;
    bee.vy = ny * speed;
    bee.x += nx * step;
    bee.y += ny * step;
  }

  private pickFlowerForBee(
    bee: BeeActor,
    claimedFlowers: Set<string>,
    save: GameSaveState,
  ): FlowerEntity | undefined {
    let best: FlowerEntity | undefined;
    let bestScore = Infinity;
    const species = BEE_SPECIES[bee.speciesId];
    const maxR = bee.speciesId === 'royal' || bee.speciesId === 'looker' ? 500 : 400;
    const maxDistSq = maxR * maxR;
    const anchorX =
      bee.speciesId === 'basic' && bee.chainRemaining > 0 ? bee.x : this.playerX;
    const anchorY =
      bee.speciesId === 'basic' && bee.chainRemaining > 0 ? bee.y : this.playerY;

    this.forEachFlowerInBox(
      anchorX - maxR,
      anchorX + maxR,
      anchorY - maxR,
      anchorY + maxR,
      (f) => {
        if (f.pollen <= 0.5 || !this.isFlowerAccessible(f, save)) return true;
        const pdx = f.x - this.playerX;
        const pdy = f.y - this.playerY;
        if (pdx * pdx + pdy * pdy > maxDistSq) return true;
        const dx = f.x - bee.x;
        const dy = f.y - bee.y;
        let score = dx * dx + dy * dy;

        if (claimedFlowers.has(f.key)) {
          score *= 4.5;
        }
        if (species.color !== 'neutral' && f.pollenColor === species.color) {
          score *= 0.62;
        }
        if (bee.speciesId === 'royal' || bee.speciesId === 'fuzzy') {
          if (f.specialType === 'golden') score *= 0.14;
          else if (f.specialType !== 'normal') score *= 0.42;
        } else if (bee.speciesId === 'honey') {
          if (f.specialType === 'rich' || f.specialType === 'golden') score *= 0.48;
        }
        if (score < bestScore) {
          bestScore = score;
          best = f;
        }
        return true;
      },
    );
    return best;
  }

  private spawnAbilityTokenNearPlayer(bee: BeeActor) {
    if (this.tokens.length >= 8) return;
    const species = BEE_SPECIES[bee.speciesId];
    const pool = species.tokenPool;
    const kind = pool[Math.floor(Math.random() * pool.length)] ?? 'pollen_mark';
    const meta = TOKEN_META[kind];

    const angle = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 130;
    const x = this.playerX + Math.cos(angle) * dist;
    const y = this.playerY + Math.sin(angle) * dist;

    this.tokens.push({
      id: this.nextEntityId++,
      kind,
      speciesId: species.id,
      x,
      y,
      label: meta.label,
      color: meta.color,
      life: 10.5,
      pulse: 0,
    });

    this.spawnParticles(x, y, meta.color, 4, 80);
  }

  private activateAbilityToken(token: AbilityTokenEntity) {
    const save = this.callbacks.getSaveState();
    const field = getFieldAt(token.x, token.y) ?? getNearestField(token.x, token.y);

    this.callbacks.setSaveState((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        abilitiesTriggered: prev.stats.abilitiesTriggered + 1,
      },
    }));

    if (token.kind === 'bomb') {
      soundEngine.playAbility('bomb');
      this.trauma = Math.min(1, this.trauma + 0.3);
      this.spawnShockwave(token.x, token.y, 195, '#FB923C');
      this.spawnParticles(token.x, token.y, '#FB923C', 10, 190);

      const batch: PollenByColor = { white: 0, blue: 0, red: 0 };
      const coeff = getGatherCoefficient(save);
      const giftedBomber = save.bees.some(
        (b) => b.gifted && (b.speciesId === 'bomber' || b.speciesId === 'rascal'),
      );
      const bombBonus = giftedBomber ? 1.2 : 1.0;
      const rSq = 195 * 195;
      const burstAmount =
        30 * coeff * field.pollenMult * field.bomberMult * bombBonus;

      if (!isBackpackFull(save)) {
        this.forEachFlowerInBox(
          token.x - 195,
          token.x + 195,
          token.y - 195,
          token.y + 195,
          (f) => {
            if (f.pollen <= 0.5 || !this.isFlowerAccessible(f, save)) return true;
            const dx = f.x - token.x;
            const dy = f.y - token.y;
            if (dx * dx + dy * dy <= rSq) {
              const colorBuff = getColorPollenBuffMultiplier(
                this.buffs,
                f.pollenColor,
                this.elapsedSec,
                save,
              );
              const fieldBoost = this.getFieldBoostMultiplier(save, f.fieldId);
              const take = Math.min(f.pollen, burstAmount * colorBuff * fieldBoost);
              f.pollen -= take;
              f.bounce = 1.0;
              if (f.pollen <= 0.5) {
                this.markFlowerHarvested(f, f.regrowDuration);
              }
              batch[f.pollenColor] += take;
            }
            return true;
          },
        );
      }
      const attackMult = getSwarmAttackMultiplier(this.buffs, save.bees, this.elapsedSec, save);
      for (const mob of this.mobs) {
        if (mob.hp > 0 && Math.hypot(mob.x - token.x, mob.y - token.y) <= 210) {
          this.damageMob(mob, burstAmount * 1.3 * attackMult);
        }
      }
      for (const boss of this.bosses) {
        if (boss.hp > 0 && Math.hypot(boss.x - token.x, boss.y - token.y) <= 230) {
          this.damageBoss(boss, burstAmount * 1.45 * attackMult);
        }
      }
      const totalBurst = batch.white + batch.blue + batch.red;
      if (totalBurst > 0) {
        let added = 0;
        let addedByColor: PollenByColor = { white: 0, blue: 0, red: 0 };
        this.callbacks.setSaveState((prev) => {
          const res = addColoredPollenBatch(prev, batch);
          added = res.added;
          addedByColor = res.addedByColor;
          return recordQuestProgress(res.state, {
            fieldId: field.id,
            pollenByColor: res.addedByColor,
          });
        });
        if (added > 0) {
          this.addBackpackColors(addedByColor);
          this.backpackPulse = 1;
          this.emitColoredPollenNumbers(addedByColor, token.x, token.y - 24);
        }
      }
      return;
    }

    const meta = TOKEN_META[token.kind];
    this.buffs = applyBuffStack(this.buffs, token.kind, this.elapsedSec);
    soundEngine.playTokenPickup();
    this.spawnShockwave(token.x, token.y, 64, meta.color);
    this.spawnParticles(token.x, token.y, meta.color, 9, 145);
    if (token.kind === 'inspire') {
      this.spawnShockwave(token.x, token.y, 175, meta.color);
    }
    this.emitHudSnapshot();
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
    const targetX = HIVE_PLAZA.hiveX + (Math.random() - 0.5) * 90;
    const targetY = HIVE_PLAZA.hiveY - 12 - Math.random() * 44;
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
    const capacity = backpack.capacity;
    const full = isBackpackFull(save);
    const inHiveZone = this.isInHiveZone();
    const convertRate = getConvertRatePerSec(save, this.buffs, this.elapsedSec);
    const activeBuffs = getBuffHudEntries(this.buffs, this.elapsedSec);

    const mx = Math.round(this.playerX / 40);
    const my = Math.round(-this.playerY / 40);

    const bannerKey = this.activeBanner ? `${this.activeBanner.id}` : 'none';

    let nearestAliveBoss: BossEntity | null = null;
    let nearestBossDist = 660;
    for (const b of this.bosses) {
      if (b.hp <= 0) continue;
      const d = Math.hypot(this.playerX - b.x, this.playerY - b.y);
      if (d < nearestBossDist) {
        nearestBossDist = d;
        nearestAliveBoss = b;
      }
    }
    const bossKey = nearestAliveBoss
      ? `${nearestAliveBoss.kind}:${Math.round(nearestAliveBoss.hp)}/${nearestAliveBoss.level}`
      : 'no';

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

    const hotbarCounts: Record<HotbarItemId, number> = {
      sprinkler: sprinkler ? sprinkler.maxPlaced : 0,
      treat: save.treats,
      strawberry: save.items.strawberry ?? 0,
      blueberry: save.items.blueberry ?? 0,
      pineapple: save.items.pineapple ?? 0,
      sunflower_seed: save.items.sunflower_seed ?? 0,
      stinger: save.items.stinger ?? 0,
    };

    const nearBearMeta = this.nearBearId ? BEAR_BY_ID[this.nearBearId] : null;
    const nearBearView = this.nearBearId ? getBearQuestView(save, this.nearBearId) : null;
    const nearBear = nearBearMeta
      ? {
          id: nearBearMeta.id,
          name: nearBearMeta.name,
          role: nearBearMeta.role,
          questTitle: nearBearView?.quest?.title ?? 'Все квесты выполнены!',
          canComplete: Boolean(nearBearView?.isComplete),
        }
      : null;

    const nearDispMeta = this.nearDispenserId
      ? DISPENSER_BY_ID[this.nearDispenserId]
      : null;
    const nearDispStatus = this.nearDispenserId
      ? getDispenserStatus(save, this.nearDispenserId, Date.now())
      : null;
    const nearDispenser =
      nearDispMeta && nearDispStatus
        ? {
            id: nearDispMeta.id,
            name: nearDispMeta.name,
            ready: nearDispStatus.ready,
            remainingSec: nearDispStatus.remainingSec,
          }
        : null;

    const activeQuests = getActiveQuestTrackers(save);
    const questKey = activeQuests
      .map((q) => `${q.bearId}:${Math.round(q.ratio * 100)}:${q.canComplete}`)
      .join(';');

    const pColor = this.backpackPollenColors;
    const hotbarKey = HOTBAR_ITEMS.map((h) => hotbarCounts[h.id]).join(',');
    const key = `${Math.round(save.honey)}|${Math.round(save.pollen)}/${capacity}|${save.tickets}|${tool.id}|${save.sprinklerId ?? 'none'}:${this.placedSprinklers.length}|${Math.round(this.playerHp)}|${inHiveZone}|${convertRate}|${save.bees.length}/${save.hiveSlots}|${curField?.id ?? 'road'}|${mx},${my}|${this.converting}|${buffKey}|${bannerKey}|${bossKey}|${hotbarKey}|${nearBear?.id ?? ''}:${nearDispenser?.id ?? ''}:${nearDispenser?.remainingSec ?? 0}|${questKey}|${Math.round(pColor.white)}:${Math.round(pColor.blue)}:${Math.round(pColor.red)}`;
    if (key === this.lastHudKey) return;
    this.lastHudKey = key;

    this.callbacks.onHudUpdate({
      honey: save.honey,
      pollen: save.pollen,
      tickets: save.tickets,
      capacity,
      backpackName: backpack.name,
      isBackpackFull: full,
      inHiveZone,
      convertRate,
      toolId: tool.id,
      toolName: tool.name,
      sprinklerId: save.sprinklerId,
      placedSprinklersCount: this.placedSprinklers.length,
      maxSprinklers: sprinkler?.maxPlaced ?? 0,
      beeCount: save.bees.length,
      hiveSlots: save.hiveSlots,
      treats: save.treats,
      playerHp: Math.round(this.playerHp),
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
      buffs: activeBuffs,
      hotbarCounts,
      activeQuests,
      nearBear,
      nearDispenser,
      converting: this.converting,
      banner: this.activeBanner,
      bossBar: nearestAliveBoss
        ? {
            kind: nearestAliveBoss.kind,
            name: BOSS_BY_ID[nearestAliveBoss.kind].name,
            hp: nearestAliveBoss.hp,
            maxHp: nearestAliveBoss.maxHp,
            level: nearestAliveBoss.level,
            color: BOSS_BY_ID[nearestAliveBoss.kind].accentColor,
          }
        : null,
    });
  }

  private render() {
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
      HIVE_PLAZA.hiveX >= viewMinX - 420 &&
      HIVE_PLAZA.hiveX <= viewMaxX + 420 &&
      HIVE_PLAZA.hiveY >= viewMinY - 360 &&
      HIVE_PLAZA.hiveY <= viewMaxY + 360
    ) {
      drawBssHive(ctx, save, this.isInHiveZone(), this.converting, this.elapsedSec);
      drawDispensers(ctx, save, this.nearDispenserId);
      drawNpcBears(ctx, save, this.nearBearId, this.elapsedSec);
    }

    drawFieldGatesSignsAndLandmarks(ctx, save, viewMinX, viewMaxX, viewMinY, viewMaxY);

    drawSprinklers(
      ctx,
      this.placedSprinklers,
      this.sprinklerAnimPhase,
      this.elapsedSec,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
    );

    if (this.phase === 'playing') {
      drawToolZoneIndicator(ctx, save, this.playerX, this.playerY, this.lookAngle);
    }

    drawVisibleFlowersAndPlayer(
      ctx,
      this.activeFlowers,
      this.flowerSprites,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
      this.playerY,
      this.elapsedSec,
      () =>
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
        ),
    );

    drawMobs(ctx, this.mobs, viewMinX, viewMaxX, viewMinY, viewMaxY);
    drawBosses(ctx, this.bosses, viewMinX, viewMaxX, viewMinY, viewMaxY);

    for (const token of this.tokens) {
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

    for (const bee of this.beeActors) {
      drawBee(ctx, bee, this.activeFlowerByKey, this.elapsedSec);
    }

    drawHiveFlowOrbs(ctx, this.hiveFlowOrbs);
    drawSwingArcs(ctx, this.swingArcs);
    drawShockwaves(ctx, this.shockwaves);
    drawLightningArcs(ctx, this.lightningArcs);
    drawButterfliesAndParticles(ctx, this.butterflies, this.particles);

    if (this.phase === 'playing') {
      drawFloatingTexts(ctx, this.floatingTexts);
    }

    ctx.restore();

    drawScreenHoneyOrbs(ctx, this.orbs);
    drawElectricFlash(ctx, w, h, this.electricFlash);

    ctx.restore();
  }
}
