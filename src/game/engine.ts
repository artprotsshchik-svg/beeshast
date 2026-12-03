import { BEE_SPECIES, BIOMES } from './catalog';
import {
  addDirectHoney,
  addPollen,
  computeComboMultiplier,
  convertPollenAmount,
  discoverMixedBiome,
  getActiveSynergies,
  getBeePowerMultiplier,
  getBiome,
  getGatherCoefficient,
  getSkillLevel,
  getSkillModifiers,
  sampleFlowerSpecialType,
  syncUnlockedBiomes,
} from './logic';
import { soundEngine } from './audio';
import type {
  AbilityKind,
  ActiveBuffs,
  BannerMessage,
  BeeSpeciesId,
  BiomeDef,
  BiomeId,
  FlowerSpecialType,
  FlowerStyle,
  GamePhase,
  GameSaveState,
  HudSnapshot,
} from './types';

// ---- Deterministic Fast 2D Hashing ----
function hash2D(ix: number, iy: number): number {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---- Orderly 2.5D BSS Park Map Layout (896 = 28 * 32px exact flower-grid alignment) ----
const SECTOR_SIZE = 896;
const HIVE_POS_X = 0;
const HIVE_POS_Y = -238;
const HIVE_PAD_X = 0;
const HIVE_PAD_Y = -132;

interface FieldThemeDef {
  name: string;
  bedColor: string;
  colorWeights: [number, number, number];
  tier2Chance: number;
  tier3Chance: number;
  pollenMult: number;
  goldenMult: number;
}

const FIELD_THEMES_BY_STYLE: Record<FlowerStyle, FieldThemeDef[]> = {
  meadow: [
    {
      name: 'Поле Одуванчиков',
      bedColor: '#255B2B',
      colorWeights: [0.62, 0.24, 0.14],
      tier2Chance: 0.34,
      tier3Chance: 0.16,
      pollenMult: 1.0,
      goldenMult: 1.0,
    },
    {
      name: 'Синее цветочное поле',
      bedColor: '#1E4C37',
      colorWeights: [0.12, 0.52, 0.36],
      tier2Chance: 0.4,
      tier3Chance: 0.22,
      pollenMult: 1.15,
      goldenMult: 1.15,
    },
    {
      name: 'Поле Клевера',
      bedColor: '#2A5E2B',
      colorWeights: [0.68, 0.2, 0.12],
      tier2Chance: 0.38,
      tier3Chance: 0.2,
      pollenMult: 1.1,
      goldenMult: 1.35,
    },
  ],
  poppy: [
    {
      name: 'Земляничное поле',
      bedColor: '#3A461C',
      colorWeights: [0.48, 0.34, 0.18],
      tier2Chance: 0.4,
      tier3Chance: 0.22,
      pollenMult: 1.1,
      goldenMult: 1.1,
    },
    {
      name: 'Розовый цветник',
      bedColor: '#3D481E',
      colorWeights: [0.22, 0.42, 0.36],
      tier2Chance: 0.42,
      tier3Chance: 0.26,
      pollenMult: 1.2,
      goldenMult: 1.25,
    },
  ],
  lavender: [
    {
      name: 'Лавандовый сад',
      bedColor: '#273D35',
      colorWeights: [0.45, 0.35, 0.2],
      tier2Chance: 0.42,
      tier3Chance: 0.24,
      pollenMult: 1.12,
      goldenMult: 1.15,
    },
    {
      name: 'Вересковая поляна',
      bedColor: '#243C36',
      colorWeights: [0.2, 0.4, 0.4],
      tier2Chance: 0.44,
      tier3Chance: 0.28,
      pollenMult: 1.22,
      goldenMult: 1.3,
    },
  ],
  sunflower: [
    {
      name: 'Подсолнуховое поле',
      bedColor: '#3E4615',
      colorWeights: [0.45, 0.35, 0.2],
      tier2Chance: 0.42,
      tier3Chance: 0.26,
      pollenMult: 1.12,
      goldenMult: 1.15,
    },
    {
      name: 'Ананасовый участок',
      bedColor: '#454C16',
      colorWeights: [0.6, 0.28, 0.12],
      tier2Chance: 0.45,
      tier3Chance: 0.32,
      pollenMult: 1.24,
      goldenMult: 1.4,
    },
  ],
  moonflower: [
    {
      name: 'Лунное поле',
      bedColor: '#0E282D',
      colorWeights: [0.45, 0.35, 0.2],
      tier2Chance: 0.44,
      tier3Chance: 0.28,
      pollenMult: 1.15,
      goldenMult: 1.25,
    },
    {
      name: 'Хрустальная поляна',
      bedColor: '#102C36',
      colorWeights: [0.2, 0.48, 0.32],
      tier2Chance: 0.46,
      tier3Chance: 0.32,
      pollenMult: 1.25,
      goldenMult: 1.5,
    },
  ],
  autumn: [
    {
      name: 'Медвежья пасека',
      bedColor: '#402613',
      colorWeights: [0.45, 0.32, 0.23],
      tier2Chance: 0.45,
      tier3Chance: 0.3,
      pollenMult: 1.15,
      goldenMult: 1.2,
    },
    {
      name: 'Тыквенно-янтарный луг',
      bedColor: '#452A14',
      colorWeights: [0.24, 0.5, 0.26],
      tier2Chance: 0.48,
      tier3Chance: 0.34,
      pollenMult: 1.28,
      goldenMult: 1.45,
    },
  ],
};

function getSectorBiomeAndThemeIdx(sx: number, sy: number): { biomeIdx: number; themeIdx: number } {
  if (sx === 0 && sy === 0) return { biomeIdx: 0, themeIdx: 0 }; // Поле Одуванчиков + Улей
  if (sx === 1 && sy === 0) return { biomeIdx: 0, themeIdx: 1 }; // Синее цветочное поле
  if (sx === 0 && sy === 1) return { biomeIdx: 0, themeIdx: 2 }; // Поле Клевера
  if (sx === -1 && sy === 0) return { biomeIdx: 3, themeIdx: 0 }; // Подсолнуховое поле
  if (sx === 1 && sy === 1) return { biomeIdx: 1, themeIdx: 0 }; // Земляничное поле
  if (sx === -1 && sy === 1) return { biomeIdx: 2, themeIdx: 0 }; // Лавандовый сад
  if (sx === 0 && sy === -1) return { biomeIdx: 4, themeIdx: 0 }; // Лунное поле
  if (sx === 1 && sy === -1) return { biomeIdx: 5, themeIdx: 0 }; // Медвежья пасека
  if (sx === -1 && sy === -1) return { biomeIdx: 1, themeIdx: 1 }; // Розовый цветник

  // Calm ordered outer park cycling smoothly by sector quadrant
  const pattern = [
    { biomeIdx: 0, themeIdx: 1 },
    { biomeIdx: 3, themeIdx: 0 },
    { biomeIdx: 1, themeIdx: 0 },
    { biomeIdx: 2, themeIdx: 0 },
    { biomeIdx: 4, themeIdx: 0 },
    { biomeIdx: 5, themeIdx: 1 },
  ];
  const idx = (((sx * 3 + sy * 5) % pattern.length) + pattern.length) % pattern.length;
  const pick = pattern[idx];
  return pick;
}

function getBiomeIdxAt(wx: number, wy: number): number {
  const sx = Math.floor((wx + SECTOR_SIZE * 0.5) / SECTOR_SIZE);
  const sy = Math.floor((wy + SECTOR_SIZE * 0.5) / SECTOR_SIZE);
  return getSectorBiomeAndThemeIdx(sx, sy).biomeIdx;
}

interface SectorFieldMeta {
  sx: number;
  sy: number;
  fcx: number;
  fcy: number;
  halfW: number;
  halfH: number;
  biomeIdx: number;
  theme: FieldThemeDef;
  isStarterHub: boolean;
}

function getSectorFieldMeta(sx: number, sy: number): SectorFieldMeta {
  const isOrigin = sx === 0 && sy === 0;
  const scx = sx * SECTOR_SIZE;
  const scy = sy * SECTOR_SIZE;
  const { biomeIdx, themeIdx } = getSectorBiomeAndThemeIdx(sx, sy);
  const style = BIOMES[biomeIdx].flowerStyle;
  const themes = FIELD_THEMES_BY_STYLE[style];
  const theme = themes[themeIdx % themes.length];

  if (isOrigin) {
    // Exact multiples of 32px: fcy=160 (5*32), halfW=288 (9*32), halfH=192 (6*32)
    return {
      sx,
      sy,
      fcx: 0,
      fcy: 160,
      halfW: 288,
      halfH: 192,
      biomeIdx: 0,
      theme,
      isStarterHub: true,
    };
  }

  return {
    sx,
    sy,
    fcx: scx,
    fcy: scy,
    halfW: 288,
    halfH: 224,
    biomeIdx,
    theme,
    isStarterHub: false,
  };
}

function getActiveFieldAt(wx: number, wy: number): SectorFieldMeta | null {
  const sx = Math.floor((wx + SECTOR_SIZE * 0.5) / SECTOR_SIZE);
  const sy = Math.floor((wy + SECTOR_SIZE * 0.5) / SECTOR_SIZE);
  const field = getSectorFieldMeta(sx, sy);
  if (
    Math.abs(wx - field.fcx) <= field.halfW &&
    Math.abs(wy - field.fcy) <= field.halfH
  ) {
    return field;
  }
  return null;
}

// ---- World & Balanced 2.5D BSS Proportion Constants ----
const CHUNK_SIZE = 320;
const FLOWERS_GRID = 10; // 10x10 = 32px ultra-dense BSS flower carpet
const TILE_GRID = 8; // 40px clean lawn tiles
const OUTLINE_COLOR = '#2D1B0E';
const BASE_GATHER_POWER = 18;
const BASE_GATHER_RANGE = 104;
const BASE_GATHER_COOLDOWN = 0.34;
const GATHER_PULSE_COLOR = '#FDE047';

const PARTICLE_POOL_SIZE = 72;
const ORB_POOL_SIZE = 20;
const FLOAT_TEXT_POOL_SIZE = 14;
const SHOCKWAVE_POOL_SIZE = 10;
const LIGHTNING_POOL_SIZE = 8;
const SWING_ARC_POOL_SIZE = 4;

// ---- Entities ----
interface FlowerEntity {
  key: string;
  id: number;
  biomeIdx: number;
  x: number;
  y: number;
  pollen: number;
  maxPollen: number;
  pollenScale: number;
  specialType: FlowerSpecialType;
  regrowTimer: number;
  regrowDuration: number;
  spriteKey: string;
  budKey: string;
  sproutKey: string;
  drawSize: number;
}

interface WorldChunk {
  cx: number;
  cy: number;
  key: string;
  worldX: number;
  worldY: number;
  bgCanvas: HTMLCanvasElement | null;
  flowers: FlowerEntity[];
}

interface HarvestCooldownEntry {
  until: number;
}

interface AbilityTokenEntity {
  id: number;
  kind: AbilityKind;
  speciesId: BeeSpeciesId;
  x: number;
  y: number;
  label: string;
  color: string;
  life: number;
  pulse: number;
}

interface BeeActor {
  uid: string;
  speciesId: BeeSpeciesId;
  level: number;
  tier: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  altitude: number;
  state: 'patrol' | 'seeking' | 'dive' | 'harvesting';
  targetFlowerKey: string | null;
  harvestTimer: number;
  abilityTimer: number;
  wingPhase: number;
  orbitAngle: number;
  zigPhase: number;
  dashCooldown: number;
  chainRemaining: number;
  staticCharge: number;
  divePhase: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

interface FlyingOrb {
  active: boolean;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  targetX: number;
  targetY: number;
  progress: number;
  duration: number;
  color: string;
  radius: number;
}

interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
  priority: 'routine' | 'important' | 'crit';
  groupKey: 'none' | 'pollen' | 'honey';
  numericValue: number;
}

interface Shockwave {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface LightningArc {
  active: boolean;
  points: Array<{ x: number; y: number }>;
  color: string;
  life: number;
  maxLife: number;
}

interface Butterfly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  wingPhase: number;
  color: string;
}

interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
}

interface SwingArc {
  active: boolean;
  x: number;
  y: number;
  facing: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface BearBossState {
  active: boolean;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  level: number;
  hitFlash: number;
  bobPhase: number;
  respawnTimer: number;
}

export interface EngineCallbacks {
  getSaveState: () => GameSaveState;
  setSaveState: (updater: (prev: GameSaveState) => GameSaveState) => void;
  onHudUpdate: (snapshot: HudSnapshot) => void;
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
  private readonly cameraZoom = 0.9;

  // Infinite 2D world player & camera coordinates
  private playerX = 0;
  private playerY = -74;
  private cameraX = -640;
  private cameraY = -360;
  private targetWorldX = 0;
  private targetWorldY = -74;
  private pointerTargetActive = false;
  private playerFacing: 1 | -1 = 1;
  private lastMoveDirX = 1;
  private lastMoveDirY = 0;
  private isWalking = false;
  private walkSpeedRatio = 0;
  private runCycle = 0;
  private scaleX = 1;
  private scaleY = 1;
  private swingCooldown = 0;
  private swingAnimTimer = 0;
  private backpackPulse = 0;
  private trauma = 0;
  private electricFlash = 0;
  private nectarPulseTimer = 2.0;

  // Combo state
  private comboHits = 0;
  private comboDecayTimer = 0;
  private lastComboTierAnnounced = 1;

