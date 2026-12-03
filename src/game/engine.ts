import { BEE_SPECIES, FLOWER_COLOR_PALETTES, ZONE_THEMES } from './catalog';
import {
  addDirectHoney,
  addPollen,
  computeComboMultiplier,
  convertPollenAmount,
  getActiveSynergies,
  getBeePowerMultiplier,
  getFieldTheme,
  getGatherCoefficient,
  getLocation,
  getNet,
  getPendingRoyalJelly,
  getPrestigeMultiplier,
  getSkillLevel,
  getSkillModifiers,
  sampleFlowerColorBucket,
  sampleFlowerSpecialType,
} from './logic';
import { soundEngine } from './audio';
import type {
  AbilityKind,
  ActiveBuffs,
  BeeSpeciesId,
  FieldId,
  FlowerColorBucket,
  FlowerSpecialType,
  GamePhase,
  GameSaveState,
  HudSnapshot,
  LocationDef,
  ZoneTheme,
} from './types';

interface FlowerEntity {
  id: number;
  x: number;
  laneNorm: number;
  y: number;
  pollen: number;
  maxPollen: number;
  specialType: FlowerSpecialType;
  regrowTimer: number;
  regrowDuration: number;
  bloomPop: number;
  color: string;
  spriteKey: string;
  grayKey: string;
  size: number;
  hitFlash: number;
}

interface BgFieldHitbox {
  theme: ZoneTheme;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface BgPreviewFlower {
  nx: number;
  ny: number;
  cIdx: number;
  kind: number;
  rngBucket: number;
}

const FLOWER_COL_STEP = 23;
const FLOWER_LANES = 5;

interface AbilityTokenEntity {
  id: number;
  kind: AbilityKind;
  speciesId: BeeSpeciesId;
  x: number;
  y: number;
  label: string;
  color: string;
  life: number;
  maxLife: number;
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
  state: 'orbit' | 'seeking' | 'harvesting' | 'returning';
  targetFlowerId: number | null;
  harvestTimer: number;
  carryPollen: number;
  abilityTimer: number;
  wingPhase: number;
  orbitAngle: number;
  zigPhase: number;
  dashCooldown: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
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
  priority: 'routine' | 'important';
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

export interface EngineCallbacks {
  getSaveState: () => GameSaveState;
  setSaveState: (updater: (prev: GameSaveState) => GameSaveState) => void;
  onHudUpdate: (snapshot: HudSnapshot) => void;
}

const PARTICLE_POOL_SIZE = 240;
const FLOAT_TEXT_POOL_SIZE = 32;
const SHOCKWAVE_POOL_SIZE = 18;
const LIGHTNING_POOL_SIZE = 14;

export class SwarmCanvasEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsedSec = 0;
  private phase: GamePhase = 'title';
  private renderedPausedFrame = false;
  private flowersDirtyOrder = true;

  private width = 1280;
  private height = 720;
  private dpr = 1;

  // Player state (2D position within meadow)
  private playerX = 280;
  private playerY = 420;
  private playerNormX = 0.24;
  private playerNormY = 0.54;
  private targetNormX = 0.24;
  private targetNormY = 0.54;
  private pointerTargetActive = false;
  private runCycle = 0;
  private scaleX = 1;
  private scaleY = 1;
  private swingCooldown = 0;
  private swingAnimTimer = 0;
  private backpackPulse = 0;
  private trauma = 0;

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

  // World entities
  private scrollDistance = 0;
  private nextEntityId = 1;
  private flowers: FlowerEntity[] = [];
  private tokens: AbilityTokenEntity[] = [];
  private beeActors: BeeActor[] = [];
  private flowerSpawnAccum = 0;

  private buffs: ActiveBuffs = {
    hasteUntil: 0,
    honeyMarkUntil: 0,
    vortexUntil: 0,
  };

  // Zero-GC pools
  private particles: Particle[] = [];
  private particleCursor = 0;
  private floatingTexts: FloatingText[] = [];
  private floatCursor = 0;
  private shockwaves: Shockwave[] = [];
  private shockCursor = 0;
  private lightningArcs: LightningArc[] = [];
  private lightningCursor = 0;

