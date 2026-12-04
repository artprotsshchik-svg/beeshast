import type {
  AbilityKind,
  AntMobVariantKind,
  BeeMutationKind,
  BeeSpeciesId,
  BossKind,
  FieldId,
  FlowerSpecialType,
  FlowerStyle,
  MobKind,
  PlacedSprinkler,
  PollenColor,
  RoboMobKind,
  SproutTierId,
  ToolDef,
  ToolZoneShape,
} from '../types';

export interface RoadRect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export type FloatGroupKey =
  | 'none'
  | 'pollen_white'
  | 'pollen_blue'
  | 'pollen_red'
  | 'honey';

export type FlowerPhase =
  | 'full'
  | 'mid'
  | 'low'
  | 'empty'
  | 'sprout'
  | 'bud'
  | 'bloomPop';

export interface FlowerEntity {
  key: string;
  id: number;
  fieldId: FieldId;
  style: FlowerStyle;
  tier: 0 | 1 | 2;
  pollenColor: PollenColor;
  x: number;
  y: number;
  pollen: number;
  maxPollen: number;
  layers: number;
  maxLayers: number;
  pollenScale: number;
  specialType: FlowerSpecialType;
  regrowTimer: number;
  regrowDuration: number;
  spriteKey: string;
  wiltedKey: string;
  drawSize: number;
  bounce: number;
  bloomPop: number;
}

export interface FlowerToolHighlight {
  active: boolean;
  playerX: number;
  playerY: number;
  lookAngle: number;
  tool: ToolDef;
  backpackFull: boolean;
}

export interface FlowerRenderCtx {
  ctx: CanvasRenderingContext2D;
  activeFlowers: FlowerEntity[];
  sprites: Map<string, HTMLCanvasElement>;
  viewMinX: number;
  viewMaxX: number;
  viewMinY: number;
  viewMaxY: number;
  playerY: number;
  elapsedSec: number;
  drawPlayerFn: () => void;
  placedSprinklers?: PlacedSprinkler[];
  boostedFieldIds?: Set<FieldId>;
  toolHighlight?: FlowerToolHighlight;
}

export interface WorldChunk {
  cx: number;
  cy: number;
  key: string;
  worldX: number;
  worldY: number;
  bgCanvas: HTMLCanvasElement | null;
  flowers: FlowerEntity[];
}

export interface AbilityTokenEntity {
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

export interface BeeActor {
  uid: string;
  speciesId: BeeSpeciesId;
  level: number;
  gifted?: boolean;
  mutationKind?: BeeMutationKind;
  radioactive?: boolean;
  beequipColor?: string;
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
  attackTimer: number;
  slotIndex: number;
  convertPhase?: 'to_player' | 'to_hive';
  convertPollenCarry?: number;
  convertWaitTimer?: number;
  combatTargetKey?: string | null;
  combatOvershootX?: number;
  combatOvershootY?: number;
  combatOvershootTimer?: number;
  combatDashPhase?: number;
}

export interface Particle {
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

export interface FlyingOrb {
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

export interface HiveFlowOrb {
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

export interface FloatingText {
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
  groupKey: FloatGroupKey;
  numericValue: number;
}

export interface Shockwave {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface LightningArc {
  active: boolean;
  points: Array<{ x: number; y: number }>;
  color: string;
  life: number;
  maxLife: number;
}

export interface Butterfly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  wingPhase: number;
  color: string;
}

export interface SwingArc {
  active: boolean;
  x: number;
  y: number;
  lookAngle: number;
  arcDeg: number;
  shape: ToolZoneShape;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export type CombatAiState = 'patrol' | 'chase' | 'telegraph' | 'dash' | 'recover';

export interface MobEntity {
  id: string;
  kind: MobKind;
  fieldId: FieldId;
  level?: number;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
  respawnTimer: number;
  hitFlash: number;
  bobPhase: number;
  aiState?: CombatAiState;
  patternTimer?: number;
  windupTimer?: number;
  windupDuration?: number;
  recoverTimer?: number;
  dashTimer?: number;
  dashDuration?: number;
  dashDirX?: number;
  dashDirY?: number;
  dashSpeed?: number;
  dashHitPlayer?: boolean;
  patternKind?: 'charge' | 'web' | 'venom' | 'slash' | 'lunge' | 'crystal' | 'pinch';
  targetX?: number;
  targetY?: number;
}

export interface RoboMobEntity {
  id: number;
  kind: RoboMobKind;
  fieldId: FieldId;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
  hitFlash: number;
  bobPhase: number;
}

export interface BossEntity {
  kind: BossKind;
  active: boolean;
  fieldId?: FieldId;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  level: number;
  phase: 1 | 2;
  attackTimer: number;
  specialTimer: number;
  respawnTimer: number;
  despawnTimer: number;
  hitFlash: number;
  bobPhase: number;
  aiState?: CombatAiState;
  windupTimer?: number;
  windupDuration?: number;
  recoverTimer?: number;
  dashTimer?: number;
  dashDirX?: number;
  dashDirY?: number;
  dashSpeed?: number;
  dashHitPlayer?: boolean;
  targetX?: number;
  targetY?: number;
}

export interface FieldStingerEntity {
  id: number;
  fieldId: FieldId;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  pulse: number;
}

export interface TelegraphStrike {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  progress: number;
  duration: number;
  damage: number;
  color: string;
  isWind: boolean;
  knockback: number;
  sourceName: string;
  shape?: 'circle' | 'ring' | 'line' | 'cross';
  endX?: number;
  endY?: number;
  width?: number;
}

export interface ActiveSproutEntity {
  id: number;
  tierId: SproutTierId;
  fieldId: FieldId;
  x: number;
  y: number;
  pollenRemaining: number;
  pollenMax: number;
  remainingSec: number;
  pulse: number;
  popHit: number;
}

export interface HoneyDropEntity {
  id: number;
  x: number;
  y: number;
  fallProgress: number;
  life: number;
  maxLife: number;
  pulse: number;
}

export interface StickTotemEntity {
  id: number;
  fieldId: FieldId;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  pulse: number;
}

export interface StickBugEntity {
  active: boolean;
  fieldId: FieldId;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  hp: number;
  maxHp: number;
  totalDamage: number;
  remainingSec: number;
  relocateTimer: number;
  moveTimer: number;
  attackTimer: number;
  hitFlash: number;
  wave: number;
}

export interface MeteorDropEntity {
  id: number;
  x: number;
  y: number;
  fallProgress: number;
  radius: number;
  pulse: number;
  landed: boolean;
  collectLife: number;
}

export interface GumdropDropEntity {
  id: number;
  x: number;
  y: number;
  fallProgress: number;
  life: number;
  maxLife: number;
  color: string;
  pulse: number;
}

export interface AntChallengeMobEntity {
  id: number;
  kind: AntMobVariantKind;
  fieldId: FieldId;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
  hitFlash: number;
  bobPhase: number;
}