  // Input state
  private keys = new Set<string>();

  // Conversion state
  private converting = false;
  private convertTickTimer = 0;

  // Synergy cooldowns
  private chainExplosionCooldown = 2.0;
  private stormHasteCooldown = 3.0;
  private goldenAlchemyCooldown = 5.0;

  // Streamed 2D Chunks & Sparse Regrowth Cache
  private nextEntityId = 1;
  private chunks = new Map<string, WorldChunk>();
  private visibleChunks: WorldChunk[] = [];
  private activeFlowers: FlowerEntity[] = [];
  private activeFlowerByKey = new Map<string, FlowerEntity>();
  private harvestedCooldowns = new Map<string, HarvestCooldownEntry>();
  private lastChunkRangeKey = '';
  private pruneCooldownAccum = 0;

  private currentBiomeIdx = 0;

  // Dynamic Entities & Ambient
  private tokens: AbilityTokenEntity[] = [];
  private beeActors: BeeActor[] = [];
  private butterflies: Butterfly[] = [];
  private fireflies: Firefly[] = [];

  // Bear Boss anchored cleanly at Bear Apiary (1, -1) upper stone terrace
  private bearBoss: BearBossState = {
    active: true,
    x: 896,
    y: -1168,
    hp: 450,
    maxHp: 450,
    level: 1,
    hitFlash: 0,
    bobPhase: 0,
    respawnTimer: 0,
  };

  private buffs: ActiveBuffs = {
    hasteUntil: 0,
    honeyMarkUntil: 0,
    vortexUntil: 0,
  };
  private buffMaxDurations = {
    haste: 8,
    honeyMark: 10,
    vortex: 10,
  };

  // Top-center banner state
  private activeBanner: BannerMessage | null = null;
  private bannerTimer = 0;
  private bannerSeq = 1;
  private lastAnnouncedBiomeId: BiomeId = 'blue_field';
  private biomeCheckAccum = 0;

  // Pre-rendered crisp 2.5D BSS flower sprites
  private flowerSprites = new Map<string, HTMLCanvasElement>();

  // Zero-GC effect pools
  private particles: Particle[] = [];
  private particleCursor = 0;
  private orbs: FlyingOrb[] = [];
  private orbCursor = 0;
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
    this.buildFlowerSpriteCache();
    this.initPools();

    const save = this.callbacks.getSaveState();
    this.playerX = 0;
    this.playerY = -74;
    this.lastAnnouncedBiomeId = save.biomeId;

    this.resize();
    this.cameraX = this.playerX - (this.width / this.cameraZoom) * 0.5;
    this.cameraY = this.playerY - (this.height / this.cameraZoom) * 0.5;

    this.syncBees(save);
    this.syncVisibleChunks(true);
    this.seedViewportAmbient();
    this.syncBearBossFromSave(save);
    this.currentBiomeIdx = getBiomeIdxAt(this.playerX, this.playerY);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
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
        targetX: 110,
        targetY: 42,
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
        color: '#FEF08A',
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
    for (let i = 0; i < SWING_ARC_POOL_SIZE; i++) {
      this.swingArcs.push({
        active: false,
        x: 0,
        y: 0,
        facing: 1,
        radius: 64,
        color: '#FDE047',
        life: 0,
        maxLife: 0.2,
      });
    }
  }

