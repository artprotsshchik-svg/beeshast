import type {
  AbilityKind,
  BeeSpeciesId,
  BossKind,
  FieldId,
  FlowerSpecialType,
  MobKind,
  PollenColor,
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

export interface FlowerEntity {
  key: string;
  id: number;
  fieldId: FieldId;
  pollenColor: PollenColor;
  x: number;
  y: number;
  pollen: number;
  maxPollen: number;
  pollenScale: number;
  specialType: FlowerSpecialType;
  regrowTimer: number;
  regrowDuration: number;
  spriteKey: string;
  wiltedKey: string;
  drawSize: number;
  bounce: number;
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

export interface MobEntity {
  id: string;
  kind: MobKind;
  fieldId: FieldId;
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
}

export interface BossEntity {
  kind: BossKind;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  level: number;
  attackTimer: number;
  respawnTimer: number;
  hitFlash: number;
  bobPhase: number;
}