  private hudSyncAccum = 0;
  private lastHudKey = '';
  private flowerSprites = new Map<string, HTMLCanvasElement>();
  private flashSprite: HTMLCanvasElement | null = null;
  private bgFieldHitboxes: BgFieldHitbox[] = [];
  private bgPreviewFlowers: BgPreviewFlower[] = [];
  private hoveredFieldId: FieldId | null = null;
  private bgHoverProgress: Record<FieldId, number> = {
    mixed: 0,
    white: 0,
    red: 0,
    blue: 0,
  };
  private prevFieldTheme: ZoneTheme | null = null;
  private fieldTransition = 1;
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
    this.buildBgPreviewSeeds();

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 3,
        color: '#FACC15',
        alpha: 1,
        life: 0,
        maxLife: 0.5,
      });
    }
    for (let i = 0; i < FLOAT_TEXT_POOL_SIZE; i++) {
      this.floatingTexts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -36,
        text: '',
        color: '#FEF08A',
        life: 0,
        maxLife: 0.9,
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
        maxLife: 0.4,
      });
    }
    for (let i = 0; i < LIGHTNING_POOL_SIZE; i++) {
      this.lightningArcs.push({
        active: false,
        points: [],
        color: '#38BDF8',
        life: 0,
        maxLife: 0.3,
      });
    }

    this.resize();
    this.syncBees(this.callbacks.getSaveState());
    this.seedInitialFlowers();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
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
    }
    if (phase === 'paused') {
      // Pausing resets active swing combo as requested
      this.comboHits = 0;
      this.comboDecayTimer = 0;
      this.lastComboTierAnnounced = 1;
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
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    const hit = this.hitTestBgField(lx, ly);
    this.hoveredFieldId = hit ? hit.theme.id : null;
    this.canvas.style.cursor = hit ? 'pointer' : 'crosshair';
    if (isDown && !hit) {
      this.steerTowardClientPoint(clientX, clientY);
    }
  }

  public handlePointerDown(clientX: number, clientY: number) {
    if (this.phase !== 'playing') return;
    const rect = this.canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    const hit = this.hitTestBgField(lx, ly);
    if (hit) {
      this.switchActiveField(hit.theme.id);
      return;
    }
    this.steerTowardClientPoint(clientX, clientY);
    this.triggerNetSwing();
  }

  public handlePointerUp() {
    this.pointerTargetActive = false;
  }

  public announceBanner(text: string, color = '#FDE047') {
    this.spawnImportantText(this.width * 0.5, this.height * 0.34, text, color, 1.35);
  }

  private getHillCrestY(box: BgFieldHitbox, idx: number, lx: number): number {
    const t = this.elapsedSec;
    const hover = this.bgHoverProgress[box.theme.id] ?? 0;
    const liftY = -hover * 4 + Math.sin(t * 0.75 + idx * 1.9) * 1.2;
    const u = Math.max(0, Math.min(1, (lx - box.x) / Math.max(1, box.w)));
    const dome = Math.pow(Math.sin(u * Math.PI), 1.35);
    const valleyY = this.height * 0.415;
    const peakOffset = idx === 1 ? this.height * 0.195 : this.height * 0.162;
    return valleyY - dome * peakOffset + liftY;
  }

  private hitTestBgField(lx: number, ly: number): BgFieldHitbox | null {
    const { topY } = this.getMeadowBounds();
    if (ly > topY || ly < this.height * 0.18) return null;
    const order = [0, 2, 1];
    for (const idx of order) {
      const box = this.bgFieldHitboxes[idx];
      if (!box) continue;
      if (lx >= box.x && lx <= box.x + box.w) {
        const crestY = this.getHillCrestY(box, idx, lx);
        if (ly >= crestY - 4) {
          return box;
        }
      }
    }
    return null;
  }

  public switchActiveField(fieldId: FieldId) {
    const current = this.callbacks.getSaveState().activeFieldId;
    if (current === fieldId) return;
    this.prevFieldTheme = getFieldTheme(current);
    this.fieldTransition = 0;
    const theme = getFieldTheme(fieldId);
    this.callbacks.setSaveState((prev) => ({
      ...prev,
      activeFieldId: fieldId,
    }));
    soundEngine.playSuccess();
    this.hoveredFieldId = null;
    this.flowers = [];
    this.tokens = [];
    this.seedInitialFlowers(fieldId);
    this.spawnParticles(this.width * 0.5, this.height * 0.52, theme.archColor, 18, 170);
    this.spawnImportantText(
      this.width * 0.5,
      this.height * 0.38,
      theme.name,
      '#FEF08A',
      1.3,
    );
    this.emitHudSnapshot();
  }

  private steerTowardClientPoint(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    const { topY, bottomY, minX, maxX } = this.getMeadowBounds();
    const normX = (localX - minX) / Math.max(1, maxX - minX);
    const normY = (localY - topY) / Math.max(1, bottomY - topY);
    this.targetNormX = Math.min(0.95, Math.max(0.05, normX));
    this.targetNormY = Math.min(0.95, Math.max(0.05, normY));
    this.pointerTargetActive = true;
  }

  public triggerNetSwing() {
    if (this.phase !== 'playing' || this.swingCooldown > 0) return;
    const state = this.callbacks.getSaveState();
    const net = getNet(state);
    const mods = getSkillModifiers(state);

    this.swingCooldown = net.cooldown;
    this.swingAnimTimer = 0.22;
    this.scaleX = 1.18;
    this.scaleY = 0.86;
    soundEngine.playSwing();

    const loc = getLocation(state);
    const coeff = getGatherCoefficient(state);
    const prestigeMult = getPrestigeMultiplier(state);
    const vortexMult = this.buffs.vortexUntil > this.elapsedSec ? 2 : 1;

    const netRange = net.range + mods.netRangeBonus;
    const rangeSq = netRange * netRange;
    const originX = this.playerX + 26;
    const originY = this.playerY;

    // Preview combo multiplier (will increment if this swing hits anything)
    const nextHits = this.comboHits + 1;
    const activeComboMult = computeComboMultiplier(nextHits, mods.comboMaxCap);

    const critRoll = Math.random() < mods.netDoubleChance ? 2 : 1;
    const swingPower =
      net.power *
      mods.netPowerMult *
      mods.globalGatherMult *
      mods.comboPollenMult *
      mods.netCritMult *
      critRoll *
      activeComboMult *
      prestigeMult *
      coeff *
      loc.pollenMultiplier *
      vortexMult;

    let hitFlowers = 0;
    let totalGathered = 0;
    let directHoneyBonus = 0;
    let hitGolden = false;
    let hitBuffFlower = false;

    for (let i = 0; i < this.flowers.length; i++) {
      const f = this.flowers[i];
      if (f.pollen <= 0.5) continue;
      const dx = f.x - originX;
      if (dx < -netRange || dx > netRange) continue;
      const dy = f.y - originY;
      if (dx * dx + dy * dy <= rangeSq) {
        hitFlowers += 1;
        const take = Math.min(f.pollen, swingPower);
        f.pollen -= take;
        f.hitFlash = 0.16;

        let yieldPollen = take;
        if (f.specialType === 'golden') {
          hitGolden = true;
          yieldPollen *= mods.goldenBonusMult;
          directHoneyBonus += Math.max(
            4,
            Math.round(yieldPollen * mods.specialDirectHoneyMult * prestigeMult),
          );
        } else if (f.specialType === 'buff') {
          hitBuffFlower = true;
          directHoneyBonus += Math.max(
            2,
            Math.round(yieldPollen * mods.specialDirectHoneyMult * 0.5),
          );
        } else if (f.specialType === 'rich') {
          yieldPollen *= 1.15;
        }

        if (f.pollen <= 0.5) {
          f.pollen = 0;
          f.regrowTimer = f.regrowDuration * mods.goldenRegrowBoost;
        }
        totalGathered += yieldPollen;
        if (hitFlowers <= 6 || i % 3 === 0) {
          this.spawnParticles(
            f.x,
            f.y,
            f.specialType === 'golden' ? '#FDE047' : f.color,
            f.specialType === 'golden' ? 5 : 2,
            100,
          );
        }
      }
    }

    let grabbedToken = false;
    for (let i = this.tokens.length - 1; i >= 0; i--) {
      const t = this.tokens[i];
      if (Math.hypot(t.x - originX, t.y - originY) <= netRange * 1.05) {
        this.activateAbilityToken(t);
        this.tokens.splice(i, 1);
        grabbedToken = true;
      }
    }

    if (hitFlowers > 0 || grabbedToken) {
      this.comboHits = nextHits;
      this.comboDecayTimer = 2.6 + mods.comboWindowBonus;

      const wholeTier = Math.floor(activeComboMult);
      if (wholeTier > this.lastComboTierAnnounced && wholeTier >= 2) {
        this.lastComboTierAnnounced = wholeTier;
        this.spawnImportantText(
          this.playerX + 18,
          this.playerY - 76,
          `КОМБО x${wholeTier}!`,
          '#FDE047',
          1.35,
        );
      }

      if (hitBuffFlower) {
        this.grantFlowerBuff(mods.buffDurationBonus);
      }

      if (hitGolden) {
        this.trauma = Math.min(1, this.trauma + 0.35);
        this.spawnShockwave(this.playerX + 24, this.playerY, 130, '#FACC15');
        this.spawnImportantText(
          this.playerX + 20,
          this.playerY - 94,
          `ЗОЛОТОЙ ЦВЕТОК! +${Math.round(totalGathered)}`,
          '#FEF08A',
          1.4,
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
          return {
            ...next,
            stats: {
              ...next.stats,
              netSwings: next.stats.netSwings + 1,
            },
          };
        });
        if (actualAdded > 0) {
          this.backpackPulse = 1;
          this.spawnRoutineGroupedText(
            this.playerX + 18,
            this.playerY - 46,
            actualAdded,
            'pollen',
            '#FEF08A',
          );
        }
      }
    } else {
      // Missing a swing resets combo
      if (this.comboHits > 0) {
        this.comboHits = 0;
        this.comboDecayTimer = 0;
        this.lastComboTierAnnounced = 1;
      }
    }
    this.emitHudSnapshot();
  }

  private grantFlowerBuff(extraDurationSec: number) {
    const roll = Math.random();
    const dur = 4.5 + extraDurationSec;
    if (roll < 0.38) {
      this.buffs.hasteUntil = Math.max(this.buffs.hasteUntil, this.elapsedSec + dur);
      this.spawnImportantText(
        this.playerX + 30,
        this.playerY - 68,
        'БАФФ: УСКОРЕНИЕ',
        '#FBBF24',
        1.25,
      );
    } else if (roll < 0.72) {
      this.buffs.honeyMarkUntil = Math.max(
        this.buffs.honeyMarkUntil,
        this.elapsedSec + dur + 1,
      );
      this.spawnImportantText(
        this.playerX + 30,
        this.playerY - 68,
        'БАФФ: МЁД +50%',
        '#F59E0B',
        1.25,
      );
    } else {
      this.buffs.vortexUntil = Math.max(
        this.buffs.vortexUntil,
        this.elapsedSec + dur,
      );
      this.spawnImportantText(
        this.playerX + 30,
        this.playerY - 68,
        'БАФФ: ВИХРЬ x2',
        '#E9D5FF',
        1.25,
      );
    }
    soundEngine.playAbility('buff');
  }

  public startConversion() {
    const state = this.callbacks.getSaveState();
    if (state.pollen <= 0) {
      this.spawnImportantText(
        this.playerX,
        this.playerY - 52,
        'Соберите пыльцу!',
        '#FDE68A',
        1.1,
      );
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
        x: this.playerX - 30 + Math.cos(angle) * 40,
        y: this.playerY + Math.sin(angle) * 40,
        vx: 0,
        vy: 0,
        state: 'orbit',
        targetFlowerId: null,
        harvestTimer: 0,
        carryPollen: 0,
        abilityTimer: idx === 0 ? 1.1 : 2.2 + idx * 1.1 + Math.random() * 1.5,
        wingPhase: Math.random() * Math.PI * 2,
        orbitAngle: angle,
        zigPhase: Math.random() * Math.PI * 2,
        dashCooldown: 0,
      };
    });
    this.beeActors = nextActors;
  }

  private buildFlowerSpriteCache() {
    if (typeof document === 'undefined') return;
    const drawStamp = (
      petalColor: string,
      accentColor: string,
      stemColor: string,
      leafColor: string,
      kind: number,
      ringColor?: string,
    ): HTMLCanvasElement => {
      const c = document.createElement('canvas');
      c.width = 40;
      c.height = 40;
      const sctx = c.getContext('2d');
      if (!sctx) return c;

      if (ringColor) {
        sctx.strokeStyle = ringColor;
        sctx.lineWidth = 2.2;
        sctx.beginPath();
        sctx.arc(20, 17, 13.5, 0, Math.PI * 2);
        sctx.stroke();
      }

      // Stem
      sctx.strokeStyle = stemColor;
      sctx.lineWidth = 2.1;
      sctx.lineCap = 'round';
      sctx.beginPath();
      sctx.moveTo(20, 36);
      sctx.lineTo(20, 20);
      sctx.stroke();

      // Leaf
      sctx.fillStyle = leafColor;
      sctx.beginPath();
      sctx.ellipse(23.5, 29, 3.8, 1.8, -0.4, 0, Math.PI * 2);
      sctx.fill();

      // Petals
      const petalCount = kind === 1 ? 4 : kind === 2 ? 6 : 5;
      const pr = kind === 2 ? 4.2 : 4.8;
      const dist = kind === 2 ? 6.0 : 6.5;
      sctx.fillStyle = petalColor;
      sctx.beginPath();
      for (let p = 0; p < petalCount; p++) {
        const ang = (p / petalCount) * Math.PI * 2 - Math.PI / 2;
        const px = 20 + Math.cos(ang) * dist;
        const py = 17 + Math.sin(ang) * dist;
        sctx.moveTo(px + pr, py);
        sctx.arc(px, py, pr, 0, Math.PI * 2);
      }
      sctx.fill();

      // Center disk
      sctx.fillStyle = accentColor;
      sctx.beginPath();
      sctx.arc(20, 17, 4.4, 0, Math.PI * 2);
      sctx.fill();

      return c;
    };

    (['white', 'red', 'blue'] as FlowerColorBucket[]).forEach((bucket) => {
      const pal = FLOWER_COLOR_PALETTES[bucket];
      pal.colors.forEach((color, cIdx) => {
        for (let k = 0; k < 3; k++) {
          this.flowerSprites.set(
            `b_${bucket}_c${cIdx}_k${k}`,
            drawStamp(color, pal.accent, '#14532D', '#166534', k),
          );
          this.flowerSprites.set(
            `rich_b_${bucket}_c${cIdx}_k${k}`,
            drawStamp(color, '#34D399', '#14532D', '#166534', k, '#6EE7B7'),
          );
          this.flowerSprites.set(
            `buff_b_${bucket}_c${cIdx}_k${k}`,
            drawStamp(color, '#C084FC', '#14532D', '#166534', k, '#A855F7'),
          );
        }
      });
    });

    for (let k = 0; k < 3; k++) {
      this.flowerSprites.set(
        `golden_k${k}`,
        drawStamp('#FDE047', '#F97316', '#854D0E', '#A16207', k, '#FEF08A'),
      );
      this.flowerSprites.set(
        `gray_k${k}`,
        drawStamp('#8B95A5', '#64748B', '#475569', '#475569', k),
      );
    }

    this.flashSprite = drawStamp('#FFFFFF', '#FEF08A', '#14532D', '#166534', 0);
  }

  private buildBgPreviewSeeds() {
    this.bgPreviewFlowers = [];
    for (let i = 0; i < 60; i++) {
      const s1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
      const s2 = Math.sin(i * 78.233 + 4.56) * 43758.5453;
      const s3 = Math.sin(i * 39.425 + 7.89) * 43758.5453;
      const fx = s1 - Math.floor(s1);
      const fy = s2 - Math.floor(s2);
      const fr = s3 - Math.floor(s3);
      this.bgPreviewFlowers.push({
        nx: 0.04 + fx * 0.92,
        ny: 0.08 + fy * 0.88,
        cIdx: i % 3,
        kind: (i + 1) % 3,
        rngBucket: fr,
      });
    }
    this.bgPreviewFlowers.sort((a, b) => a.ny - b.ny);
  }

  public notifyLocationChanged() {
    this.flowers = [];
    this.tokens = [];
    this.seedInitialFlowers();
  }

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, rect.width || window.innerWidth);
    this.height = Math.max(320, rect.height || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);

    const { topY, bottomY, minX, maxX } = this.getMeadowBounds();
    this.playerX = minX + this.playerNormX * (maxX - minX);
    this.playerY = topY + this.playerNormY * (bottomY - topY);
    this.recomputeBgFieldHitboxes();

    if (this.flowers.length > 0) {
      let maxFlowerX = -Infinity;
      for (let i = 0; i < this.flowers.length; i++) {
        if (this.flowers[i].x > maxFlowerX) maxFlowerX = this.flowers[i].x;
      }
      if (maxFlowerX < this.width + 120) {
        const save = this.callbacks.getSaveState();
        const loc = getLocation(save);
        const coeff = getGatherCoefficient(save);
        const goldenLvl = getSkillLevel(save, 'golden_sense');
        for (
          let x = maxFlowerX + FLOWER_COL_STEP;
          x < this.width + 140;
          x += FLOWER_COL_STEP
        ) {
          this.spawnFlowerColumn(x, loc, save.activeFieldId, coeff, goldenLvl);
        }
      }
    }
    if (this.phase === 'paused') {
      this.render();
    }
  }

  private getMeadowBounds() {
    const topY = this.height * 0.43;
    const bottomY = this.height * 0.86;
    const minX = Math.max(54, this.width * 0.11);
    const maxX = Math.max(minX + 120, this.width * 0.68);
    return { topY, bottomY, minX, maxX };
  }

  private recomputeBgFieldHitboxes() {
    const activeFieldId = this.callbacks.getSaveState().activeFieldId;
    const others = ZONE_THEMES.filter((z) => z.id !== activeFieldId);
    const w = this.width;
    const boxY = this.height * 0.21;
    const boxH = this.height * 0.23;
    const spans = [
      { x: -w * 0.06, w: w * 0.49 },
      { x: w * 0.2, w: w * 0.6 },
      { x: w * 0.57, w: w * 0.49 },
    ];
    this.bgFieldHitboxes = others.map((theme, idx) => ({
      theme,
      x: spans[idx]?.x ?? idx * (w / 3),
      y: boxY,
      w: spans[idx]?.w ?? w / 3,
      h: boxH,
    }));
  }

  private seedInitialFlowers(overrideFieldId?: FieldId) {
    const save = this.callbacks.getSaveState();
    const loc = getLocation(save);
    const fieldId = overrideFieldId ?? save.activeFieldId;
    const coeff = getGatherCoefficient(save);
    const goldenLvl = getSkillLevel(save, 'golden_sense');
    for (let x = 14; x < this.width + 140; x += FLOWER_COL_STEP) {
      this.spawnFlowerColumn(x, loc, fieldId, coeff, goldenLvl);
    }
  }

  private spawnFlowerColumn(
    x: number,
    loc: LocationDef,
    fieldId: FieldId,
    coeff: number,
    goldenLvl: number,
  ) {
    const bandSize = 0.92 / FLOWER_LANES;
    for (let lane = 0; lane < FLOWER_LANES; lane++) {
      const laneNorm = 0.04 + lane * bandSize + Math.random() * bandSize * 0.82;
      const jitterX = x + ((lane % 2) * 8 - 4) + (Math.random() - 0.5) * 5;
      this.spawnFlowerAtX(jitterX, loc, fieldId, coeff, goldenLvl, laneNorm);
    }
  }

  private spawnFlowerAtX(
    x: number,
    loc: LocationDef,
    fieldId: FieldId,
    coeff: number,
    goldenLvl: number,
    explicitNorm?: number,
  ) {
    const { topY, bottomY } = this.getMeadowBounds();
    const laneNorm =
      explicitNorm !== undefined ? explicitNorm : 0.03 + Math.random() * 0.94;
    const clampedNorm = Math.min(0.97, Math.max(0.03, laneNorm));
    const y = topY + clampedNorm * (bottomY - topY);

    const specialType = sampleFlowerSpecialType(goldenLvl);
    const basePollen = Math.max(4, Math.round(12 * coeff * loc.pollenMultiplier));
    const typeMult =
      specialType === 'golden'
        ? 8
        : specialType === 'rich'
          ? 3
          : specialType === 'buff'
            ? 1.8
            : 1;
    const maxPollen = Math.round(basePollen * typeMult);

    const bucket = sampleFlowerColorBucket(fieldId);
    const pal = FLOWER_COLOR_PALETTES[bucket];
    const cIdx = Math.floor(Math.random() * pal.colors.length);
    const kind = Math.floor(Math.random() * 3);

    const spriteKey =
      specialType === 'golden'
        ? `golden_k${kind}`
        : specialType === 'rich'
          ? `rich_b_${bucket}_c${cIdx}_k${kind}`
          : specialType === 'buff'
            ? `buff_b_${bucket}_c${cIdx}_k${kind}`
            : `b_${bucket}_c${cIdx}_k${kind}`;

    this.flowers.push({
      id: this.nextEntityId++,
      x,
      laneNorm: clampedNorm,
      y,
      pollen: maxPollen,
      maxPollen,
      specialType,
      regrowTimer: 0,
      regrowDuration:
        specialType === 'golden' ? 6.5 : specialType === 'normal' ? 4.3 : 5.2,
      bloomPop: 0,
      color: specialType === 'golden' ? '#FDE047' : pal.colors[cIdx],
      spriteKey,
      grayKey: `gray_k${kind}`,
      size:
        specialType === 'golden'
          ? 16.5
          : specialType === 'rich'
            ? 15
            : specialType === 'buff'
              ? 14.5
              : 11.5 + Math.random() * 3.5,
      hitFlash: 0,
    });
    this.flowersDirtyOrder = true;
  }

  private update(dt: number) {
    if (this.phase === 'paused') {
      return;
    }

    this.elapsedSec += dt;
    if (this.fieldTransition < 1) {
      this.fieldTransition = Math.min(1, this.fieldTransition + dt * 2.1);
      if (this.fieldTransition >= 1) {
        this.prevFieldTheme = null;
      }
    }
    const fieldIds: FieldId[] = ['mixed', 'white', 'red', 'blue'];
    for (let i = 0; i < fieldIds.length; i++) {
      const id = fieldIds[i];
      const target = this.hoveredFieldId === id ? 1 : 0;
      const cur = this.bgHoverProgress[id];
      this.bgHoverProgress[id] = cur + (target - cur) * Math.min(1, dt * 8);
    }

    const save = this.callbacks.getSaveState();
    const loc = getLocation(save);
    const mods = getSkillModifiers(save);

    if (
      this.beeActors.length !== save.bees.length ||
      this.beeActors.some((b, i) => b.uid !== save.bees[i]?.uid)
    ) {
      this.syncBees(save);
    }

    // Combo decay
    if (this.phase === 'playing' && this.comboHits > 0) {
      this.comboDecayTimer -= dt;
      if (this.comboDecayTimer <= 0) {
        this.comboHits = 0;
        this.comboDecayTimer = 0;
        this.lastComboTierAnnounced = 1;
      }
    }

    // Player 2D movement (up/down + side-to-side)
    const { topY, bottomY, minX, maxX } = this.getMeadowBounds();
    let dxDir = 0;
    let dyDir = 0;
    if (this.phase === 'playing') {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dyDir -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dyDir += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dxDir -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dxDir += 1;

      if (dxDir !== 0 || dyDir !== 0) {
        this.pointerTargetActive = false;
        this.playerNormX = Math.min(
          0.95,
          Math.max(0.05, this.playerNormX + dxDir * 0.56 * dt),
        );
        this.playerNormY = Math.min(
          0.95,
          Math.max(0.05, this.playerNormY + dyDir * 0.52 * dt),
        );
      } else if (this.pointerTargetActive) {
        const diffX = this.targetNormX - this.playerNormX;
        const diffY = this.targetNormY - this.playerNormY;
        const maxStepX = 0.65 * dt;
        const maxStepY = 0.6 * dt;
        this.playerNormX +=
          Math.abs(diffX) <= maxStepX ? diffX : Math.sign(diffX) * maxStepX;
        this.playerNormY +=
          Math.abs(diffY) <= maxStepY ? diffY : Math.sign(diffY) * maxStepY;
      }
    } else {
      this.playerNormX = 0.24 + Math.cos(this.elapsedSec * 0.45) * 0.03;
      this.playerNormY = 0.54 + Math.sin(this.elapsedSec * 0.65) * 0.06;
    }

    this.playerX = minX + this.playerNormX * (maxX - minX);
    this.playerY = topY + this.playerNormY * (bottomY - topY);

    const hasteActive = this.buffs.hasteUntil > this.elapsedSec;
    const stridePaceBonus = dxDir > 0 ? 1.15 : dxDir < 0 ? 0.86 : 1;
    const runSpeed =
      this.phase === 'title'
        ? 70
        : (145 + Math.min(60, save.bees.length * 4)) *
          stridePaceBonus *
          (hasteActive ? 1.4 : 1);

    this.scrollDistance += runSpeed * dt;
    this.runCycle += (runSpeed * dt) / 26;

    this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 14);
    this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 14);
    this.backpackPulse = Math.max(0, this.backpackPulse - dt * 3);
    this.trauma = Math.max(0, this.trauma - dt * 2.4);
    this.swingCooldown = Math.max(0, this.swingCooldown - dt);
    this.swingAnimTimer = Math.max(0, this.swingAnimTimer - dt);

    // Scroll, update regrowth, and compact flowers in-place
    const dxScroll = runSpeed * dt;
    const meadowHeight = bottomY - topY;
    let writeIdx = 0;
    for (let i = 0; i < this.flowers.length; i++) {
      const f = this.flowers[i];
      f.x -= dxScroll;
      f.y = topY + f.laneNorm * meadowHeight;
      if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
      if (f.bloomPop > 0) f.bloomPop = Math.max(0, f.bloomPop - dt);

      if (f.pollen <= 0 && f.regrowTimer > 0) {
        f.regrowTimer -= dt;
        if (f.regrowTimer <= 0) {
          f.regrowTimer = 0;
          f.pollen = f.maxPollen;
          f.bloomPop = 0.28;
        }
      }

      if (f.x >= -50) {
        this.flowers[writeIdx++] = f;
      }
    }
    this.flowers.length = writeIdx;

    const coeff = getGatherCoefficient(save);
    const goldenLvl = getSkillLevel(save, 'golden_sense');
    this.flowerSpawnAccum += dxScroll;
    while (this.flowerSpawnAccum >= FLOWER_COL_STEP) {
      this.flowerSpawnAccum -= FLOWER_COL_STEP;
      this.spawnFlowerColumn(
        this.width + 44,
        loc,
        save.activeFieldId,
        coeff,
        goldenLvl,
      );
    }

    // Update Ability Tokens
    if (this.phase === 'playing') {
      for (let i = this.tokens.length - 1; i >= 0; i--) {
        const token = this.tokens[i];
        token.x -= runSpeed * 0.72 * dt;
        token.life -= dt;
        token.pulse += dt * 5;

        const dist = Math.hypot(token.x - this.playerX, token.y - this.playerY);
        if (dist <= 48) {
          this.activateAbilityToken(token);
          this.tokens.splice(i, 1);
          continue;
        }
        if (token.life <= 0 || token.x < -60) {
          this.tokens.splice(i, 1);
        }
      }
    }

    // Update Bees + Synergies
    this.updateBees(dt, save, loc, hasteActive ? 1.42 : 1);

    // Update active conversion stream
    if (this.phase === 'playing' && this.converting) {
      this.convertTickTimer -= dt;
      if (this.convertTickTimer <= 0) {
        this.convertTickTimer = 0.09 / mods.convertSpeedMult;
        let gained = 0;
        let finished = false;
        this.callbacks.setSaveState((prev) => {
          if (prev.pollen <= 0) {
            finished = true;
            return prev;
          }
          const batch = Math.max(14, prev.pollen * 0.22);
          const res = convertPollenAmount(prev, batch, this.buffs, this.elapsedSec);
          gained = res.honeyGained;
          if (res.state.pollen <= 0) {
            finished = true;
          }
          return res.state;
        });
        if (gained > 0) {
          soundEngine.playConvertTick();
          this.spawnParticles(this.playerX - 16, this.playerY - 12, '#F59E0B', 3, 90);
          this.spawnRoutineGroupedText(
            this.playerX - 10,
            this.playerY - 56,
            gained,
            'honey',
            '#FBBF24',
          );
        }
        if (finished) {
          this.converting = false;
        }
      }
    }

    this.updateEffects(dt);

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.1) {
      this.hudSyncAccum = 0;
      this.emitHudSnapshot();
    }
  }

  private updateBees(
    dt: number,
    save: GameSaveState,
    loc: LocationDef,
    hasteMult: number,
  ) {
    const mods = getSkillModifiers(save);
    const prestigeMult = getPrestigeMultiplier(save);
    const vortexMult = this.buffs.vortexUntil > this.elapsedSec ? 2 : 1;
    const activeSynergies = getActiveSynergies(save.bees);

    this.chainExplosionCooldown = Math.max(0, this.chainExplosionCooldown - dt);
    this.stormHasteCooldown = Math.max(0, this.stormHasteCooldown - dt);
    this.goldenAlchemyCooldown = Math.max(0, this.goldenAlchemyCooldown - dt);

    let pollenDeliveredThisFrame = 0;

    for (let i = 0; i < this.beeActors.length; i++) {
      const bee = this.beeActors[i];
      const species = BEE_SPECIES[bee.speciesId];
      bee.wingPhase += dt * (bee.speciesId === 'shocked' ? 48 : 34);
      bee.orbitAngle += dt * (bee.speciesId === 'royal' ? 1.55 : 2.1);
      bee.zigPhase += dt * 9.5;
      bee.dashCooldown = Math.max(0, bee.dashCooldown - dt);

      const moveSpeed =
        255 * species.gatherSpeed * mods.wingSpeedMult * hasteMult;

      if (this.phase === 'playing') {
        bee.abilityTimer -=
          dt *
          mods.abilityPowerMult *
          loc.abilitySpawnBonus *
          (1 + (bee.tier - 1) * 0.18) *
          (hasteMult > 1 ? 1.2 : 1);
        if (bee.abilityTimer <= 0) {
          bee.abilityTimer = species.abilityCooldown * (0.85 + Math.random() * 0.3);
          this.spawnAbilityTokenAhead(bee);
          if (Math.random() < mods.doubleTokenChance) {
            this.spawnAbilityTokenAhead(bee);
          }
        }
      }

      if (this.phase === 'title') {
        const targetX = this.playerX - 20 + Math.cos(bee.orbitAngle + i) * 44;
        const targetY = this.playerY - 22 + Math.sin(bee.orbitAngle * 1.3 + i) * 34;
        this.steerBeeBySpecies(bee, targetX, targetY, moveSpeed * 0.8, dt);
        bee.state = 'orbit';
        continue;
      }

      if (bee.state === 'orbit' || bee.state === 'seeking') {
        let target =
          bee.targetFlowerId !== null
            ? this.flowers.find((f) => f.id === bee.targetFlowerId)
            : undefined;

        if (!target || target.pollen <= 0.5 || target.x < this.playerX - 90) {
          target = this.pickFlowerForBee(bee);
          bee.targetFlowerId = target ? target.id : null;
        }

        if (!target) {
          // Species-specific idle flight patterns around player
          let idleX = this.playerX + Math.cos(bee.orbitAngle) * 36;
          let idleY = this.playerY - 24 + Math.sin(bee.orbitAngle) * 28;
          if (bee.speciesId === 'basic') {
            // Figure-8 patrol
            idleX = this.playerX + Math.sin(bee.orbitAngle) * 44;
            idleY = this.playerY - 24 + Math.sin(bee.orbitAngle * 2) * 24;
          } else if (bee.speciesId === 'royal') {
            idleX = this.playerX + Math.cos(bee.orbitAngle) * 62;
            idleY = this.playerY - 46 + Math.sin(bee.orbitAngle) * 20;
          }
          this.steerBeeBySpecies(bee, idleX, idleY, moveSpeed, dt);
          bee.state = 'orbit';
        } else {
          bee.state = 'seeking';
          // Shocked bee can lightning-blink when target is far
          if (
            bee.speciesId === 'shocked' &&
            bee.dashCooldown <= 0 &&
            Math.hypot(target.x - bee.x, target.y - 10 - bee.y) > 130
          ) {
            const oldX = bee.x;
            const oldY = bee.y;
            bee.x = target.x - 16;
            bee.y = target.y - 18;
            bee.dashCooldown = 1.6;
            this.spawnLightning(
              [
                { x: oldX, y: oldY },
                { x: bee.x, y: bee.y },
              ],
              '#38BDF8',
            );
          } else {
            this.steerBeeBySpecies(bee, target.x, target.y - 12, moveSpeed, dt);
          }

          if (Math.hypot(bee.x - target.x, bee.y - (target.y - 12)) < 19) {
            bee.state = 'harvesting';
            bee.harvestTimer = 0.28 / (species.gatherSpeed * hasteMult);
          }
        }
      } else if (bee.state === 'harvesting') {
        const target = this.flowers.find((f) => f.id === bee.targetFlowerId);
        if (!target || target.pollen <= 0.5) {
          bee.state = 'orbit';
          continue;
        }
        this.steerBeeBySpecies(bee, target.x, target.y - 12, moveSpeed * 0.45, dt);
        bee.harvestTimer -= dt;
        if (bee.harvestTimer <= 0) {
          const owned = save.bees[i];
          const beePowerMult = owned ? getBeePowerMultiplier(owned) : 1;
          const coeff = getGatherCoefficient(save);
          const want =
            species.gatherAmount *
            beePowerMult *
            mods.globalGatherMult *
            prestigeMult *
            coeff *
            loc.pollenMultiplier *
            vortexMult;
          const taken = Math.min(target.pollen, want);
          target.pollen -= taken;
          if (target.pollen <= 0.5) {
            target.pollen = 0;
            target.regrowTimer = target.regrowDuration * mods.goldenRegrowBoost;
          }
          target.hitFlash = 0.12;
          bee.carryPollen = taken;
          bee.state = 'returning';
          bee.targetFlowerId = null;
          // Bomber rebounds slightly upward after slamming a flower
          if (bee.speciesId === 'bomber') {
            bee.y -= 14;
          }
          this.spawnParticles(target.x, target.y, target.color, 2, 70);
        }
      } else if (bee.state === 'returning') {
        const packX = this.playerX - 10;
        const packY = this.playerY - 12;
        this.steerBeeBySpecies(
          bee,
          packX,
          packY,
          moveSpeed * 1.15 * mods.beeReturnMult,
          dt,
        );
        if (Math.hypot(bee.x - packX, bee.y - packY) < 22) {
          pollenDeliveredThisFrame += bee.carryPollen;
          bee.carryPollen = 0;
          bee.state = 'orbit';
        }
      }
    }

    // Swarm Synergies in flight
    if (this.phase === 'playing') {
      // 1. Chain Explosion: Bomber + Shocked near each other
      if (
        this.chainExplosionCooldown <= 0 &&
        activeSynergies.some((s) => s.id === 'chain_explosion')
      ) {
        const bombers = this.beeActors.filter((b) => b.speciesId === 'bomber');
        const shockeds = this.beeActors.filter((b) => b.speciesId === 'shocked');
        let pairMid: { x: number; y: number } | null = null;
        for (const b of bombers) {
          for (const s of shockeds) {
            if (Math.hypot(b.x - s.x, b.y - s.y) <= 135) {
              pairMid = { x: (b.x + s.x) * 0.5, y: (b.y + s.y) * 0.5 };
              break;
            }
          }
          if (pairMid) break;
        }
        if (pairMid) {
          this.chainExplosionCooldown = 6.2;
          this.triggerChainExplosionSynergy(pairMid.x, pairMid.y, save, loc);
        }
      }

      // 2. Storm Haste: Basic + Shocked while haste active
      if (
        this.stormHasteCooldown <= 0 &&
        hasteMult > 1 &&
        activeSynergies.some((s) => s.id === 'storm_haste')
      ) {
        this.stormHasteCooldown = 2.6;
        const sparkTarget = this.flowers.find(
          (f) => f.pollen > 0.5 && f.x > this.playerX && f.x < this.width - 80,
        );
        if (sparkTarget) {
          const coeff = getGatherCoefficient(save);
          const take = Math.min(
            sparkTarget.pollen,
            14 * mods.synergyPowerMult * coeff * loc.pollenMultiplier,
          );
          sparkTarget.pollen -= take;
          if (sparkTarget.pollen <= 0.5) {
            sparkTarget.pollen = 0;
            sparkTarget.regrowTimer = sparkTarget.regrowDuration;
          }
          sparkTarget.hitFlash = 0.2;
          this.spawnLightning(
            [
              { x: this.playerX, y: this.playerY - 14 },
              { x: sparkTarget.x, y: sparkTarget.y },
            ],
            '#38BDF8',
          );
          pollenDeliveredThisFrame += take;
        }
      }

      // 3. Golden Alchemy: Honey + Royal periodic nectar pulse
      if (
        this.goldenAlchemyCooldown <= 0 &&
        activeSynergies.some((s) => s.id === 'golden_alchemy')
      ) {
        this.goldenAlchemyCooldown = 7.5;
        const bonus = Math.max(
          5,
          Math.round(8 * mods.synergyPowerMult * getPrestigeMultiplier(save)),
        );
        this.callbacks.setSaveState((prev) => addDirectHoney(prev, bonus));
        this.spawnParticles(this.playerX, this.playerY - 22, '#F59E0B', 10, 110);
        this.spawnRoutineGroupedText(
          this.playerX - 10,
          this.playerY - 62,
          bonus,
          'honey',
          '#FBBF24',
        );
      }
    }

    if (pollenDeliveredThisFrame > 0) {
      let added = 0;
      this.callbacks.setSaveState((prev) => {
        const res = addPollen(prev, pollenDeliveredThisFrame);
        added = res.added;
        return res.state;
      });
      if (added > 0) {
        this.backpackPulse = 0.6;
        soundEngine.playGather(1);
        this.spawnRoutineGroupedText(
          this.playerX - 14,
          this.playerY - 38,
          added,
          'pollen',
          '#FDE68A',
        );
      }
    }
  }

  private triggerChainExplosionSynergy(
    cx: number,
    cy: number,
    save: GameSaveState,
    loc: LocationDef,
  ) {
    const mods = getSkillModifiers(save);
    const coeff = getGatherCoefficient(save);
    const prestigeMult = getPrestigeMultiplier(save);
    const candidates = this.flowers
      .filter((f) => f.pollen > 0.5 && f.x > this.playerX - 60)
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
      prestigeMult *
      coeff *
      loc.pollenMultiplier;

    for (const f of candidates) {
      points.push({ x: f.x, y: f.y });
      const take = Math.min(f.pollen, hitAmount);
      f.pollen -= take;
      if (f.pollen <= 0.5) {
        f.pollen = 0;
        f.regrowTimer = f.regrowDuration * mods.goldenRegrowBoost;
      }
      f.hitFlash = 0.24;
      totalSynergyPollen += take;
      this.spawnShockwave(f.x, f.y, 75, '#FB7185');
      this.spawnParticles(f.x, f.y, '#FB7185', 6, 140);
    }

    this.spawnLightning(points, '#38BDF8');
    this.trauma = Math.min(1, this.trauma + 0.45);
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

    this.spawnImportantText(
      cx,
      cy - 34,
      `ЦЕПНОЙ ВЗРЫВ! +${Math.round(totalSynergyPollen)}`,
      '#FDA4AF',
      1.38,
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
      // Snappy zig-zag perpendicular jitter
      const zig = Math.sin(bee.zigPhase * 2.1) * 0.48;
      const px = -ny;
      const py = nx;
      nx += px * zig;
      ny += py * zig;
    } else if (bee.speciesId === 'bomber') {
      // Heavy arc-swoop (arcs up slightly when far, dives sharply when near)
      if (dist > 45) {
        ny -= 0.25;
      } else {
        ny += 0.22;
      }
    } else if (bee.speciesId === 'honey') {
      // Smooth wave gliding
      ny += Math.sin(bee.zigPhase * 0.55) * 0.28;
    } else if (bee.speciesId === 'royal') {
      // High sweeping glide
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

  private pickFlowerForBee(bee: BeeActor): FlowerEntity | undefined {
    let best: FlowerEntity | undefined;
    let bestScore = Infinity;
    const minX = this.playerX - 40;
    const maxX = this.width - 40;
    const frontX = this.playerX + 30;
    for (let i = 0; i < this.flowers.length; i++) {
      const f = this.flowers[i];
      if (f.pollen <= 0.5 || f.x < minX || f.x > maxX) {
        continue;
      }
      const dx = f.x - bee.x;
      const dy = f.y - bee.y;
      let score = dx * dx + dy * dy + (f.x < frontX ? 6400 : 0);
      // Royal bee prefers golden/rich/buff flowers; Honey bee stays closer to player
      if (bee.speciesId === 'royal') {
        if (f.specialType === 'golden') score *= 0.25;
        else if (f.specialType !== 'normal') score *= 0.55;
      } else if (bee.speciesId === 'honey') {
        score += Math.hypot(f.x - this.playerX, f.y - this.playerY) * 18;
      }
      if (score < bestScore) {
        bestScore = score;
        best = f;
      }
    }
    return best;
  }

  private spawnAbilityTokenAhead(bee: BeeActor) {
    if (this.tokens.length >= 5) return;
    const species = BEE_SPECIES[bee.speciesId];
    const { topY, bottomY } = this.getMeadowBounds();
    const lanes = [0.16, 0.34, 0.52, 0.7, 0.86];
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    const y = topY + lane * (bottomY - topY);
    const x = Math.min(
      this.width - 70,
      Math.max(this.playerX + 260, this.playerX + 300 + Math.random() * 190),
    );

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
      life: 7.5,
      maxLife: 7.5,
      pulse: 0,
    });

    this.spawnParticles(x, y, species.accentColor, 6, 80);
  }

  private activateAbilityToken(token: AbilityTokenEntity) {
    const save = this.callbacks.getSaveState();
    const loc = getLocation(save);
    const mods = getSkillModifiers(save);
    const prestigeMult = getPrestigeMultiplier(save);
    const vortexMult = this.buffs.vortexUntil > this.elapsedSec ? 2 : 1;

    this.callbacks.setSaveState((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        abilitiesTriggered: prev.stats.abilitiesTriggered + 1,
      },
    }));

    if (token.kind === 'haste') {
      this.buffs.hasteUntil = Math.max(
        this.buffs.hasteUntil,
        this.elapsedSec + 8 + mods.buffDurationBonus,
      );
      soundEngine.playAbility('buff');
      this.spawnImportantText(token.x, token.y - 26, 'Ускорение роя!', '#FBBF24', 1.25);
      this.spawnParticles(token.x, token.y, '#FBBF24', 14, 150);
    } else if (token.kind === 'bomb') {
      soundEngine.playAbility('bomb');
      this.trauma = Math.min(1, this.trauma + 0.5);
      this.spawnShockwave(token.x, token.y, 220, '#FB7185');
      this.spawnParticles(token.x, token.y, '#FB7185', 20, 210);

      let burstPollen = 0;
      const coeff = getGatherCoefficient(save);
      const rSq = 220 * 220;
      const burstAmount =
        26 *
        mods.abilityPowerMult *
        mods.globalGatherMult *
        prestigeMult *
        coeff *
        loc.pollenMultiplier *
        vortexMult;
      for (let i = 0; i < this.flowers.length; i++) {
        const f = this.flowers[i];
        if (f.pollen <= 0.5) continue;
        const dx = f.x - token.x;
        if (dx < -220 || dx > 220) continue;
        const dy = f.y - token.y;
        if (dx * dx + dy * dy <= rSq) {
          const take = Math.min(f.pollen, burstAmount);
          f.pollen -= take;
          if (f.pollen <= 0.5) {
            f.pollen = 0;
            f.regrowTimer = f.regrowDuration * mods.goldenRegrowBoost;
          }
          f.hitFlash = 0.2;
          burstPollen += take;
        }
      }
      if (burstPollen > 0) {
        this.callbacks.setSaveState((prev) => addPollen(prev, burstPollen).state);
        this.backpackPulse = 1;
        this.spawnImportantText(
          token.x,
          token.y - 26,
          `Бум! +${Math.round(burstPollen)}`,
          '#FDA4AF',
          1.25,
        );
      }
    } else if (token.kind === 'honey_mark') {
      this.buffs.honeyMarkUntil = Math.max(
        this.buffs.honeyMarkUntil,
        this.elapsedSec + 10 + mods.buffDurationBonus,
      );
      soundEngine.playAbility('buff');
      let bonusHoney = 0;
      this.callbacks.setSaveState((prev) => {
        if (prev.pollen <= 0) return prev;
        const instantAmt = Math.max(4, prev.pollen * 0.25);
        const conv = convertPollenAmount(
          prev,
          instantAmt,
          this.buffs,
          this.elapsedSec,
        );
        bonusHoney = conv.honeyGained;
        return conv.state;
      });
      this.spawnImportantText(
        token.x,
        token.y - 26,
        bonusHoney > 0 ? `Метка! +${bonusHoney} мёда` : 'Медовая метка +50%',
        '#F59E0B',
        1.25,
      );
      this.spawnParticles(token.x, token.y, '#F59E0B', 14, 150);
    } else if (token.kind === 'chain_bolt') {
      soundEngine.playAbility('bolt');
      const coeff = getGatherCoefficient(save);
      const candidates = this.flowers
        .filter((f) => f.pollen > 0.5 && f.x > this.playerX - 40)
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
          30 *
            mods.abilityPowerMult *
            mods.globalGatherMult *
            prestigeMult *
            coeff *
            loc.pollenMultiplier *
            vortexMult,
        );
        f.pollen -= take;
        if (f.pollen <= 0.5) {
          f.pollen = 0;
          f.regrowTimer = f.regrowDuration * mods.goldenRegrowBoost;
        }
        f.hitFlash = 0.22;
        boltPollen += take;
        this.spawnParticles(f.x, f.y, '#38BDF8', 4, 120);
      }
      this.spawnLightning(points, '#38BDF8');
      if (boltPollen > 0) {
        this.callbacks.setSaveState((prev) => addPollen(prev, boltPollen).state);
        this.backpackPulse = 1;
        this.spawnImportantText(
          token.x,
          token.y - 26,
          `Разряд! +${Math.round(boltPollen)}`,
          '#7DD3FC',
          1.25,
        );
      }
    } else if (token.kind === 'petal_vortex') {
      this.buffs.vortexUntil = Math.max(
        this.buffs.vortexUntil,
        this.elapsedSec + 10 + mods.buffDurationBonus,
      );
      soundEngine.playAbility('buff');
      this.spawnShockwave(token.x, token.y, 175, '#C084FC');
      this.spawnImportantText(
        token.x,
        token.y - 26,
        'Цветочный вихрь x2!',
        '#E9D5FF',
        1.25,
      );
      this.spawnParticles(token.x, token.y, '#C084FC', 18, 165);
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
      p.vy = Math.sin(angle) * mag - 25;
      p.radius = 2.4 + Math.random() * 3.0;
      p.color = color;
      p.maxLife = 0.35 + Math.random() * 0.25;
      p.life = p.maxLife;
      p.alpha = 1;
    }
  }

  private resolveFloatY(x: number, baseY: number): number {
    let y = baseY;
    for (let pass = 0; pass < 4; pass++) {
      let shifted = false;
      for (let i = 0; i < this.floatingTexts.length; i++) {
        const other = this.floatingTexts[i];
        if (!other.active) continue;
        if (Math.abs(other.x - x) < 105 && Math.abs(other.y - y) < 26) {
          y -= 28;
          shifted = true;
        }
      }
      if (!shifted) break;
    }
    return Math.max(85, y);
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

    // Coalesce with an existing active routine popup of the same groupKey
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const existing = this.floatingTexts[i];
      if (
        existing.active &&
        existing.priority === 'routine' &&
        existing.groupKey === groupKey &&
        existing.life > 0.18
      ) {
        existing.numericValue += rounded;
        existing.text =
          groupKey === 'honey'
            ? `+${existing.numericValue} мёда`
            : `+${existing.numericValue}`;
        existing.life = Math.min(existing.maxLife, existing.life + 0.35);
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
    ft.maxLife = 0.72;
    ft.life = ft.maxLife;
    ft.scale = 0.88;
    ft.priority = 'routine';
    ft.groupKey = groupKey;
  }

  private spawnImportantText(
    x: number,
    y: number,
    text: string,
    color: string,
    scale = 1.3,
  ) {
    const ft = this.floatingTexts[this.floatCursor];
    this.floatCursor = (this.floatCursor + 1) % FLOAT_TEXT_POOL_SIZE;
    ft.active = true;
    ft.x = Math.min(this.width - 110, Math.max(110, x));
    ft.y = this.resolveFloatY(ft.x, y);
    ft.vy = -28;
    ft.text = text;
    ft.color = color;
    ft.maxLife = 1.15;
    ft.life = ft.maxLife;
    ft.scale = scale;
    ft.priority = 'important';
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
    sw.maxLife = 0.38;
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
      p.vy += 180 * dt;
      p.alpha = p.life / p.maxLife;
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
  }

  public emitHudSnapshot() {
    const save = this.callbacks.getSaveState();
    const field = getFieldTheme(save.activeFieldId);
    const coeff = getGatherCoefficient(save);
    const mods = getSkillModifiers(save);
    const comboMult = computeComboMultiplier(this.comboHits, mods.comboMaxCap);
    const maxWindow = 2.6 + mods.comboWindowBonus;
    const comboTimerRatio =
      this.comboHits > 0 ? Math.max(0, Math.min(1, this.comboDecayTimer / maxWindow)) : 0;

    const hasteSec = Math.max(0, this.buffs.hasteUntil - this.elapsedSec);
    const honeyMarkSec = Math.max(0, this.buffs.honeyMarkUntil - this.elapsedSec);
    const vortexSec = Math.max(0, this.buffs.vortexUntil - this.elapsedSec);
    const pending = getPendingRoyalJelly(save);

    const key = `${Math.round(save.honey)}|${Math.round(save.pollen)}|${save.royalJelly}|${save.prestigeCount}|${pending}|${save.bees.length}|${field.id}|${coeff}|${this.converting}|${this.comboHits}|${comboTimerRatio.toFixed(1)}|${hasteSec.toFixed(1)}|${honeyMarkSec.toFixed(1)}|${vortexSec.toFixed(1)}`;
    if (key === this.lastHudKey) return;
    this.lastHudKey = key;

    this.callbacks.onHudUpdate({
      honey: save.honey,
      pollen: save.pollen,
      royalJelly: save.royalJelly,
      prestigeCount: save.prestigeCount,
      beeCount: save.bees.length,
      locationName: field.name,
      pollenMultiplier: coeff,
      gatherCoeff: coeff,
      comboHits: this.comboHits,
      comboMult,
      comboTimerRatio,
      activeBuffs: {
        hasteSec,
        honeyMarkSec,
        vortexSec,
      },
      converting: this.converting,
    });
  }

  private render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const save = this.callbacks.getSaveState();
    const activeField = getFieldTheme(save.activeFieldId);
    this.recomputeBgFieldHitboxes();

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    if (this.trauma > 0.01) {
      const shake = this.trauma * this.trauma * 10;
      ctx.translate(
        (Math.random() - 0.5) * 2 * shake,
        (Math.random() - 0.5) * 2 * shake,
      );
    }

    // 1. Sky
    const transT =
      this.fieldTransition < 1
        ? this.fieldTransition * this.fieldTransition * (3 - 2 * this.fieldTransition)
        : 1;
    const drawSky = (field: ZoneTheme, alpha: number) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.45);
      skyGrad.addColorStop(0, field.skyTop);
      skyGrad.addColorStop(1, field.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h * 0.45);
      ctx.restore();
    };
    if (this.prevFieldTheme && transT < 1) {
      drawSky(this.prevFieldTheme, 1);
      drawSky(activeField, transT);
    } else {
      drawSky(activeField, 1);
    }

    ctx.fillStyle = 'rgba(254, 249, 195, 0.50)';
    ctx.beginPath();
    ctx.arc(w * 0.86, h * 0.12, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(w * 0.86, h * 0.12, 26, 0, Math.PI * 2);
    ctx.fill();

    this.drawClouds(ctx, w, h);
    this.drawParallaxHills(ctx, w, h, h * 0.25, 0.16, activeField.hillFar, 22);
    this.drawBackgroundFieldTerraces(ctx);

    const { topY, bottomY } = this.getMeadowBounds();
    if (this.prevFieldTheme && transT < 1) {
      this.drawActiveMeadowGround(ctx, w, h, topY, this.prevFieldTheme, 1);
      this.drawActiveMeadowGround(ctx, w, h, topY, activeField, transT);
    } else {
      this.drawActiveMeadowGround(ctx, w, h, topY, activeField, 1);
    }

    // Subtle dimming scrim over meadow grass so foreground actors & special flowers pop
    ctx.fillStyle = 'rgba(8, 28, 15, 0.20)';
    ctx.fillRect(0, topY - 14, w, h - (topY - 14));

    this.drawTrackGrooves(ctx, w, topY, bottomY);

    // 2. Depth-sorted Flowers & Player
    if (this.flowersDirtyOrder) {
      this.flowers.sort((a, b) => a.laneNorm - b.laneNorm);
      this.flowersDirtyOrder = false;
    }
    let playerDrawn = false;
    for (let i = 0; i < this.flowers.length; i++) {
      const f = this.flowers[i];
      if (!playerDrawn && f.y > this.playerY) {
        this.drawPlayer(ctx, save);
        playerDrawn = true;
      }
      this.drawFlower(ctx, f);
    }
    if (!playerDrawn) {
      this.drawPlayer(ctx, save);
    }

    // 3. Ability tokens
    for (const token of this.tokens) {
      this.drawAbilityToken(ctx, token);
    }

    // 4. Bee Swarm
    for (const bee of this.beeActors) {
      this.drawBee(ctx, bee);
    }

    // 5. Shockwaves & Lightning
    for (const sw of this.shockwaves) {
      if (!sw.active) continue;
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = (sw.life / sw.maxLife) * 0.85;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const arc of this.lightningArcs) {
      if (!arc.active || arc.points.length < 2) continue;
      ctx.save();
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 4;
      ctx.globalAlpha = arc.life / arc.maxLife;
      ctx.beginPath();
      ctx.moveTo(arc.points[0].x, arc.points[0].y);
      for (let i = 1; i < arc.points.length; i++) {
        const mx = (arc.points[i - 1].x + arc.points[i].x) / 2;
        const my =
          (arc.points[i - 1].y + arc.points[i].y) / 2 +
          (Math.random() - 0.5) * 18;
        ctx.lineTo(mx, my);
        ctx.lineTo(arc.points[i].x, arc.points[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 6. Particles
    for (const p of this.particles) {
      if (!p.active) continue;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Grouped & Prioritized Floating Text
    if (this.phase === 'playing') {
      for (const ft of this.floatingTexts) {
        if (!ft.active) continue;
        const lifeFrac = ft.life / ft.maxLife;
        const alpha =
          ft.priority === 'routine'
            ? Math.min(0.85, lifeFrac * 1.2)
            : Math.min(1, lifeFrac * 1.5);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font =
          ft.priority === 'important'
            ? `800 ${Math.round(16 * ft.scale)}px "Rubik", sans-serif`
            : `700 ${Math.round(14 * ft.scale)}px "Rubik", sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = ft.priority === 'important' ? 5 : 3;
        ctx.strokeStyle = 'rgba(18, 12, 5, 0.92)';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }
    }

    // Haste speed lines
    if (this.phase === 'playing' && this.buffs.hasteUntil > this.elapsedSec) {
      ctx.save();
      ctx.strokeStyle = 'rgba(254, 249, 195, 0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const ly = topY + ((i * 73 + this.elapsedSec * 90) % (bottomY - topY));
        const lx = w - ((this.elapsedSec * 900 + i * 240) % (w + 180));
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + 75, ly);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawClouds(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    const span = w + 300;
    for (let i = 0; i < 5; i++) {
      const cx =
        (((i * 310 - this.scrollDistance * 0.06) % span) + span) % span - 140;
      const cy = h * (0.08 + (i % 3) * 0.055);
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.moveTo(cx + 52, cy - 8);
      ctx.arc(cx + 22, cy - 8, 30, 0, Math.PI * 2);
      ctx.moveTo(cx + 70, cy);
      ctx.arc(cx + 48, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawParallaxHills(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    baseY: number,
    speedFactor: number,
    color: string,
    amp: number,
  ) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    const offset = this.scrollDistance * speedFactor;
    for (let x = 0; x <= w + 72; x += 72) {
      const worldX = x + offset;
      const y =
        baseY +
        Math.sin(worldX * 0.0055) * amp +
        Math.cos(worldX * 0.011) * (amp * 0.4);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawTrackGrooves(
    ctx: CanvasRenderingContext2D,
    w: number,
    topY: number,
    bottomY: number,
  ) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.lineWidth = 2;
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      const y = topY + (r / (rows - 1)) * (bottomY - topY);
      ctx.setLineDash([24, 28]);
      ctx.lineDashOffset = (this.scrollDistance * 1.0) % 52;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawBackgroundFieldTerraces(ctx: CanvasRenderingContext2D) {
    const t = this.elapsedSec;
    const { topY } = this.getMeadowBounds();
    const activeField = getFieldTheme(this.callbacks.getSaveState().activeFieldId);
    const count = this.bgFieldHitboxes.length;
    if (count === 0) return;

    const drawOrder = count >= 3 ? [1, 0, 2] : [0, 1];
    const nearY = topY + 6;

    for (const idx of drawOrder) {
      const box = this.bgFieldHitboxes[idx];
      if (!box) continue;
      const hover = this.bgHoverProgress[box.theme.id] ?? 0;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(box.x, nearY);
      const steps = 22;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const px = box.x + u * box.w;
        const py = this.getHillCrestY(box, idx, px);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(box.x + box.w, nearY);
      ctx.closePath();

      const peakY = this.getHillCrestY(box, idx, box.x + box.w * 0.5);
      ctx.globalAlpha = (idx === 1 ? 0.68 : 0.76) + hover * 0.22;
      const grad = ctx.createLinearGradient(0, peakY, 0, nearY);
      grad.addColorStop(0, box.theme.hillFar);
      grad.addColorStop(0.42, box.theme.hillNear);
      grad.addColorStop(1, box.theme.groundTop);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.lineWidth = 1.2 + hover * 1.6;
      ctx.strokeStyle =
        hover > 0.04
          ? `rgba(254, 240, 138, ${0.18 + hover * 0.52})`
          : 'rgba(255, 255, 255, 0.16)';
      ctx.stroke();

      ctx.clip();

      const hazeGrad = ctx.createLinearGradient(0, peakY - 4, 0, nearY);
      hazeGrad.addColorStop(0, activeField.skyBottom);
      hazeGrad.addColorStop(0.55, 'rgba(224, 242, 254, 0.22)');
      hazeGrad.addColorStop(1, 'rgba(224, 242, 254, 0.02)');
      ctx.globalAlpha = Math.max(0.14, (idx === 1 ? 0.46 : 0.36) - hover * 0.22);
      ctx.fillStyle = hazeGrad;
      ctx.fillRect(box.x, peakY - 8, box.w, nearY - peakY + 12);

      if (hover > 0.02) {
        ctx.globalAlpha = hover * 0.14;
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(box.x, peakY - 8, box.w, nearY - peakY + 12);
      }

      for (let i = 0; i < this.bgPreviewFlowers.length; i++) {
        const pf = this.bgPreviewFlowers[i];
        const bucket = sampleFlowerColorBucket(box.theme.id, pf.rngBucket);
        const sprite = this.flowerSprites.get(
          `b_${bucket}_c${pf.cIdx}_k${pf.kind}`,
        );
        if (!sprite) continue;

        const u = 0.05 + pf.nx * 0.9;
        const baseX = box.x + u * box.w;
        const crestAtU = this.getHillCrestY(box, idx, baseX) + 5;
        const spanAtU = Math.max(12, nearY - crestAtU);

        const d = pf.ny;
        const perspD = d * d * 0.42 + d * 0.58;
        const swayX =
          Math.sin(t * 1.45 + u * 10 + d * 4 + idx) *
          (0.9 + perspD * 1.3 + hover * 0.7);
        const swayY = Math.cos(t * 1.05 + u * 7 + idx) * (0.4 + perspD * 0.5);

        const fx = baseX + swayX;
        const fy = crestAtU + perspD * spanAtU + swayY;
        const fSize = (idx === 1 ? 6.5 : 7.5) + perspD * 9.5;

        ctx.globalAlpha =
          (0.36 + perspD * 0.44) * ((idx === 1 ? 0.76 : 0.86) + hover * 0.14);
        ctx.drawImage(
          sprite,
          fx - fSize * 0.5,
          fy - fSize * 0.78,
          fSize,
          fSize,
        );
      }

      ctx.fillStyle = '#FEF9C3';
      for (let m = 0; m < 5; m++) {
        const mu = 0.22 + m * 0.14;
        const mx =
          box.x + mu * box.w + Math.sin(t * 0.85 + m * 2.3 + idx) * 14;
        const crestM = this.getHillCrestY(box, idx, mx);
        const my =
          crestM +
          (nearY - crestM) * (0.28 + (m % 2) * 0.28) +
          Math.cos(t * 1.2 + m) * 5;
        ctx.globalAlpha =
          (0.18 + hover * 0.34) * (0.55 + 0.45 * Math.sin(t * 1.8 + m));
        ctx.beginPath();
        ctx.arc(mx, my, 1.6 + hover * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawActiveMeadowGround(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    topY: number,
    field: ZoneTheme,
    alpha: number,
  ) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const grad = ctx.createLinearGradient(0, topY - 14, 0, h);
    grad.addColorStop(0, field.groundTop);
    grad.addColorStop(1, field.groundBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, topY - 14, w, h - (topY - 14));

    const mistGrad = ctx.createLinearGradient(0, topY - 22, 0, topY + 12);
    mistGrad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    mistGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, topY - 22, w, 34);
    ctx.restore();
  }

  private drawFlower(ctx: CanvasRenderingContext2D, f: FlowerEntity) {
    const isCollected = f.pollen <= 0.5;
    const sprite =
      f.hitFlash > 0
        ? this.flashSprite
        : isCollected
          ? this.flowerSprites.get(f.grayKey)
          : this.flowerSprites.get(f.spriteKey);
    if (!sprite) return;

    const popBoost = f.bloomPop > 0 ? 1 + Math.sin((f.bloomPop / 0.28) * Math.PI) * 0.25 : 1;
    const drawSize =
      (isCollected
        ? f.size * 1.65
        : f.size * (1.68 + 0.28 * (f.pollen / f.maxPollen))) * popBoost;

    ctx.save();
    if (isCollected) {
      ctx.globalAlpha = 0.48;
    } else if (f.specialType === 'normal') {
      // Softened so player, bees, tokens, and rare flowers pop cleanly
      ctx.globalAlpha = 0.68;
    } else {
      ctx.globalAlpha = 1;
      // Glowing halo behind special flowers
      ctx.fillStyle =
        f.specialType === 'golden'
          ? 'rgba(253, 224, 71, 0.35)'
          : f.specialType === 'buff'
            ? 'rgba(192, 132, 252, 0.30)'
            : 'rgba(110, 231, 183, 0.25)';
      ctx.beginPath();
      ctx.arc(
        f.x,
        f.y - drawSize * 0.26,
        drawSize * (f.specialType === 'golden' ? 0.62 : 0.5),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    ctx.drawImage(
      sprite,
      f.x - drawSize * 0.5,
      f.y - drawSize * 0.78,
      drawSize,
      drawSize,
    );
    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, save: GameSaveState) {
    const net = getNet(save);
    const bob = Math.abs(Math.sin(this.runCycle)) * -5;
    const legSwing = Math.sin(this.runCycle) * 8;

    ctx.save();
    ctx.translate(this.playerX, this.playerY);

    // Subtle ground spotlight halo so the hero always stands out over dense flowers
    ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 34, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(10, 8, 4, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft bright outline aura behind player silhouette
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(2, -13 + bob, 22, 34, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (this.buffs.honeyMarkUntil > this.elapsedSec) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -10, 34, 38, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.buffs.vortexUntil > this.elapsedSec) {
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.88)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -10, 40, 44, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.translate(0, bob);
    ctx.scale(this.scaleX, this.scaleY);

    // Legs
    ctx.strokeStyle = '#140F08';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(-4 - legSwing, 16);
    ctx.moveTo(5, 4);
    ctx.lineTo(5 + legSwing, 16);
    ctx.stroke();

    // Torso
    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = '#140F08';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-11, -22, 22, 28, 7);
    ctx.fill();
    ctx.stroke();

    // Belt
    ctx.fillStyle = '#92400E';
    ctx.fillRect(-10, -3, 20, 4);

    // Head
    ctx.fillStyle = '#FDBA74';
    ctx.beginPath();
    ctx.arc(2, -31, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hat brim & dome
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.ellipse(2, -37, 15, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2, -39, 9, Math.PI, 0);
    ctx.fill();
    ctx.stroke();

    // Eye
    ctx.fillStyle = '#140F08';
    ctx.beginPath();
    ctx.arc(7, -31, 2.0, 0, Math.PI * 2);
    ctx.fill();

    // Net / Collector
    ctx.save();
    ctx.translate(10, -10);
    const swingAngle =
      this.swingAnimTimer > 0
        ? -0.9 + (1 - this.swingAnimTimer / 0.22) * 2.1
        : Math.sin(this.runCycle) * 0.14 - 0.25;
    ctx.rotate(swingAngle);

    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(28, -14);
    ctx.stroke();

    ctx.strokeStyle = net.color;
    ctx.lineWidth = 3.8;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(34, -18, 9, 13, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (this.swingAnimTimer > 0) {
      ctx.save();
      ctx.strokeStyle = net.color;
      ctx.globalAlpha = (this.swingAnimTimer / 0.22) * 0.78;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(28, -10, (net.range + getSkillModifiers(save).netRangeBonus) * 0.65, -0.9, 0.9);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawAbilityToken(ctx: CanvasRenderingContext2D, token: AbilityTokenEntity) {
    const hover = Math.sin(token.pulse) * 4;
    ctx.save();
    ctx.translate(token.x, token.y + hover);

    // High-contrast backing halo
    ctx.fillStyle = 'rgba(15, 12, 8, 0.55)';
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = token.color;
    ctx.globalAlpha = 0.34 + Math.sin(token.pulse * 1.5) * 0.12;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.fillStyle = '#140F08';
    ctx.strokeStyle = token.color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
      const rx = Math.cos(a) * 19;
      const ry = Math.sin(a) * 19;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 13px "Rubik", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyph: Record<AbilityKind, string> = {
      haste: '>>',
      bomb: '*',
      honey_mark: 'M',
      chain_bolt: 'Z',
      petal_vortex: '@',
    };
    ctx.fillText(glyph[token.kind], 0, 1);

    ctx.font = '700 11px "Manrope", sans-serif';
    ctx.strokeStyle = 'rgba(14, 10, 4, 0.95)';
    ctx.lineWidth = 4;
    ctx.strokeText(token.label, 0, -27);
    ctx.fillStyle = '#FFFBEB';
    ctx.fillText(token.label, 0, -27);

    ctx.restore();
  }

  private drawBee(ctx: CanvasRenderingContext2D, bee: BeeActor) {
    const species = BEE_SPECIES[bee.speciesId];
    const scale = 1 + Math.min(0.45, (bee.tier - 1) * 0.18);

    if (bee.state === 'harvesting' && bee.targetFlowerId !== null) {
      const target = this.flowers.find((f) => f.id === bee.targetFlowerId);
      if (target) {
        ctx.save();
        ctx.strokeStyle = species.accentColor;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(bee.x, bee.y + 4);
        ctx.lineTo(target.x, target.y - 8);
        ctx.stroke();
        ctx.restore();
      }
    }

    const facing = bee.vx >= -5 ? 1 : -1;
    const flap = Math.sin(bee.wingPhase) * 5;

    ctx.save();
    ctx.translate(bee.x, bee.y);
    ctx.scale(facing * scale, scale);

    // Subtle luminous contrast aura so bees stay clearly visible against any flowers
    ctx.fillStyle =
      bee.tier > 1 ? 'rgba(253, 224, 71, 0.28)' : 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wings
    ctx.fillStyle = species.wingTint;
    ctx.strokeStyle = '#140F08';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-2, -8 + flap * 0.4, 7, 4.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Body with crisp dark silhouette
    ctx.fillStyle = species.bodyColor;
    ctx.strokeStyle = '#140F08';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Stripes
    ctx.fillStyle = species.stripeColor;
    ctx.fillRect(-5, -6, 3, 12);
    ctx.fillRect(0, -6.5, 3, 13);

    // Eye
    ctx.fillStyle = '#140F08';
    ctx.beginPath();
    ctx.arc(6, -1.5, 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Merge rank star on tier >= 2 bees
    if (bee.tier >= 2) {
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#140F08';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(-8, -8, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (bee.carryPollen > 0) {
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = '#140F08';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 8, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}