  // ---- Chunk Streaming + Calm Orderly 2.5D BSS Park Sectors ----
  private syncVisibleChunks(forceRebuild = false) {
    const margin = 160;
    const viewW = this.width / this.cameraZoom;
    const viewH = this.height / this.cameraZoom;
    const minCx = Math.floor((this.cameraX - margin) / CHUNK_SIZE);
    const maxCx = Math.floor((this.cameraX + viewW + margin) / CHUNK_SIZE);
    const minCy = Math.floor((this.cameraY - margin) / CHUNK_SIZE);
    const maxCy = Math.floor((this.cameraY + viewH + margin) / CHUNK_SIZE);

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
    const goldenLvl = getSkillLevel(save, 'golden_sense');

    const rebuiltChunks: WorldChunk[] = [];
    const rebuiltFlowers: FlowerEntity[] = [];
    this.activeFlowerByKey.clear();

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const key = `${cx},${cy}`;
        let chunk = this.chunks.get(key);
        if (!chunk) {
          chunk = this.generateChunk(cx, cy, key, coeff, goldenLvl);
          this.chunks.set(key, chunk);
        } else {
          for (let i = 0; i < chunk.flowers.length; i++) {
            const f = chunk.flowers[i];
            const hc = this.harvestedCooldowns.get(f.key);
            if (hc) {
              if (this.elapsedSec >= hc.until) {
                this.harvestedCooldowns.delete(f.key);
                f.regrowTimer = 0;
                const b = BIOMES[f.biomeIdx];
                f.maxPollen = Math.max(
                  4,
                  Math.round(9 * coeff * b.pollenMult * f.pollenScale),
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
    goldenLvl: number,
  ): WorldChunk {
    const baseX = cx * CHUNK_SIZE;
    const baseY = cy * CHUNK_SIZE;

    // 1. Calm, smooth BSS lawn + cobblestone park avenues + 2.5D Hive terrace & wooden fences
    let bgCanvas: HTMLCanvasElement | null = null;
    if (typeof document !== 'undefined') {
      bgCanvas = document.createElement('canvas');
      bgCanvas.width = CHUNK_SIZE;
      bgCanvas.height = CHUNK_SIZE;
      const bctx = bgCanvas.getContext('2d', { alpha: false });
      if (bctx) {
        const tileSz = CHUNK_SIZE / TILE_GRID; // 40px
        for (let ty = 0; ty < TILE_GRID; ty++) {
          for (let tx = 0; tx < TILE_GRID; tx++) {
            const wx = baseX + (tx + 0.5) * tileSz;
            const wy = baseY + (ty + 0.5) * tileSz;
            const bIdx = getBiomeIdxAt(wx, wy);
            const biome = BIOMES[bIdx];
            // Calm subtle mowed lawn stripes (vertical soft bands, no noisy static!)
            const stripe = ((cx * TILE_GRID + tx) & 1) === 0;
            bctx.fillStyle = stripe ? biome.groundTop : biome.groundPatch;
            bctx.fillRect(tx * tileSz, ty * tileSz, tileSz, tileSz);
          }
        }

        const minSx = Math.floor((baseX - 240 + SECTOR_SIZE * 0.5) / SECTOR_SIZE);
        const maxSx = Math.floor((baseX + CHUNK_SIZE + 240 + SECTOR_SIZE * 0.5) / SECTOR_SIZE);
        const minSy = Math.floor((baseY - 240 + SECTOR_SIZE * 0.5) / SECTOR_SIZE);
        const maxSy = Math.floor((baseY + CHUNK_SIZE + 240 + SECTOR_SIZE * 0.5) / SECTOR_SIZE);

        // Straight cobblestone avenues along sector perimeters + connector spurs to field gates
        for (let sy = minSy; sy <= maxSy; sy++) {
          for (let sx = minSx; sx <= maxSx; sx++) {
            const scx = sx * SECTOR_SIZE;
            const scy = sy * SECTOR_SIZE;
            const b = BIOMES[getSectorBiomeAndThemeIdx(sx, sy).biomeIdx];
            const roadColor = b.pathColor;

            const roadYTop = scy - SECTOR_SIZE * 0.5 - 36 - baseY;
            const roadYBot = scy + SECTOR_SIZE * 0.5 - 36 - baseY;
            const roadXLeft = scx - SECTOR_SIZE * 0.5 - 36 - baseX;
            const roadXRight = scx + SECTOR_SIZE * 0.5 - 36 - baseX;

            // Curb outline + warm stone path
            bctx.fillStyle = 'rgba(45, 27, 14, 0.25)';
            bctx.fillRect(scx - SECTOR_SIZE * 0.5 - baseX, roadYTop - 3, SECTOR_SIZE, 78);
            bctx.fillRect(scx - SECTOR_SIZE * 0.5 - baseX, roadYBot - 3, SECTOR_SIZE, 78);
            bctx.fillRect(roadXLeft - 3, scy - SECTOR_SIZE * 0.5 - baseY, 78, SECTOR_SIZE);
            bctx.fillRect(roadXRight - 3, scy - SECTOR_SIZE * 0.5 - baseY, 78, SECTOR_SIZE);

            bctx.fillStyle = roadColor;
            bctx.fillRect(scx - SECTOR_SIZE * 0.5 - baseX, roadYTop, SECTOR_SIZE, 72);
            bctx.fillRect(scx - SECTOR_SIZE * 0.5 - baseX, roadYBot, SECTOR_SIZE, 72);
            bctx.fillRect(roadXLeft, scy - SECTOR_SIZE * 0.5 - baseY, 72, SECTOR_SIZE);
            bctx.fillRect(roadXRight, scy - SECTOR_SIZE * 0.5 - baseY, 72, SECTOR_SIZE);

            // Clean straight connector spur paths leading into field gates (N/S/W/E)
            bctx.fillRect(scx - 32 - baseX, scy - SECTOR_SIZE * 0.5 - baseY, 64, SECTOR_SIZE);
            bctx.fillRect(scx - SECTOR_SIZE * 0.5 - baseX, scy - 32 - baseY, SECTOR_SIZE, 64);
          }
        }

        // Raised 2.5D Cobblestone Hive Terrace in sector (0, 0)
        const plazaX = -248 - baseX;
        const plazaY = -362 - baseY;
        if (
          plazaX + 496 >= 0 &&
          plazaX <= CHUNK_SIZE &&
          plazaY + 280 >= 0 &&
          plazaY <= CHUNK_SIZE
        ) {
          // 2.5D Front Stone Terrace Skirt
          bctx.fillStyle = '#8C7A5B';
          bctx.strokeStyle = OUTLINE_COLOR;
          bctx.lineWidth = 3;
          bctx.beginPath();
          bctx.roundRect(plazaX, plazaY + 14, 496, 256, 18);
          bctx.fill();
          bctx.stroke();

          // Top Cobblestone Terrace Surface
          bctx.fillStyle = '#DFD2B6';
          bctx.beginPath();
          bctx.roundRect(plazaX, plazaY, 496, 256, 18);
          bctx.fill();
          bctx.stroke();

          // Wooden steps connecting Hive Terrace down to Starter Field path
          bctx.fillStyle = '#B45309';
          bctx.beginPath();
          bctx.roundRect(-42 - baseX, plazaY + 244, 84, 24, 6);
          bctx.fill();
          bctx.stroke();
        }

        // Draw Bounded 2.5D Wooden-Fenced Flower Fields intersecting this chunk
        for (let sy = minSy; sy <= maxSy; sy++) {
          for (let sx = minSx; sx <= maxSx; sx++) {
            const field = getSectorFieldMeta(sx, sy);
            const rx = field.fcx - field.halfW - baseX;
            const ry = field.fcy - field.halfH - baseY;
            const rw = field.halfW * 2;
            const rh = field.halfH * 2;

            // 2.5D Oblique Drop Shadow under field bed
            bctx.fillStyle = 'rgba(15, 22, 10, 0.25)';
            bctx.beginPath();
            bctx.roundRect(rx - 14, ry - 6, rw + 28, rh + 24, 14);
            bctx.fill();

            // 2.5D Raised Timber Curb Skirt
            bctx.fillStyle = '#78350F';
            bctx.strokeStyle = OUTLINE_COLOR;
            bctx.lineWidth = 3;
            bctx.beginPath();
            bctx.roundRect(rx - 8, ry - 2, rw + 16, rh + 14, 11);
            bctx.fill();
            bctx.stroke();

            // Rich dark BSS soil bed
            bctx.fillStyle = field.theme.bedColor;
            bctx.beginPath();
            bctx.roundRect(rx - 8, ry - 8, rw + 16, rh + 14, 11);
            bctx.fill();
            bctx.stroke();

            // 2.5D Double-Rail Warm Timber BSS Fence (like key-art!)
            const fTop = ry - 12;
            const fBot = ry + rh + 12;
            const fLeft = rx - 12;
            const fRight = rx + rw + 12;
            const gateHalf = 42;
            const midX = rx + rw * 0.5;
            const midY = ry + rh * 0.5;

            const drawRail = (x1: number, y1: number, x2: number, y2: number) => {
              bctx.strokeStyle = OUTLINE_COLOR;
              bctx.lineWidth = 6.5;
              bctx.lineCap = 'round';
              bctx.beginPath();
              bctx.moveTo(x1, y1 - 6);
              bctx.lineTo(x2, y2 - 6);
              bctx.stroke();

              bctx.strokeStyle = '#D97706';
              bctx.lineWidth = 3.2;
              bctx.beginPath();
              bctx.moveTo(x1, y1 - 6);
              bctx.lineTo(x2, y2 - 6);
              bctx.stroke();
            };

            drawRail(fLeft, fTop, midX - gateHalf, fTop);
            drawRail(midX + gateHalf, fTop, fRight, fTop);
            drawRail(fLeft, fBot, midX - gateHalf, fBot);
            drawRail(midX + gateHalf, fBot, fRight, fBot);
            drawRail(fLeft, fTop, fLeft, midY - gateHalf);
            drawRail(fLeft, midY + gateHalf, fLeft, fBot);
            drawRail(fRight, fTop, fRight, midY - gateHalf);
            drawRail(fRight, midY + gateHalf, fRight, fBot);

            const drawPost = (px: number, py: number) => {
              bctx.fillStyle = '#B45309';
              bctx.strokeStyle = OUTLINE_COLOR;
              bctx.lineWidth = 2.2;
              bctx.beginPath();
              bctx.roundRect(px - 4.5, py - 14, 9, 18, 2.5);
              bctx.fill();
              bctx.stroke();
              bctx.fillStyle = '#F59E0B';
              bctx.fillRect(px - 2.5, py - 12, 5, 4);
            };

            const step = 64;
            for (let x = fLeft; x <= fRight; x += step) {
              if (Math.abs(x - midX) >= gateHalf - 4) {
                drawPost(x, fTop);
                drawPost(x, fBot);
              }
            }
            for (let y = fTop; y <= fBot; y += step) {
              if (Math.abs(y - midY) >= gateHalf - 4) {
                drawPost(fLeft, y);
                drawPost(fRight, y);
              }
            }
            drawPost(midX - gateHalf, fTop);
            drawPost(midX + gateHalf, fTop);
            drawPost(midX - gateHalf, fBot);
            drawPost(midX + gateHalf, fBot);
            drawPost(fLeft, midY - gateHalf);
            drawPost(fLeft, midY + gateHalf);
            drawPost(fRight, midY - gateHalf);
            drawPost(fRight, midY + gateHalf);
          }
        }
      }
    }

    // 2. Ultra-Dense 32px BSS Flower Carpet (10x10 per 320px chunk)
    const flowers: FlowerEntity[] = [];
    const cell = CHUNK_SIZE / FLOWERS_GRID; // 32px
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

        const field = getActiveFieldAt(fx, fy);
        if (!field) continue;

        const flowerBiomeIdx = field.biomeIdx;
        const biome = BIOMES[flowerBiomeIdx];
        const theme = field.theme;

        const specialType = sampleFlowerSpecialType(
          goldenLvl,
          rSpec,
          biome.goldenChanceMult * theme.goldenMult,
        );
        const [w0, w1] = theme.colorWeights;
        const cIdx = rCol < w0 ? 0 : rCol < w0 + w1 ? 1 : 2;

        const kind =
          specialType !== 'normal'
            ? 2
            : rKind < theme.tier3Chance
              ? 2
              : rKind < theme.tier3Chance + theme.tier2Chance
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
        const pollenScale = tierMult * theme.pollenMult * typeMult;
        const maxPollen = Math.max(
          4,
          Math.round(9 * coeff * biome.pollenMult * pollenScale),
        );
        const style = biome.flowerStyle;

        const spriteKey =
          specialType === 'golden'
            ? `golden_k${kind}`
            : specialType === 'rich'
              ? `rich_${style}_c${cIdx}_k${kind}`
              : specialType === 'buff'
                ? `buff_${style}_c${cIdx}_k${kind}`
                : `${style}_c${cIdx}_k${kind}`;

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

        // Denser, slightly smaller flowers (32-34px) on exact 32px grid!
        const baseDraw =
          specialType === 'golden'
            ? 34
            : specialType === 'rich' || specialType === 'buff'
              ? 33
              : 32;

        flowers.push({
          key: fKey,
          id: this.nextEntityId++,
          biomeIdx: flowerBiomeIdx,
          x: fx,
          y: fy,
          pollen,
          maxPollen,
          pollenScale,
          specialType,
          regrowTimer,
          regrowDuration,
          spriteKey,
          budKey: `bud_${style}_c${cIdx}`,
          sproutKey: `sprout_${style}_c${cIdx}`,
          drawSize: baseDraw,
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

  // ---- Lifecycle ----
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
    this.steerTowardClientPoint(clientX, clientY);
  }

  public handlePointerUp() {
    // Keep walking toward tapped point unless keyboard overrides
  }

  private steerTowardClientPoint(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    this.targetWorldX = (clientX - rect.left) / this.cameraZoom + this.cameraX;
    this.targetWorldY = (clientY - rect.top) / this.cameraZoom + this.cameraY;
    this.pointerTargetActive = true;
  }

  public announceBanner(text: string, color = '#FDE047', subtext?: string) {
    this.showBanner(text, subtext, color, 2.3);
  }

  private showBanner(
    text: string,
    subtext: string | undefined,
    color: string,
    duration = 2.4,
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
    this.playerY = -74;
    this.targetWorldX = 0;
    this.targetWorldY = -74;
    this.pointerTargetActive = false;
    this.cameraX = this.playerX - (this.width / this.cameraZoom) * 0.5;
    this.cameraY = this.playerY - (this.height / this.cameraZoom) * 0.5;
    this.lastAnnouncedBiomeId = save.biomeId;

    this.tokens = [];
    this.chunks.clear();
    this.harvestedCooldowns.clear();
    this.syncVisibleChunks(true);
    this.seedViewportAmbient();
    this.syncBearBossFromSave(save);
    this.syncBees(save);
    for (let i = 0; i < this.beeActors.length; i++) {
      const b = this.beeActors[i];
      const ang = (i / Math.max(1, this.beeActors.length)) * Math.PI * 2;
      b.x = this.playerX + Math.cos(ang) * 44;
      b.y = this.playerY - 22 + Math.sin(ang) * 28;
      b.targetFlowerKey = null;
      b.state = 'patrol';
    }
    this.currentBiomeIdx = getBiomeIdxAt(this.playerX, this.playerY);
    this.emitHudSnapshot();
  }

  private syncBearBossFromSave(save: GameSaveState) {
    const lvl = 1 + (save.stats.bearBossDefeats ?? 0);
    const maxHp = Math.round(450 * Math.pow(1.5, lvl - 1));
    this.bearBoss = {
      active: true,
      x: 896,
      y: -1168,
      hp: maxHp,
      maxHp,
      level: lvl,
      hitFlash: 0,
      bobPhase: 0,
      respawnTimer: 0,
    };
  }

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, rect.width || window.innerWidth);
    this.height = Math.max(320, rect.height || window.innerHeight);
    this.canvas.width = Math.round(this.width);
    this.canvas.height = Math.round(this.height);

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
    const bColors = ['#FDE047', '#F9A8D4', '#93C5FD', '#FDBA74'];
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

    this.fireflies = [];
    for (let i = 0; i < 12; i++) {
      this.fireflies.push({
        x: camX + Math.random() * w,
        y: camY + Math.random() * h,
        vx: (Math.random() - 0.5) * 20,
        vy: (Math.random() - 0.5) * 16,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  // ---- 2.5D Oblique BSS Tiered Flower Tile Cache (40x44px) ----
  private buildFlowerSpriteCache() {
    if (typeof document === 'undefined') return;

    const getPadColors = (style: FlowerStyle, special?: 'golden' | 'rich' | 'buff') => {
      if (special === 'golden') {
        return { top: '#4D9B3D', lip: '#285A21', rim: '#FDE047' };
      }
      if (style === 'poppy') return { top: '#6A8339', lip: '#3B4B1D', rim: '#1D2B12' };
      if (style === 'lavender') return { top: '#4A775F', lip: '#294938', rim: '#1A2D22' };
      if (style === 'sunflower') return { top: '#708430', lip: '#404E18', rim: '#232B0D' };
      if (style === 'moonflower') return { top: '#246B64', lip: '#123E3B', rim: '#0B2424' };
      if (style === 'autumn') return { top: '#785B33', lip: '#453219', rim: '#2A1C0D' };
      return { top: '#479443', lip: '#265827', rim: '#183516' };
    };

    const drawLeafPad = (
      sctx: CanvasRenderingContext2D,
      topColor: string,
      lipColor: string,
      rimColor: string,
      padY: number,
      padH: number,
    ) => {
      const x = 2;
      const w = 36;
      const r = 5;

      // 2.5D raised turf block front lip
      sctx.fillStyle = lipColor;
      sctx.strokeStyle = rimColor;
      sctx.lineWidth = 1.6;
      sctx.beginPath();
      sctx.roundRect(x, padY + 4, w, padH, r);
      sctx.fill();
      sctx.stroke();

      sctx.fillStyle = topColor;
      sctx.beginPath();
      sctx.roundRect(x, padY, w, padH, r);
      sctx.fill();
      sctx.stroke();

      sctx.fillStyle = 'rgba(255, 255, 230, 0.16)';
      sctx.fillRect(x + 4, padY + 2.5, w - 8, 2);
    };

    const drawBssBlossom = (
      sctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      radius: number,
      style: FlowerStyle,
      petalColor: string,
      coreColor: string,
    ) => {
      sctx.strokeStyle = OUTLINE_COLOR;
      sctx.lineWidth = 1.6;

      if (style === 'sunflower') {
        const count = 8;
        sctx.fillStyle = petalColor;
        for (let p = 0; p < count; p++) {
          const ang = (p / count) * Math.PI * 2;
          sctx.beginPath();
          sctx.arc(
            cx + Math.cos(ang) * radius * 0.65,
            cy + Math.sin(ang) * radius * 0.5,
            radius * 0.38,
            0,
            Math.PI * 2,
          );
          sctx.fill();
          sctx.stroke();
        }
        sctx.fillStyle = coreColor;
        sctx.beginPath();
        sctx.ellipse(cx, cy, radius * 0.52, radius * 0.4, 0, 0, Math.PI * 2);
        sctx.fill();
        sctx.stroke();
        return;
      }

      if (style === 'lavender') {
        sctx.fillStyle = petalColor;
        const pts = [
          { dx: -radius * 0.42, dy: radius * 0.14, r: radius * 0.36 },
          { dx: radius * 0.42, dy: radius * 0.14, r: radius * 0.36 },
          { dx: 0, dy: radius * 0.28, r: radius * 0.38 },
          { dx: -radius * 0.28, dy: -radius * 0.22, r: radius * 0.35 },
          { dx: radius * 0.28, dy: -radius * 0.22, r: radius * 0.35 },
          { dx: 0, dy: -radius * 0.48, r: radius * 0.36 },
        ];
        for (const pt of pts) {
          sctx.beginPath();
          sctx.arc(cx + pt.dx, cy + pt.dy, pt.r, 0, Math.PI * 2);
          sctx.fill();
          sctx.stroke();
        }
        sctx.fillStyle = coreColor;
        sctx.beginPath();
        sctx.arc(cx, cy - radius * 0.1, radius * 0.24, 0, Math.PI * 2);
        sctx.fill();
        return;
      }

      const petals = style === 'poppy' ? 4 : style === 'autumn' ? 6 : 5;
      const rotOffset = style === 'poppy' ? Math.PI / 4 : -Math.PI / 2;
      const pDist = radius * 0.52;
      const pRad = style === 'poppy' ? radius * 0.5 : radius * 0.44;

      sctx.fillStyle = petalColor;
      for (let p = 0; p < petals; p++) {
        const ang = (p / petals) * Math.PI * 2 + rotOffset;
        sctx.beginPath();
        sctx.ellipse(
          cx + Math.cos(ang) * pDist,
          cy + Math.sin(ang) * pDist * 0.76,
          pRad,
          pRad * 0.82,
          ang,
          0,
          Math.PI * 2,
        );
        sctx.fill();
        sctx.stroke();
      }

      sctx.fillStyle = coreColor;
      sctx.beginPath();
      sctx.ellipse(cx, cy, radius * 0.36, radius * 0.28, 0, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();

      sctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      sctx.fillRect((cx - 1.5) | 0, (cy - 1.5) | 0, 2, 2);
    };

    const drawFlowerStamp = (
      style: FlowerStyle,
      petalColor: string,
      accentColor: string,
      tier: number,
      special?: 'golden' | 'rich' | 'buff',
    ): HTMLCanvasElement => {
      const c = document.createElement('canvas');
      c.width = 40;
      c.height = 44;
      const sctx = c.getContext('2d');
      if (!sctx) return c;

      const cx = 20;
      const padColors = getPadColors(style, special);
      drawLeafPad(sctx, padColors.top, padColors.lip, padColors.rim, 18, 21);

      // 2.5D Stem connecting pad up to elevated blossom crown
      sctx.strokeStyle = '#14532D';
      sctx.lineWidth = 3;
      sctx.beginPath();
      sctx.moveTo(cx, 28);
      sctx.lineTo(cx, tier === 2 ? 15 : tier === 1 ? 19 : 23);
      sctx.stroke();

      if (tier === 0) {
        drawBssBlossom(sctx, cx, 24, 9.6, style, petalColor, accentColor);
      } else if (tier === 1) {
        drawBssBlossom(sctx, cx - 3, 25, 8.6, style, petalColor, accentColor);
        drawBssBlossom(sctx, cx + 2.5, 18, 9.4, style, petalColor, accentColor);
      } else {
        drawBssBlossom(sctx, cx - 5.5, 24, 7.8, style, petalColor, accentColor);
        drawBssBlossom(sctx, cx + 5.5, 24, 7.8, style, petalColor, accentColor);
        drawBssBlossom(sctx, cx, 14, 10.0, style, petalColor, accentColor);
      }

      if (special) {
        const spark =
          special === 'golden'
            ? '#FEF9C3'
            : special === 'rich'
              ? '#6EE7B7'
              : '#E9D5FF';
        sctx.fillStyle = spark;
        sctx.fillRect(4, 4, 2, 6);
        sctx.fillRect(2, 6, 6, 2);
        sctx.fillRect(33, 6, 2, 5);
        sctx.fillRect(31.5, 7.5, 5, 2);
      }

      return c;
    };

    const drawDepletedPadStamp = (
      style: FlowerStyle,
      petalColor: string,
      isSprout: boolean,
    ): HTMLCanvasElement => {
      const c = document.createElement('canvas');
      c.width = 40;
      c.height = 44;
      const sctx = c.getContext('2d');
      if (!sctx) return c;

      const padColors = getPadColors(style);
      sctx.globalAlpha = isSprout ? 0.92 : 0.78;
      drawLeafPad(sctx, padColors.lip, '#152B12', padColors.rim, 20, 19);

      sctx.strokeStyle = OUTLINE_COLOR;
      sctx.lineWidth = 1.5;
      if (isSprout) {
        sctx.fillStyle = petalColor;
        sctx.beginPath();
        sctx.arc(20, 26, 4.8, 0, Math.PI * 2);
        sctx.fill();
        sctx.stroke();
        sctx.fillStyle = '#FEF08A';
        sctx.beginPath();
        sctx.arc(20, 26, 2.0, 0, Math.PI * 2);
        sctx.fill();
      } else {
        sctx.fillStyle = petalColor;
        sctx.beginPath();
        sctx.arc(20, 28, 2.8, 0, Math.PI * 2);
        sctx.fill();
        sctx.stroke();
      }

      return c;
    };

    for (const biome of BIOMES) {
      const style = biome.flowerStyle;
      biome.flowerColors.forEach((color, cIdx) => {
        this.flowerSprites.set(
          `bud_${style}_c${cIdx}`,
          drawDepletedPadStamp(style, color, false),
        );
        this.flowerSprites.set(
          `sprout_${style}_c${cIdx}`,
          drawDepletedPadStamp(style, color, true),
        );
        for (let k = 0; k < 3; k++) {
          this.flowerSprites.set(
            `${style}_c${cIdx}_k${k}`,
            drawFlowerStamp(style, color, biome.flowerAccent, k),
          );
          this.flowerSprites.set(
            `rich_${style}_c${cIdx}_k${k}`,
            drawFlowerStamp(style, color, '#34D399', k, 'rich'),
          );
          this.flowerSprites.set(
            `buff_${style}_c${cIdx}_k${k}`,
            drawFlowerStamp(style, color, '#C084FC', k, 'buff'),
          );
        }
      });
    }

    for (let k = 0; k < 3; k++) {
      this.flowerSprites.set(
        `golden_k${k}`,
        drawFlowerStamp('meadow', '#FDE047', '#EA580C', k, 'golden'),
      );
    }
  }

  // ---- Update Loop ----
  private update(dt: number) {
    if (this.phase === 'paused') return;

    this.elapsedSec += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.activeBanner = null;
      }
    }

    const save = this.callbacks.getSaveState();
    const mods = getSkillModifiers(save);

    if (
      this.beeActors.length !== save.bees.length ||
      this.beeActors.some((b, i) => b.uid !== save.bees[i]?.uid)
    ) {
      this.syncBees(save);
    }

    if (this.phase === 'playing' && this.comboHits > 0) {
      this.comboDecayTimer -= dt;
      if (this.comboDecayTimer <= 0) {
        this.comboHits = 0;
        this.comboDecayTimer = 0;
        this.lastComboTierAnnounced = 1;
      }
    }

    const hasteActive = this.buffs.hasteUntil > this.elapsedSec;
    const speedFactor = hasteActive ? 1.38 : 1.0;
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
          if (Math.abs(nx) > 0.12) this.playerFacing = nx > 0 ? 1 : -1;
          this.isWalking = true;
          this.walkSpeedRatio = 1;
        }
      } else {
        this.isWalking = false;
        this.walkSpeedRatio = Math.max(0, this.walkSpeedRatio - dt * 8);
      }

      if (
        !this.converting &&
        save.pollen >= 1 &&
        Math.hypot(this.playerX - HIVE_PAD_X, this.playerY - HIVE_PAD_Y) <= 44
      ) {
        this.converting = true;
        this.convertTickTimer = 0;
      }

      this.biomeCheckAccum += dt;
      if (this.biomeCheckAccum >= 0.25) {
        this.biomeCheckAccum = 0;
        const nextIdx = getBiomeIdxAt(this.playerX, this.playerY);
        this.currentBiomeIdx = nextIdx;
        const domBiome = BIOMES[nextIdx];
        if (domBiome.id !== save.biomeId) {
          let isFirst = false;
          this.callbacks.setSaveState((prev) => {
            const res = discoverMixedBiome(prev, domBiome.id);
            isFirst = res.firstTime;
            return res.state;
          });
          if (this.lastAnnouncedBiomeId !== domBiome.id) {
            this.lastAnnouncedBiomeId = domBiome.id;
            if (isFirst) soundEngine.playSuccess();
            this.showBanner(
              domBiome.name,
              domBiome.bonusLabel,
              domBiome.gateColor,
              2.2,
            );
          }
        }
      }
    } else if (this.phase === 'title') {
      this.playerX = Math.sin(this.elapsedSec * 0.35) * 90;
      this.playerY = 120 + Math.cos(this.elapsedSec * 0.45) * 48;
      this.playerFacing = Math.cos(this.elapsedSec * 0.35) >= 0 ? 1 : -1;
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
    this.trauma = Math.max(0, this.trauma - dt * 2.5);
    this.electricFlash = Math.max(0, this.electricFlash - dt * 3.8);
    this.swingCooldown = Math.max(0, this.swingCooldown - dt);
    this.swingAnimTimer = Math.max(0, this.swingAnimTimer - dt);

    const curCoeff = getGatherCoefficient(save);
    for (let i = 0; i < this.activeFlowers.length; i++) {
      const f = this.activeFlowers[i];
      if (f.pollen <= 0 && f.regrowTimer > 0) {
        f.regrowTimer -= dt;
        if (f.regrowTimer <= 0) {
          f.regrowTimer = 0;
          this.harvestedCooldowns.delete(f.key);
          const b = BIOMES[f.biomeIdx];
          f.maxPollen = Math.max(
            4,
            Math.round(9 * curCoeff * b.pollenMult * f.pollenScale),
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

    if (this.phase === 'playing' && this.swingCooldown <= 0) {
      const gatherRange = BASE_GATHER_RANGE + mods.netRangeBonus;
      const originX = this.playerX;
      const originY = this.playerY;
      const rangeSq = gatherRange * gatherRange * 1.05;

      let hasTarget = false;
      this.forEachFlowerInBox(
        originX - gatherRange,
        originX + gatherRange,
        originY - gatherRange,
        originY + gatherRange,
        (f) => {
          if (f.pollen <= 0.5) return true;
          const dx = f.x - originX;
          const dy = f.y - originY;
          if (dx * dx + dy * dy <= rangeSq) {
            hasTarget = true;
            return false;
          }
          return true;
        },
      );

      if (!hasTarget) {
        for (const t of this.tokens) {
          if (Math.hypot(t.x - originX, t.y - originY) <= gatherRange * 1.1) {
            hasTarget = true;
            break;
          }
        }
      }
      if (!hasTarget && this.bearBoss.active && this.bearBoss.hp > 0) {
        if (
          Math.hypot(this.bearBoss.x - originX, this.bearBoss.y - originY) <=
          gatherRange * 1.35
        ) {
          hasTarget = true;
        }
      }
      if (hasTarget) {
        this.triggerNetSwing();
      }
    }

    if (this.phase === 'playing' && mods.nectarPulseLevel > 0) {
      this.nectarPulseTimer -= dt;
      if (this.nectarPulseTimer <= 0) {
        this.nectarPulseTimer = mods.nectarPulseCooldown;
        this.triggerNectarPulse(save, mods);
      }
    }

    if (this.phase === 'playing') {
      for (let i = this.tokens.length - 1; i >= 0; i--) {
        const token = this.tokens[i];
        token.life -= dt;
        token.pulse += dt * 5;
        const dx = this.playerX - token.x;
        const dy = this.playerY - token.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 44 && dist <= mods.tokenMagnetRange) {
          const pull = Math.min(dist, mods.tokenMagnetSpeed * dt);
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
    }

    if (this.bearBoss.active) {
      this.bearBoss.bobPhase += dt * 2.4;
      this.bearBoss.hitFlash = Math.max(0, this.bearBoss.hitFlash - dt);
      if (this.bearBoss.hp <= 0) {
        this.bearBoss.respawnTimer -= dt;
        if (this.bearBoss.respawnTimer <= 0) {
          const nextLvl = this.bearBoss.level + 1;
          this.bearBoss.level = nextLvl;
          this.bearBoss.maxHp = Math.round(450 * Math.pow(1.5, nextLvl - 1));
          this.bearBoss.hp = this.bearBoss.maxHp;
        }
      }
    }

    const activeBiome = BIOMES[this.currentBiomeIdx] ?? getBiome(save.biomeId);
    this.updateBees(dt, save, activeBiome, hasteActive ? 1.42 : 1);

    if (this.phase === 'playing' && this.converting) {
      this.convertTickTimer -= dt;
      if (this.convertTickTimer <= 0) {
        this.convertTickTimer = 0.085 / mods.convertSpeedMult;
        let gained = 0;
        let finished = false;
        this.callbacks.setSaveState((prev) => {
          if (prev.pollen <= 0) {
            finished = true;
            return prev;
          }
          const batch = Math.max(12, prev.pollen * 0.22);
          const res = convertPollenAmount(prev, batch, this.buffs, this.elapsedSec);
          gained = res.honeyGained;
          if (res.state.pollen <= 0) {
            finished = true;
          }
          return res.state;
        });
        if (gained > 0) {
          soundEngine.playConvertTick();
          this.spawnHoneyOrbToCounter(this.playerX - 10, this.playerY - 14);
          this.spawnRoutineGroupedText(
            this.playerX - 8,
            this.playerY - 64,
            gained,
            'honey',
            '#F59E0B',
          );
        }
        if (finished) {
          this.converting = false;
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

  private triggerNectarPulse(
    save: GameSaveState,
    mods: ReturnType<typeof getSkillModifiers>,
  ) {
    const biome = BIOMES[this.currentBiomeIdx] ?? getBiome(save.biomeId);
    const coeff = getGatherCoefficient(save);
    const radius = mods.nectarPulseRadius;
    const rSq = radius * radius;
    let pulsePollen = 0;
    const amount =
      22 *
      mods.nectarPulsePowerMult *
      mods.globalGatherMult *
      coeff *
      biome.pollenMult;

    this.forEachFlowerInBox(
      this.playerX - radius,
      this.playerX + radius,
      this.playerY - radius,
      this.playerY + radius,
      (f) => {
        if (f.pollen <= 0.5) return true;
        const dx = f.x - this.playerX;
        const dy = f.y - this.playerY;
        if (dx * dx + dy * dy <= rSq) {
          const take = Math.min(f.pollen, amount);
          f.pollen -= take;
          if (f.pollen <= 0.5) {
            this.markFlowerHarvested(f, f.regrowDuration * mods.goldenRegrowBoost);
          }
          pulsePollen += take;
        }
        return true;
      },
    );

    if (pulsePollen <= 0) return;
    this.spawnShockwave(this.playerX, this.playerY - 12, radius, '#FBBF24');
    this.spawnParticles(this.playerX, this.playerY - 12, '#FDE047', 6, 130);
    this.callbacks.setSaveState((prev) => {
      let next = addPollen(prev, pulsePollen).state;
      if (mods.nectarPulseAutoConvert && next.pollen >= 10) {
        const conv = convertPollenAmount(
          next,
          next.pollen * 0.1,
          this.buffs,
          this.elapsedSec,
        );
        next = conv.state;
      }
      return next;
    });
    this.spawnRoutineGroupedText(
      this.playerX,
      this.playerY - 64,
      pulsePollen,
      'pollen',
      '#FDE047',
    );
  }

  public triggerNetSwing() {
    if (this.phase !== 'playing' || this.swingCooldown > 0) return;
    const state = this.callbacks.getSaveState();
    const mods = getSkillModifiers(state);
    const biome = BIOMES[this.currentBiomeIdx] ?? getBiome(state.biomeId);

    this.swingCooldown = BASE_GATHER_COOLDOWN;
    this.swingAnimTimer = 0.22;
    this.scaleX = 1.15;
    this.scaleY = 0.87;
    soundEngine.playSwing();

    const gatherRange = BASE_GATHER_RANGE + mods.netRangeBonus;
    const originX = this.playerX;
    const originY = this.playerY;

    const arc = this.swingArcs[this.swingArcCursor];
    this.swingArcCursor = (this.swingArcCursor + 1) % SWING_ARC_POOL_SIZE;
    arc.active = true;
    arc.x = this.playerX;
    arc.y = this.playerY - 10;
    arc.facing = this.playerFacing;
    arc.radius = Math.min(130, gatherRange * 0.78);
    arc.color = GATHER_PULSE_COLOR;
    arc.maxLife = 0.22;
    arc.life = 0.22;

    const coeff = getGatherCoefficient(state);
    const vortexMult = this.buffs.vortexUntil > this.elapsedSec ? 2 : 1;
    const nextHits = this.comboHits + 1;
    const activeComboMult = computeComboMultiplier(nextHits, mods.comboMaxCap);

    const critRoll = Math.random() < mods.netDoubleChance ? 2 : 1;
    const swingPower =
      BASE_GATHER_POWER *
      mods.netPowerMult *
      mods.globalGatherMult *
      mods.comboPollenMult *
      mods.netCritMult *
      critRoll *
      activeComboMult *
      coeff *
      biome.pollenMult *
      vortexMult;

    let hitFlowers = 0;
    let totalGathered = 0;
    let directHoneyBonus = 0;
    let hitGolden = false;
    let hitBuffFlower = false;

    const rangeSq = gatherRange * gatherRange;
    this.forEachFlowerInBox(
      originX - gatherRange,
      originX + gatherRange,
      originY - gatherRange,
      originY + gatherRange,
      (f) => {
        if (f.pollen <= 0.5) return true;
        const dx = f.x - originX;
        const dy = f.y - originY;
        if (dx * dx + dy * dy <= rangeSq) {
          hitFlowers += 1;
          const take = Math.min(f.pollen, swingPower);
          f.pollen -= take;

          let yieldPollen = take;
          if (f.specialType === 'golden') {
            hitGolden = true;
            yieldPollen *= mods.goldenBonusMult;
            directHoneyBonus += Math.max(
              4,
              Math.round(yieldPollen * mods.specialDirectHoneyMult * biome.honeyMult),
            );
          } else if (f.specialType === 'buff') {
            hitBuffFlower = true;
            directHoneyBonus += Math.max(
              2,
              Math.round(yieldPollen * mods.specialDirectHoneyMult * 0.5 * biome.honeyMult),
            );
          } else if (f.specialType === 'rich') {
            yieldPollen *= 1.15;
          }

          if (f.pollen <= 0.5) {
            this.markFlowerHarvested(f, f.regrowDuration * mods.goldenRegrowBoost);
          }
          totalGathered += yieldPollen;
          if (hitFlowers <= 4) {
            this.spawnParticles(
              f.x,
              f.y - 6,
              f.specialType === 'golden' ? '#FDE047' : '#FEF08A',
              2,
              110,
            );
          }
        }
        return true;
      },
    );

    let hitBear = false;
    if (
      this.bearBoss.active &&
      this.bearBoss.hp > 0 &&
      Math.hypot(this.bearBoss.x - originX, this.bearBoss.y - originY) <= gatherRange * 1.35
    ) {
      hitBear = true;
      this.damageBearBoss(Math.max(14, swingPower * 0.45));
    }

    let grabbedToken = false;
    for (let i = this.tokens.length - 1; i >= 0; i--) {
      const t = this.tokens[i];
      if (Math.hypot(t.x - originX, t.y - originY) <= gatherRange * 1.08) {
        this.activateAbilityToken(t);
        this.tokens.splice(i, 1);
        grabbedToken = true;
      }
    }

    if (hitFlowers > 0 || grabbedToken || hitBear) {
      this.comboHits = nextHits;
      this.comboDecayTimer = 2.6 + mods.comboWindowBonus;

      const wholeTier = Math.floor(activeComboMult);
      if (wholeTier > this.lastComboTierAnnounced && wholeTier >= 2) {
        this.lastComboTierAnnounced = wholeTier;
        this.showBanner(`КОМБО x${wholeTier}!`, undefined, '#FDE047', 1.6);
      }

      if (hitBuffFlower) {
        this.grantFlowerBuff(mods.buffDurationBonus);
      }

      if (hitGolden) {
        this.trauma = Math.min(1, this.trauma + 0.3);
        this.spawnShockwave(this.playerX, this.playerY - 10, 140, '#FACC15');
        this.spawnCritText(
          this.playerX,
          this.playerY - 94,
          `ЗОЛОТОЙ! +${Math.round(totalGathered)}`,
          '#FDE047',
        );
      }

      if (totalGathered > 0 || directHoneyBonus > 0) {
        let actualAdded = 0;
        this.callbacks.setSaveState((prev) => {
          let next = prev;
          if (totalGathered > 0) {
            const res = addPollen(next, totalGathered);
            actualAdded = res.added;
            next = res.state;
          }
          if (directHoneyBonus > 0) {
            next = addDirectHoney(next, directHoneyBonus);
          }
          const synced = syncUnlockedBiomes(next);
          return {
            ...synced.state,
            stats: {
              ...synced.state.stats,
              netSwings: synced.state.stats.netSwings + 1,
            },
          };
        });
        if (actualAdded > 0) {
          this.backpackPulse = 1;
          if (critRoll > 1 || actualAdded >= 120) {
            this.spawnCritText(
              this.playerX + this.playerFacing * 18,
              this.playerY - 78,
              `+${Math.round(actualAdded)}`,
              '#FDE047',
            );
          } else {
            this.spawnRoutineGroupedText(
              this.playerX + this.playerFacing * 18,
              this.playerY - 70,
              actualAdded,
              'pollen',
              '#FEF08A',
            );
          }
        }
        if (directHoneyBonus > 0) {
          this.spawnRoutineGroupedText(
            this.playerX - 18,
            this.playerY - 84,
            directHoneyBonus,
            'honey',
            '#F59E0B',
          );
        }
      }
    }
    this.emitHudSnapshot();
  }

  private damageBearBoss(dmg: number) {
    if (!this.bearBoss.active || this.bearBoss.hp <= 0) return;
    this.bearBoss.hp = Math.max(0, this.bearBoss.hp - dmg);
    this.bearBoss.hitFlash = 0.16;
    this.spawnParticles(this.bearBoss.x, this.bearBoss.y - 20, '#F59E0B', 3, 120);

    if (this.bearBoss.hp <= 0) {
      this.bearBoss.respawnTimer = 6.0;
      const rewardHoney = Math.round(180 * Math.pow(1.45, this.bearBoss.level - 1));
      const rewardPollen = Math.round(280 * Math.pow(1.4, this.bearBoss.level - 1));
      this.trauma = Math.min(1, this.trauma + 0.45);
      this.spawnShockwave(this.bearBoss.x, this.bearBoss.y - 16, 190, '#F59E0B');
      this.spawnParticles(this.bearBoss.x, this.bearBoss.y - 20, '#FBBF24', 12, 200);
      for (let i = 0; i < 5; i++) {
        this.spawnHoneyOrbToCounter(
          this.bearBoss.x + (Math.random() - 0.5) * 40,
          this.bearBoss.y - 24,
        );
      }
      this.callbacks.setSaveState((prev) => {
        const withPollen = addPollen(prev, rewardPollen).state;
        const withHoney = addDirectHoney(withPollen, rewardHoney);
        return {
          ...withHoney,
          stats: {
            ...withHoney.stats,
            bearBossDefeats: (withHoney.stats.bearBossDefeats ?? 0) + 1,
          },
        };
      });
      soundEngine.playSuccess();
      this.showBanner(
        `Босс-Медведь угощён!`,
        `+${rewardHoney} мёда и +${rewardPollen} пыльцы`,
        '#F59E0B',
        2.8,
      );
    }
  }

  private grantFlowerBuff(extraDurationSec: number) {
    const roll = Math.random();
    const dur = 5.0 + extraDurationSec;
    if (roll < 0.36) {
      this.buffMaxDurations.haste = dur;
      this.buffs.hasteUntil = Math.max(this.buffs.hasteUntil, this.elapsedSec + dur);
      this.showBanner('Ускорение роя!', '+40% скорости и сбора', '#FBBF24', 2.0);
    } else if (roll < 0.7) {
      this.buffMaxDurations.honeyMark = dur + 1;
      this.buffs.honeyMarkUntil = Math.max(
        this.buffs.honeyMarkUntil,
        this.elapsedSec + dur + 1,
      );
      this.showBanner('Медовая метка!', '+50% к выходу мёда', '#F59E0B', 2.0);
    } else {
      this.buffMaxDurations.vortex = dur;
      this.buffs.vortexUntil = Math.max(this.buffs.vortexUntil, this.elapsedSec + dur);
      this.showBanner('Цветочный вихрь x2!', 'Двойной сбор пыльцы', '#C084FC', 2.0);
    }
    soundEngine.playAbility('buff');
  }

  public startConversion() {
    const state = this.callbacks.getSaveState();
    if (state.pollen <= 0) {
      this.showBanner('Соберите пыльцу!', undefined, '#FDE68A', 1.6);
      return;
    }
    this.converting = true;
    this.convertTickTimer = 0;
  }

  public syncBees(state: GameSaveState) {
    const existingMap = new Map(this.beeActors.map((b) => [b.uid, b]));
    const nextActors: BeeActor[] = state.bees.map((owned, idx) => {
      const existing = existingMap.get(owned.uid);
      if (existing) {
        existing.level = owned.level;
        existing.tier = owned.tier ?? 1;
        return existing;
      }
      const angle = (idx / Math.max(1, state.bees.length)) * Math.PI * 2;
      return {
        uid: owned.uid,
        speciesId: owned.speciesId,
        level: owned.level,
        tier: owned.tier ?? 1,
        x: this.playerX - 24 + Math.cos(angle) * 44,
        y: this.playerY - 18 + Math.sin(angle) * 36,
        vx: 0,
        vy: 0,
        altitude: owned.speciesId === 'royal' ? 30 : 18,
        state: 'patrol',
        targetFlowerKey: null,
        harvestTimer: 0,
        abilityTimer: idx === 0 ? 1.5 : 2.6 + idx * 1.1 + Math.random() * 1.5,
        wingPhase: Math.random() * Math.PI * 2,
        orbitAngle: angle,
        zigPhase: Math.random() * Math.PI * 2,
        dashCooldown: 0,
        chainRemaining: 0,
        staticCharge: 0,
        divePhase: 0,
      };
    });
    this.beeActors = nextActors;
  }

  private updateBees(
    dt: number,
    save: GameSaveState,
    biome: BiomeDef,
    hasteMult: number,
  ) {
    const mods = getSkillModifiers(save);
    const vortexMult = this.buffs.vortexUntil > this.elapsedSec ? 2 : 1;
    const activeSynergies = getActiveSynergies(save.bees);
    const coeff = getGatherCoefficient(save);

    this.chainExplosionCooldown = Math.max(0, this.chainExplosionCooldown - dt);
    this.stormHasteCooldown = Math.max(0, this.stormHasteCooldown - dt);
    this.goldenAlchemyCooldown = Math.max(0, this.goldenAlchemyCooldown - dt);

    let pollenDeliveredThisFrame = 0;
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

      let commanderBoost = 1;
      for (const rp of royalPositions) {
        if (Math.hypot(bee.x - rp.x, bee.y - rp.y) <= 145) {
          commanderBoost = 1.35;
          break;
        }
      }

      const moveSpeed =
        290 * species.gatherSpeed * mods.wingSpeedMult * hasteMult * commanderBoost;

      if (this.phase === 'playing') {
        bee.abilityTimer -=
          dt *
          mods.abilityPowerMult *
          (1 + (bee.tier - 1) * 0.18) *
          (hasteMult > 1 ? 1.2 : 1);
        if (bee.abilityTimer <= 0) {
          bee.abilityTimer = species.abilityCooldown * (0.85 + Math.random() * 0.3);
          this.spawnAbilityTokenNearPlayer(bee, mods.tokenLifeBonus);
          if (Math.random() < mods.doubleTokenChance) {
            this.spawnAbilityTokenNearPlayer(bee, mods.tokenLifeBonus);
          }
        }
      }

      if (this.phase === 'title') {
        const targetX = this.playerX + Math.cos(bee.orbitAngle + i) * 72;
        const targetY = this.playerY - 12 + Math.sin(bee.orbitAngle * 1.3 + i) * 44;
        bee.altitude += (22 - bee.altitude) * Math.min(1, dt * 6);
        this.steerBeeBySpecies(bee, targetX, targetY, moveSpeed * 0.85, dt);
        bee.state = 'patrol';
        continue;
      }

      if (bee.state === 'patrol' || bee.state === 'seeking') {
        let target =
          bee.targetFlowerKey !== null
            ? this.activeFlowerByKey.get(bee.targetFlowerKey)
            : undefined;

        const maxSearchDist = bee.speciesId === 'royal' ? 560 : 440;
        if (
          !target ||
          target.pollen <= 0.5 ||
          Math.hypot(target.x - this.playerX, target.y - this.playerY) > maxSearchDist
        ) {
          if (bee.targetFlowerKey) claimedFlowers.delete(bee.targetFlowerKey);
          target = this.pickFlowerForBee(bee, claimedFlowers);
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
            bee.speciesId === 'bomber'
              ? 36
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

          if (bee.speciesId === 'bomber' && horizDist < 38) {
            bee.state = 'dive';
            bee.divePhase = 0;
          } else if (horizDist < 20) {
            bee.state = 'harvesting';
            bee.harvestTimer =
              (0.24 * mods.beeRestReduction) /
              (species.gatherSpeed * hasteMult * commanderBoost);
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
          const flowerBiome = BIOMES[target.biomeIdx] ?? biome;
          const splashPower =
            species.gatherAmount *
            0.85 *
            beePowerMult *
            mods.globalGatherMult *
            coeff *
            flowerBiome.pollenMult *
            flowerBiome.bomberMult *
            vortexMult;

          let splashTotal = 0;
          let splashHits = 0;
          this.forEachFlowerInBox(
            target.x - 75,
            target.x + 75,
            target.y - 75,
            target.y + 75,
            (f) => {
              if (f.pollen <= 0.5 || splashHits >= 4) return true;
              if (Math.hypot(f.x - target.x, f.y - target.y) <= 78) {
                const take = Math.min(f.pollen, splashPower);
                f.pollen -= take;
                if (f.pollen <= 0.5) {
                  this.markFlowerHarvested(f, f.regrowDuration * mods.goldenRegrowBoost);
                }
                splashTotal += take;
                splashHits++;
              }
              return true;
            },
          );

          if (Math.random() < mods.beeCritChance) {
            splashTotal *= mods.beeCritMult;
            this.spawnCritText(target.x, target.y - 34, `БОМБ-КРИТ! +${Math.round(splashTotal)}`, '#FB923C');
          }
          pollenDeliveredThisFrame += splashTotal;
          this.spawnShockwave(target.x, target.y, 60, '#FB923C');
          this.spawnParticles(target.x, target.y - 8, '#FB923C', 4, 130);

          if (
            this.bearBoss.active &&
            this.bearBoss.hp > 0 &&
            Math.hypot(this.bearBoss.x - target.x, this.bearBoss.y - target.y) <= 460
          ) {
            this.damageBearBoss(splashPower * 0.8);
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
          const flowerBiome = BIOMES[target.biomeIdx] ?? biome;
          const want =
            species.gatherAmount *
            beePowerMult *
            mods.globalGatherMult *
            coeff *
            flowerBiome.pollenMult *
            vortexMult;
          let taken = Math.min(target.pollen, want);
          target.pollen -= taken;
          if (target.pollen <= 0.5) {
            this.markFlowerHarvested(
              target,
              target.regrowDuration * mods.goldenRegrowBoost,
            );
          }

          if (Math.random() < mods.beeCritChance) {
            taken *= mods.beeCritMult;
            this.spawnParticles(target.x, target.y - 12, '#FDE047', 4, 120);
            if (mods.beeCritHoneyBonus) {
              directHoneyFromBees += Math.max(2, Math.round(taken * 0.15));
            }
          }

          if (bee.speciesId === 'honey') {
            const directHoney = Math.max(
              1,
              Math.round(taken * 0.22 * mods.alchemyMult * flowerBiome.honeyMult),
            );
            directHoneyFromBees += directHoney;
            this.spawnParticles(target.x, target.y - 10, '#F59E0B', 3, 95);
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
                  if (f.key === target.key || f.pollen <= 0.5 || chainHits >= 3) return true;
                  const extra = Math.min(f.pollen, want * 0.75);
                  f.pollen -= extra;
                  if (f.pollen <= 0.5) {
                    this.markFlowerHarvested(f, f.regrowDuration * mods.goldenRegrowBoost);
                  }
                  taken += extra;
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

          pollenDeliveredThisFrame += taken;
          this.spawnParticles(target.x, target.y - 10, species.accentColor, 2, 85);

          if (
            this.bearBoss.active &&
            this.bearBoss.hp > 0 &&
            Math.hypot(this.bearBoss.x - target.x, this.bearBoss.y - target.y) <= 460 &&
            Math.random() < 0.35
          ) {
            this.damageBearBoss(want * 0.65);
          }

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
          this.triggerChainExplosionSynergy(pairMid.x, pairMid.y, save, biome);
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
            if (f.pollen > 0.5) {
              sparkTarget = f;
              return false;
            }
            return true;
          },
        );
        if (sparkTarget) {
          const take = Math.min(
            sparkTarget.pollen,
            15 * mods.synergyPowerMult * coeff * biome.pollenMult,
          );
          sparkTarget.pollen -= take;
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
          pollenDeliveredThisFrame += take;
        }
      }

      if (
        this.goldenAlchemyCooldown <= 0 &&
        activeSynergies.some((s) => s.id === 'golden_alchemy')
      ) {
        this.goldenAlchemyCooldown = 7.5;
        const bonus = Math.max(
          5,
          Math.round(9 * mods.synergyPowerMult * biome.honeyMult),
        );
        directHoneyFromBees += bonus;
        this.spawnHoneyOrbToCounter(this.playerX, this.playerY - 22);
      }
    }

    if (pollenDeliveredThisFrame > 0 || directHoneyFromBees > 0) {
      let addedPollen = 0;
      this.callbacks.setSaveState((prev) => {
        let next = prev;
        if (pollenDeliveredThisFrame > 0) {
          const res = addPollen(next, pollenDeliveredThisFrame);
          addedPollen = res.added;
          next = res.state;
        }
        if (directHoneyFromBees > 0) {
          next = addDirectHoney(next, directHoneyFromBees);
        }
        return next;
      });
      if (addedPollen > 0) {
        this.backpackPulse = 0.55;
        soundEngine.playGather(1);
        this.spawnRoutineGroupedText(
          this.playerX - 10,
          this.playerY - 64,
          addedPollen,
          'pollen',
          '#FEF08A',
        );
      }
      if (directHoneyFromBees > 0) {
        this.spawnRoutineGroupedText(
          this.playerX + 12,
          this.playerY - 78,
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
    biome: BiomeDef,
  ) {
    const mods = getSkillModifiers(save);
    const coeff = getGatherCoefficient(save);
    const nearby: FlowerEntity[] = [];
    this.forEachFlowerInBox(cx - 220, cx + 220, cy - 220, cy + 220, (f) => {
      if (f.pollen > 0.5) nearby.push(f);
      return true;
    });
    const candidates = nearby
      .sort(
        (a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy),
      )
      .slice(0, 5);

    if (candidates.length === 0) return;

    const points: Array<{ x: number; y: number }> = [{ x: cx, y: cy }];
    let totalSynergyPollen = 0;
    const hitAmount =
      26 *
      mods.synergyPowerMult *
      mods.globalGatherMult *
      coeff *
      biome.pollenMult *
      biome.bomberMult;

    for (const f of candidates) {
      points.push({ x: f.x, y: f.y });
      const take = Math.min(f.pollen, hitAmount);
      f.pollen -= take;
      if (f.pollen <= 0.5) {
        this.markFlowerHarvested(f, f.regrowDuration * mods.goldenRegrowBoost);
      }
      totalSynergyPollen += take;
      this.spawnShockwave(f.x, f.y, 64, '#FB923C');
      this.spawnParticles(f.x, f.y, '#FB923C', 3, 130);
    }

    this.spawnLightning(points, '#38BDF8');
    this.electricFlash = 0.3;
    this.trauma = Math.min(1, this.trauma + 0.4);
    soundEngine.playAbility('bomb');
    soundEngine.playAbility('bolt');

    this.callbacks.setSaveState((prev) => {
      const res = addPollen(prev, totalSynergyPollen);
      return {
        ...res.state,
        stats: {
          ...res.state.stats,
          synergiesTriggered: (res.state.stats.synergiesTriggered ?? 0) + 1,
        },
      };
    });

    this.spawnCritText(
      cx,
      cy - 34,
      `ЦЕПНОЙ ВЗРЫВ! +${Math.round(totalSynergyPollen)}`,
      '#FB923C',
    );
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

    if (bee.speciesId === 'shocked') {
      const zig = Math.sin(bee.zigPhase * 2.1) * 0.48;
      nx += -ny * zig;
      ny += nx * zig;
    } else if (bee.speciesId === 'bomber') {
      ny += dist > 45 ? -0.22 : 0.22;
    } else if (bee.speciesId === 'honey') {
      ny += Math.sin(bee.zigPhase * 0.55) * 0.28;
    } else if (bee.speciesId === 'royal') {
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
  ): FlowerEntity | undefined {
    let best: FlowerEntity | undefined;
    let bestScore = Infinity;
    const maxR = bee.speciesId === 'royal' ? 500 : 400;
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
        if (f.pollen <= 0.5) return true;
        const pdx = f.x - this.playerX;
        const pdy = f.y - this.playerY;
        if (pdx * pdx + pdy * pdy > maxDistSq) return true;
        const dx = f.x - bee.x;
        const dy = f.y - bee.y;
        let score = dx * dx + dy * dy;

        if (claimedFlowers.has(f.key)) {
          score *= 4.5;
        }
        if (bee.speciesId === 'royal') {
          if (f.specialType === 'golden') score *= 0.12;
          else if (f.specialType !== 'normal') score *= 0.38;
        } else if (bee.speciesId === 'honey') {
          if (f.specialType === 'rich' || f.specialType === 'golden') score *= 0.45;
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

  private spawnAbilityTokenNearPlayer(bee: BeeActor, lifeBonusSec = 0) {
    if (this.tokens.length >= 6) return;
    const species = BEE_SPECIES[bee.speciesId];
    const angle = Math.random() * Math.PI * 2;
    const dist = 85 + Math.random() * 125;
    const x = this.playerX + Math.cos(angle) * dist;
    const y = this.playerY + Math.sin(angle) * dist;

    const shortLabel: Record<AbilityKind, string> = {
      haste: 'Ускорение',
      bomb: 'Бомба',
      honey_mark: 'Метка',
      chain_bolt: 'Разряд',
      petal_vortex: 'Вихрь',
    };

    this.tokens.push({
      id: this.nextEntityId++,
      kind: species.abilityKind,
      speciesId: species.id,
      x,
      y,
      label: shortLabel[species.abilityKind],
      color: species.accentColor,
      life: 9.0 + lifeBonusSec,
      pulse: 0,
    });

    this.spawnParticles(x, y, species.accentColor, 4, 80);
  }

  private activateAbilityToken(token: AbilityTokenEntity) {
    const save = this.callbacks.getSaveState();
    const domIdx = getBiomeIdxAt(token.x, token.y);
    const biome = BIOMES[domIdx] ?? getBiome(save.biomeId);
    const mods = getSkillModifiers(save);
    const vortexMult = this.buffs.vortexUntil > this.elapsedSec ? 2 : 1;

    this.callbacks.setSaveState((prev) => {
      let next: GameSaveState = {
        ...prev,
        stats: {
          ...prev.stats,
          abilitiesTriggered: prev.stats.abilitiesTriggered + 1,
        },
      };
      if (mods.tokenEchoPollen) {
        next = addPollen(next, 60 * mods.globalGatherMult * biome.pollenMult).state;
      }
      return next;
    });

    if (token.kind === 'haste') {
      const dur = 8 + mods.buffDurationBonus;
      this.buffMaxDurations.haste = dur;
      this.buffs.hasteUntil = Math.max(this.buffs.hasteUntil, this.elapsedSec + dur);
      soundEngine.playAbility('buff');
      this.showBanner('Ускорение роя!', '+40% скорости бега и сбора', '#FBBF24', 2.2);
      this.spawnParticles(token.x, token.y, '#FBBF24', 8, 140);
    } else if (token.kind === 'bomb') {
      soundEngine.playAbility('bomb');
      this.trauma = Math.min(1, this.trauma + 0.45);
      this.spawnShockwave(token.x, token.y, 190, '#FB923C');
      this.spawnParticles(token.x, token.y, '#FB923C', 10, 190);

      let burstPollen = 0;
      const coeff = getGatherCoefficient(save);
      const rSq = 190 * 190;
      const burstAmount =
        28 *
        mods.abilityPowerMult *
        mods.globalGatherMult *
        coeff *
        biome.pollenMult *
        biome.bomberMult *
        vortexMult;
      this.forEachFlowerInBox(
        token.x - 190,
        token.x + 190,
        token.y - 190,
        token.y + 190,
        (f) => {
          if (f.pollen <= 0.5) return true;
          const dx = f.x - token.x;
          const dy = f.y - token.y;
          if (dx * dx + dy * dy <= rSq) {
            const take = Math.min(f.pollen, burstAmount);
            f.pollen -= take;
            if (f.pollen <= 0.5) {
              this.markFlowerHarvested(f, f.regrowDuration * mods.goldenRegrowBoost);
            }
            burstPollen += take;
          }
          return true;
        },
      );
      if (
        this.bearBoss.active &&
        Math.hypot(this.bearBoss.x - token.x, this.bearBoss.y - token.y) <= 210
      ) {
        this.damageBearBoss(burstAmount * 1.4);
      }
      if (burstPollen > 0) {
        this.callbacks.setSaveState((prev) => addPollen(prev, burstPollen).state);
        this.backpackPulse = 1;
        this.spawnCritText(token.x, token.y - 24, `БУМ! +${Math.round(burstPollen)}`, '#FB923C');
      }
    } else if (token.kind === 'honey_mark') {
      const dur = 10 + mods.buffDurationBonus;
      this.buffMaxDurations.honeyMark = dur;
      this.buffs.honeyMarkUntil = Math.max(
        this.buffs.honeyMarkUntil,
        this.elapsedSec + dur,
      );
      soundEngine.playAbility('buff');
      let bonusHoney = 0;
      this.callbacks.setSaveState((prev) => {
        if (prev.pollen <= 0) return prev;
        const instantAmt = Math.max(4, prev.pollen * 0.25);
        const conv = convertPollenAmount(prev, instantAmt, this.buffs, this.elapsedSec);
        bonusHoney = conv.honeyGained;
        return conv.state;
      });
      if (bonusHoney > 0) {
        this.spawnHoneyOrbToCounter(token.x, token.y);
        this.spawnCritText(token.x, token.y - 24, `+${bonusHoney} мёда`, '#F59E0B');
      }
      this.showBanner('Медовая метка +50%!', 'Повышенный выход мёда', '#F59E0B', 2.2);
      this.spawnParticles(token.x, token.y, '#F59E0B', 8, 140);
    } else if (token.kind === 'chain_bolt') {
      soundEngine.playAbility('bolt');
      this.electricFlash = 0.45;
      const coeff = getGatherCoefficient(save);
      const nearList: FlowerEntity[] = [];
      this.forEachFlowerInBox(
        token.x - 280,
        token.x + 280,
        token.y - 280,
        token.y + 280,
        (f) => {
          if (f.pollen > 0.5) nearList.push(f);
          return true;
        },
      );
      const candidates = nearList
        .sort(
          (a, b) =>
            Math.hypot(a.x - token.x, a.y - token.y) -
            Math.hypot(b.x - token.x, b.y - token.y),
        )
        .slice(0, 6);

      const points: Array<{ x: number; y: number }> = [{ x: token.x, y: token.y }];
      let boltPollen = 0;
      for (const f of candidates) {
        points.push({ x: f.x, y: f.y });
        const take = Math.min(
          f.pollen,
          32 *
            mods.abilityPowerMult *
            mods.globalGatherMult *
            coeff *
            biome.pollenMult *
            vortexMult,
        );
        f.pollen -= take;
        if (f.pollen <= 0.5) {
          this.markFlowerHarvested(f, f.regrowDuration * mods.goldenRegrowBoost);
        }
        boltPollen += take;
        this.spawnParticles(f.x, f.y, '#38BDF8', 2, 120);
      }
      this.spawnLightning(points, '#38BDF8');
      this.spawnShockwave(token.x, token.y, 120, '#38BDF8');
      if (
        this.bearBoss.active &&
        this.bearBoss.hp > 0 &&
        Math.hypot(this.bearBoss.x - token.x, this.bearBoss.y - token.y) <= 360
      ) {
        this.damageBearBoss(36 * mods.abilityPowerMult * coeff);
      }
      if (boltPollen > 0) {
        this.callbacks.setSaveState((prev) => addPollen(prev, boltPollen).state);
        this.backpackPulse = 1;
        this.spawnCritText(token.x, token.y - 24, `РАЗРЯД! +${Math.round(boltPollen)}`, '#7DD3FC');
      }
    } else if (token.kind === 'petal_vortex') {
      const dur = 10 + mods.buffDurationBonus;
      this.buffMaxDurations.vortex = dur;
      this.buffs.vortexUntil = Math.max(this.buffs.vortexUntil, this.elapsedSec + dur);
      soundEngine.playAbility('buff');
      this.spawnShockwave(token.x, token.y, 155, '#C084FC');
      this.showBanner('Цветочный вихрь x2!', 'Весь сбор пыльцы удвоен', '#E879F9', 2.2);
      this.spawnParticles(token.x, token.y, '#E879F9', 10, 155);
    }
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

    if (BIOMES[this.currentBiomeIdx]?.isNight) {
      for (const ff of this.fireflies) {
        ff.phase += dt * 3.1;
        ff.x = this.wrapCoord(ff.x + ff.vx * dt + Math.sin(ff.phase) * 8 * dt, minX, spanX);
        ff.y = this.wrapCoord(ff.y + ff.vy * dt + Math.cos(ff.phase * 0.8) * 6 * dt, minY, spanY);
      }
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

  private resolveFloatY(x: number, baseY: number): number {
    let y = baseY;
    for (let pass = 0; pass < 3; pass++) {
      let shifted = false;
      for (let i = 0; i < this.floatingTexts.length; i++) {
        const other = this.floatingTexts[i];
        if (!other.active) continue;
        if (Math.abs(other.x - x) < 110 && Math.abs(other.y - y) < 28) {
          y -= 28;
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
    groupKey: 'pollen' | 'honey',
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
    ft.scale = 1.28;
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

    for (const sa of this.swingArcs) {
      if (!sa.active) continue;
      sa.life -= dt;
      if (sa.life <= 0) sa.active = false;
    }
  }

  public emitHudSnapshot() {
    const save = this.callbacks.getSaveState();
    const biome = BIOMES[this.currentBiomeIdx] ?? getBiome(save.biomeId);
    const coeff = getGatherCoefficient(save);
    const mods = getSkillModifiers(save);
    const comboMult = computeComboMultiplier(this.comboHits, mods.comboMaxCap);
    const maxWindow = 2.6 + mods.comboWindowBonus;
    const comboTimerRatio =
      this.comboHits > 0 ? Math.max(0, Math.min(1, this.comboDecayTimer / maxWindow)) : 0;

    const hasteSec = Math.max(0, this.buffs.hasteUntil - this.elapsedSec);
    const honeyMarkSec = Math.max(0, this.buffs.honeyMarkUntil - this.elapsedSec);
    const vortexSec = Math.max(0, this.buffs.vortexUntil - this.elapsedSec);

    const mx = Math.round(this.playerX / 40);
    const my = Math.round(-this.playerY / 40);

    const bannerKey = this.activeBanner ? `${this.activeBanner.id}` : 'none';
    const nearBear =
      Math.hypot(this.playerX - this.bearBoss.x, this.playerY - this.bearBoss.y) < 720;
    const bearKey =
      this.bearBoss.active && nearBear
        ? `${Math.round(this.bearBoss.hp)}/${this.bearBoss.level}`
        : 'no';

    const activeField = getActiveFieldAt(this.playerX, this.playerY);
    const nearHive =
      Math.hypot(this.playerX - HIVE_PAD_X, this.playerY - HIVE_PAD_Y) <= 130;
    const miniBiomeName = activeField
      ? activeField.theme.name
      : nearHive
        ? 'Площадка Улья'
        : 'Парковая тропа';

    const key = `${Math.round(save.honey)}|${Math.round(save.pollen)}|${save.bees.length}|${biome.id}|${miniBiomeName}|${mx},${my}|${coeff}|${this.converting}|${this.comboHits}|${comboTimerRatio.toFixed(1)}|${hasteSec.toFixed(1)}|${honeyMarkSec.toFixed(1)}|${vortexSec.toFixed(1)}|${bannerKey}|${bearKey}`;
    if (key === this.lastHudKey) return;
    this.lastHudKey = key;

    this.callbacks.onHudUpdate({
      honey: save.honey,
      pollen: save.pollen,
      beeCount: save.bees.length,
      biomeId: biome.id,
      locationName: biome.name,
      biomeBonusLabel: biome.bonusLabel,
      miniBiomeName,
      worldMeters: { x: mx, y: my },
      pollenMultiplier: coeff,
      gatherCoeff: coeff,
      comboHits: this.comboHits,
      comboMult,
      comboTimerRatio,
      activeBuffs: {
        hasteSec,
        hasteMax: this.buffMaxDurations.haste,
        honeyMarkSec,
        honeyMarkMax: this.buffMaxDurations.honeyMark,
        vortexSec,
        vortexMax: this.buffMaxDurations.vortex,
      },
      converting: this.converting,
      banner: this.activeBanner,
      bearBoss:
        this.bearBoss.active && nearBear
          ? {
              active: true,
              hp: this.bearBoss.hp,
              maxHp: this.bearBoss.maxHp,
              level: this.bearBoss.level,
            }
          : null,
    });
  }

  // ---- Render Pipeline ----
  private render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const save = this.callbacks.getSaveState();
    const camX = this.cameraX;
    const camY = this.cameraY;

    ctx.save();

    if (this.trauma > 0.01) {
      const shake = this.trauma * this.trauma * 8;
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

    // 1. Calm Pre-baked BSS Lawn, Stone Avenues, Terrace & Fenced Beds
    const activeBiome = BIOMES[this.currentBiomeIdx] ?? BIOMES[0];
    for (let i = 0; i < this.visibleChunks.length; i++) {
      const ch = this.visibleChunks[i];
      if (ch.bgCanvas) {
        ctx.drawImage(ch.bgCanvas, ch.worldX, ch.worldY);
      } else {
        ctx.fillStyle = activeBiome.groundTop;
        ctx.fillRect(ch.worldX, ch.worldY, CHUNK_SIZE, CHUNK_SIZE);
      }
    }

    const viewMinX = camX - 80;
    const viewMaxX = camX + viewW + 80;
    const viewMinY = camY - 80;
    const viewMaxY = camY + viewH + 80;

    // 1b. 2.5D BSS Honeycomb Hive Wall & Convert Pad
    if (
      HIVE_POS_X >= viewMinX - 240 &&
      HIVE_POS_X <= viewMaxX + 240 &&
      HIVE_POS_Y >= viewMinY - 180 &&
      HIVE_POS_Y <= viewMaxY + 180
    ) {
      this.drawBssHive(ctx, save);
    }

    // 1c. Tidy Wooden Field Signposts & Occasional 2.5D Park Trees
    this.drawVisibleFieldSignsAndTrees(ctx, viewMinX, viewMaxX, viewMinY, viewMaxY);

    // 2. Depth-Sorted Ultra-Dense BSS Flower Carpet + Bigger Hero + Bear Boss
    const bearVisible =
      this.bearBoss.active &&
      this.bearBoss.hp > 0 &&
      this.bearBoss.x >= viewMinX - 60 &&
      this.bearBoss.x <= viewMaxX + 60 &&
      this.bearBoss.y >= viewMinY - 60 &&
      this.bearBoss.y <= viewMaxY + 60;

    let playerDrawn = false;
    let bearDrawn = !bearVisible;
    const sprites = this.flowerSprites;

    for (let i = 0; i < this.activeFlowers.length; i++) {
      const f = this.activeFlowers[i];
      if (!bearDrawn && f.y > this.bearBoss.y) {
        this.drawBearBoss(ctx);
        bearDrawn = true;
      }
      if (!playerDrawn && f.y > this.playerY) {
        this.drawPlayer(ctx, save);
        playerDrawn = true;
      }
      if (f.x < viewMinX || f.x > viewMaxX || f.y < viewMinY || f.y > viewMaxY) {
        continue;
      }
      const spKey =
        f.pollen > 0.5
          ? f.spriteKey
          : f.regrowTimer < f.regrowDuration * 0.45
            ? f.sproutKey
            : f.budKey;
      const sp = sprites.get(spKey);
      if (sp) {
        const dw = f.drawSize;
        const dh = Math.round(dw * 1.1);
        ctx.drawImage(
          sp,
          (f.x - dw * 0.5) | 0,
          (f.y - dh * 0.62) | 0,
          dw,
          dh,
        );
      }
    }
    if (!bearDrawn) this.drawBearBoss(ctx);
    if (!playerDrawn) this.drawPlayer(ctx, save);

    // 3. BSS Ability Tokens
    for (const token of this.tokens) {
      if (
        token.x < viewMinX ||
        token.x > viewMaxX ||
        token.y < viewMinY ||
        token.y > viewMaxY
      ) {
        continue;
      }
      this.drawAbilityToken(ctx, token);
    }

    // 4. Chunky 2.5D BSS Cube-Bee Swarm
    for (const bee of this.beeActors) {
      this.drawBee(ctx, bee);
    }

    // 5. Gather Waves, Shockwaves & Lightning
    for (const sa of this.swingArcs) {
      if (!sa.active) continue;
      const p = 1 - sa.life / sa.maxLife;
      ctx.save();
      ctx.translate(sa.x, sa.y);
      ctx.globalAlpha = (1 - p) * 0.72;
      ctx.strokeStyle = sa.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, sa.radius * (0.45 + p * 0.65), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const sw of this.shockwaves) {
      if (!sw.active) continue;
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = (sw.life / sw.maxLife) * 0.8;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const arc of this.lightningArcs) {
      if (!arc.active || arc.points.length < 2) continue;
      ctx.save();
      ctx.globalAlpha = arc.life / arc.maxLife;
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(arc.points[0].x, arc.points[0].y);
      for (let i = 1; i < arc.points.length; i++) {
        ctx.lineTo(arc.points[i].x, arc.points[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 6. Minimal Ambient & Square Particles
    this.drawAmbientLife(ctx, activeBiome.isNight === true);
    for (const p of this.particles) {
      if (!p.active) continue;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x | 0, p.y | 0, p.size, p.size);
    }

    // 7. Floating Text
    if (this.phase === 'playing') {
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = OUTLINE_COLOR;
      for (const ft of this.floatingTexts) {
        if (!ft.active) continue;
        const pxSize = ft.priority === 'crit' ? 19 : 14;
        ctx.font = `800 ${pxSize}px "Rubik", sans-serif`;
        ctx.lineWidth = 3.5;
        ctx.strokeText(ft.text, ft.x | 0, ft.y | 0);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x | 0, ft.y | 0);
      }
    }

    ctx.restore(); // End world-space layer

    // 8. Screen-space Honey Orbs
    for (const orb of this.orbs) {
      if (!orb.active) continue;
      const t = orb.progress;
      const inv = 1 - t;
      const x =
        inv * inv * orb.startX + 2 * inv * t * orb.ctrlX + t * t * orb.targetX;
      const y =
        inv * inv * orb.startY + 2 * inv * t * orb.ctrlY + t * t * orb.targetY;
      ctx.fillStyle = orb.color;
      ctx.beginPath();
      ctx.arc(x, y, orb.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.electricFlash > 0.02) {
      ctx.fillStyle = `rgba(186, 230, 253, ${this.electricFlash * 0.28})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  private drawBssHive(ctx: CanvasRenderingContext2D, save: GameSaveState) {
    ctx.save();
    const padPulse = 1 + Math.sin(this.elapsedSec * 3.5) * 0.04;
    ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(HIVE_PAD_X, HIVE_PAD_Y, 40 * padPulse, 20 * padPulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '800 11px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3.5;
    ctx.strokeText('УЛЕЙ · В МЁД [E]', HIVE_PAD_X, HIVE_PAD_Y + 3);
    ctx.fillStyle = '#FEF08A';
    ctx.fillText('УЛЕЙ · В МЁД [E]', HIVE_PAD_X, HIVE_PAD_Y + 3);

    const hx = HIVE_POS_X;
    const hy = HIVE_POS_Y;
    const slots = Math.max(5, Math.min(15, save.bees.length));
    const cols = 5;
    const rows = Math.ceil(slots / cols);
    const panelW = cols * 36 + 38;
    const panelH = rows * 31 + 38;

    // 2.5D Wall Drop Shadow
    ctx.fillStyle = 'rgba(18, 12, 6, 0.28)';
    ctx.beginPath();
    ctx.ellipse(hx, hy + 26, panelW * 0.54, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2.5D Raised Wooden Hive Wall Body
    ctx.fillStyle = '#B45309';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(hx - panelW * 0.5, hy - panelH + 18, panelW, panelH, 12);
    ctx.fill();
    ctx.stroke();

    // Pitched Top Timber Cornice Cap
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.roundRect(hx - panelW * 0.5 - 8, hy - panelH + 10, panelW + 16, 14, 6);
    ctx.fill();
    ctx.stroke();

    // Inner Dark Comb Frame
    ctx.fillStyle = '#451A03';
    ctx.beginPath();
    ctx.roundRect(hx - panelW * 0.5 + 9, hy - panelH + 28, panelW - 18, panelH - 18, 8);
    ctx.fill();

    for (let idx = 0; idx < slots; idx++) {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = hx - (cols - 1) * 18 + col * 36;
      const cy = hy - (row + 0.5) * 31 + 10;
      const owned = save.bees[idx];
      const sp = owned ? BEE_SPECIES[owned.speciesId] : null;

      ctx.fillStyle = sp ? sp.bodyColor : '#78350F';
      ctx.strokeStyle = sp ? '#FEF08A' : '#92400E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2 + Math.PI / 6;
        const px = cx + Math.cos(ang) * 13.5;
        const py = cy + Math.sin(ang) * 13.5;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (owned && (owned.tier ?? 1) > 1) {
        ctx.fillStyle = '#FEF9C3';
        ctx.font = '800 9px "Rubik", sans-serif';
        ctx.fillText(`★${owned.tier}`, cx, cy + 3);
      }
    }

    ctx.restore();
  }

  private drawVisibleFieldSignsAndTrees(
    ctx: CanvasRenderingContext2D,
    viewMinX: number,
    viewMaxX: number,
    viewMinY: number,
    viewMaxY: number,
  ) {
    const minSx = Math.floor((viewMinX + SECTOR_SIZE * 0.5) / SECTOR_SIZE) - 1;
    const maxSx = Math.floor((viewMaxX + SECTOR_SIZE * 0.5) / SECTOR_SIZE) + 1;
    const minSy = Math.floor((viewMinY + SECTOR_SIZE * 0.5) / SECTOR_SIZE) - 1;
    const maxSy = Math.floor((viewMaxY + SECTOR_SIZE * 0.5) / SECTOR_SIZE) + 1;

    ctx.save();
    for (let sy = minSy; sy <= maxSy; sy++) {
      for (let sx = minSx; sx <= maxSx; sx++) {
        const field = getSectorFieldMeta(sx, sy);

        // Wooden Field Signpost beside front gate
        const signX = field.fcx - 98;
        const signY = field.fcy + field.halfH + 22;
        if (
          signX >= viewMinX - 80 &&
          signX <= viewMaxX + 80 &&
          signY >= viewMinY - 40 &&
          signY <= viewMaxY + 40
        ) {
          ctx.fillStyle = '#78350F';
          ctx.strokeStyle = OUTLINE_COLOR;
          ctx.lineWidth = 2.2;
          ctx.fillRect(signX - 3, signY - 8, 6, 16);
          ctx.strokeRect(signX - 3, signY - 8, 6, 16);

          ctx.fillStyle = '#B45309';
          ctx.beginPath();
          ctx.roundRect(signX - 58, signY - 26, 116, 20, 5);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FEF3C7';
          ctx.font = '800 10px "Manrope", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(field.theme.name, signX, signY - 16);
        }

        // Single calm 2.5D Pine/Oak Tree tucked in top-right lawn corner of sector (never chaotic!)
        const tx = sx * SECTOR_SIZE + 368;
        const ty = sy * SECTOR_SIZE - 344;
        if (
          tx >= viewMinX - 40 &&
          tx <= viewMaxX + 40 &&
          ty >= viewMinY - 40 &&
          ty <= viewMaxY + 40
        ) {
          const biome = BIOMES[field.biomeIdx];
          ctx.fillStyle = 'rgba(18, 12, 6, 0.24)';
          ctx.beginPath();
          ctx.ellipse(tx, ty + 14, 24, 9, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#78350F';
          ctx.strokeStyle = OUTLINE_COLOR;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.roundRect(tx - 6, ty - 6, 12, 20, 3);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = biome.hillNear;
          ctx.beginPath();
          ctx.arc(tx, ty - 18, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = biome.groundPatch;
          ctx.beginPath();
          ctx.arc(tx - 5, ty - 24, 13, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  private drawBearBoss(ctx: CanvasRenderingContext2D) {
    if (!this.bearBoss.active || this.bearBoss.hp <= 0) return;
    const b = this.bearBoss;
    const bob = Math.sin(b.bobPhase) * 3.5;

    ctx.save();
    ctx.translate(b.x, b.y);

    // 2.5D Raised Stone Pedestal under Bear Boss
    ctx.fillStyle = '#78716C';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 34, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.translate(0, bob);
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3.0;

    ctx.fillStyle = b.hitFlash > 0 ? '#FEF3C7' : '#9A5B2F';
    ctx.beginPath();
    ctx.arc(-20, -40, 10, 0, Math.PI * 2);
    ctx.arc(20, -40, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = b.hitFlash > 0 ? '#FEF3C7' : '#B46936';
    ctx.beginPath();
    ctx.ellipse(0, 4, 30, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FCD34D';
    ctx.beginPath();
    ctx.ellipse(0, 8, 17, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = b.hitFlash > 0 ? '#FEF3C7' : '#B46936';
    ctx.beginPath();
    ctx.arc(0, -24, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.ellipse(-4, -20, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = OUTLINE_COLOR;
    ctx.beginPath();
    ctx.ellipse(-6, -23, 4, 2.8, 0, 0, Math.PI * 2);
    ctx.arc(-10, -30, 2.6, 0, Math.PI * 2);
    ctx.arc(4, -30, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-10, -43);
    ctx.lineTo(-12, -54);
    ctx.lineTo(-4, -47);
    ctx.lineTo(0, -56);
    ctx.lineTo(4, -47);
    ctx.lineTo(12, -54);
    ctx.lineTo(10, -43);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, save: GameSaveState) {
    const walkBob = this.isWalking
      ? Math.abs(Math.sin(this.runCycle)) * -5 * this.walkSpeedRatio
      : Math.sin(this.elapsedSec * 2.6) * -1.2;
    const legSwing = this.isWalking ? Math.sin(this.runCycle) * 8 * this.walkSpeedRatio : 0;

    ctx.save();
    ctx.translate(this.playerX, this.playerY);

    ctx.fillStyle = 'rgba(18, 12, 6, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0, 16, 19, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.buffs.vortexUntil > this.elapsedSec) {
      ctx.strokeStyle = '#E879F9';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, -12, 34, 19, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (this.buffs.honeyMarkUntil > this.elapsedSec) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, -16, 28, 32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.translate(0, walkBob);
    // Bigger BSS Hero (~70px tall vs ~32px dense flower tiles!)
    ctx.scale(this.playerFacing * 1.12 * this.scaleX, 1.12 * this.scaleY);

    const packScale = 1 + this.backpackPulse * 0.12;
    const fillRatio = Math.min(1, save.pollen / 1000);
    ctx.save();
    ctx.translate(-11, -13);
    ctx.scale(packScale, packScale);
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-8, -12, 14, 24, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#451A03';
    ctx.fillRect(-5, -8, 8, 16);
    if (fillRatio > 0.02) {
      const h = Math.max(2, Math.round(16 * fillRatio));
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(-5, 8 - h, 8, h);
    }
    ctx.restore();

    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(-4 - legSwing * 0.65, 16);
    ctx.moveTo(4, 4);
    ctx.lineTo(4 + legSwing * 0.65, 16);
    ctx.stroke();

    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-10, -21, 20, 26, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#92400E';
    ctx.fillRect(-9, -3, 18, 4);
    ctx.fillRect(-2, -20, 4, 17);

    ctx.fillStyle = '#FDBA74';
    ctx.beginPath();
    ctx.arc(2, -30, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.ellipse(2, -36, 14.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2, -38, 8.5, Math.PI, 0);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = OUTLINE_COLOR;
    ctx.beginPath();
    ctx.arc(6.5, -30, 1.9, 0, Math.PI * 2);
    ctx.fill();

    const armSwing =
      this.swingAnimTimer > 0
        ? Math.sin((1 - this.swingAnimTimer / 0.22) * Math.PI) * 10
        : this.isWalking
          ? Math.sin(this.runCycle) * 6
          : 0;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(8, -13);
    ctx.lineTo(13 + armSwing * 0.5, -3 - armSwing * 0.35);
    ctx.stroke();
    ctx.fillStyle = '#FDBA74';
    ctx.beginPath();
    ctx.arc(13 + armSwing * 0.5, -3 - armSwing * 0.35, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawAbilityToken(ctx: CanvasRenderingContext2D, token: AbilityTokenEntity) {
    const hover = Math.sin(token.pulse) * 4;
    ctx.save();
    ctx.translate(token.x, token.y + hover);

    ctx.fillStyle = 'rgba(18, 12, 6, 0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 18 - hover, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#24170B';
    ctx.strokeStyle = token.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-16, -16, 32, 32, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = token.color;
    ctx.strokeStyle = '#FFFBEB';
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
    } else if (token.kind === 'chain_bolt') {
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.moveTo(2, -9);
      ctx.lineTo(-5, 1);
      ctx.lineTo(0, 1);
      ctx.lineTo(-3, 9);
      ctx.lineTo(6, -1);
      ctx.lineTo(1, -1);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#E879F9';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.fillStyle = '#F5D0FE';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.font = '700 10px "Manrope", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3.2;
    ctx.strokeText(token.label, 0, -23);
    ctx.fillStyle = '#FFFBEB';
    ctx.fillText(token.label, 0, -23);

    ctx.restore();
  }

  private drawBee(ctx: CanvasRenderingContext2D, bee: BeeActor) {
    const species = BEE_SPECIES[bee.speciesId];
    const isRoyal = bee.speciesId === 'royal';
    const baseScale = isRoyal ? 1.18 : bee.speciesId === 'bomber' ? 1.02 : 0.92;
    const scale = baseScale * (1 + Math.min(0.28, (bee.tier - 1) * 0.12));
    const alt = bee.altitude;

    const shadowScale = Math.max(0.5, 1 - alt / 72);
    ctx.fillStyle = 'rgba(18, 12, 6, 0.28)';
    ctx.beginPath();
    ctx.ellipse(bee.x, bee.y + 10, 10 * shadowScale * scale, 4 * shadowScale * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isRoyal) {
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bee.x, bee.y, 145, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (bee.state === 'harvesting' && bee.targetFlowerKey !== null) {
      const target = this.activeFlowerByKey.get(bee.targetFlowerKey);
      if (target) {
        ctx.strokeStyle = species.accentColor;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(bee.x, bee.y - alt + 4);
        ctx.lineTo(target.x, target.y - 8);
        ctx.stroke();
      }
    }

    const facing = bee.vx >= -5 ? 1 : -1;
    const flap = Math.sin(bee.wingPhase) * 3.5;

    ctx.save();
    ctx.translate(bee.x, bee.y - alt);
    ctx.scale(facing * scale, scale);

    ctx.fillStyle = species.wingTint;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-4, -9 + flap * 0.45, 6.5, 4.0, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = species.bodyColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-11, -8, 22, 16, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = species.stripeColor;
    ctx.fillRect(-8, -7, 4, 14);
    ctx.fillRect(-2, -7, 4, 14);

    ctx.fillStyle = bee.speciesId === 'shocked' ? '#E0F2FE' : OUTLINE_COLOR;
    ctx.beginPath();
    ctx.arc(6.5, -2.2, 2.0, 0, Math.PI * 2);
    ctx.arc(9.5, -2.2, 1.8, 0, Math.PI * 2);
    ctx.fill();

    if (bee.speciesId === 'bomber') {
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.roundRect(4.5, -6, 6.5, 5, 2);
      ctx.fill();
      ctx.stroke();
    } else if (bee.speciesId === 'shocked') {
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.moveTo(1, -8);
      ctx.lineTo(5, -15);
      ctx.lineTo(7.5, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (isRoyal) {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-1, -8);
      ctx.lineTo(1.5, -15);
      ctx.lineTo(4.5, -10.5);
      ctx.lineTo(7, -15.5);
      ctx.lineTo(9.5, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawAmbientLife(ctx: CanvasRenderingContext2D, isNightBiome: boolean) {
    for (const bf of this.butterflies) {
      const flap = Math.abs(Math.sin(bf.wingPhase));
      ctx.fillStyle = bf.color;
      ctx.fillRect((bf.x - 4 * flap - 1) | 0, (bf.y - 2) | 0, 8 * flap + 2, 4);
    }

    if (isNightBiome) {
      ctx.fillStyle = '#FEF08A';
      for (const ff of this.fireflies) {
        if (Math.sin(ff.phase) > 0) {
          ctx.fillRect(ff.x | 0, ff.y | 0, 4, 4);
        }
      }
    }
  }
}
