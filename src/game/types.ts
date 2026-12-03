export type GamePhase = 'title' | 'playing' | 'paused';

export type BeeSpeciesId =
  | 'basic'
  | 'bomber'
  | 'honey'
  | 'shocked'
  | 'royal';

export type AbilityKind =
  | 'haste'
  | 'bomb'
  | 'honey_mark'
  | 'chain_bolt'
  | 'petal_vortex';

export interface BeeSpecies {
  id: BeeSpeciesId;
  name: string;
  eggName: string;
  description: string;
  flightStyleLabel: string;
  abilityKind: AbilityKind;
  abilityName: string;
  abilityDesc: string;
  baseCost: number;
  gatherAmount: number;
  gatherSpeed: number;
  abilityCooldown: number;
  bodyColor: string;
  stripeColor: string;
  wingTint: string;
  accentColor: string;
}

export interface OwnedBee {
  uid: string;
  speciesId: BeeSpeciesId;
  level: number;
  tier: number; // Merge rank: 1★, 2★, 3★...
}

export type SwarmUpgradeId =
  | 'bee_speed'
  | 'bee_gather'
  | 'ability_power'
  | 'honey_alchemy';

export type SkillNodeId =
  | 'hive_core'
  | 'net_arc'
  | 'combo_rhythm'
  | 'golden_sense'
  | 'wing_speed'
  | 'ability_resonance'
  | 'honey_alchemy'
  | 'royal_nectar';

export interface SkillMilestone {
  level: 10 | 25 | 50;
  title: string;
  description: string;
}

export interface SkillNodeDef {
  id: SkillNodeId;
  name: string;
  branch: 'core' | 'net' | 'swarm' | 'nectar';
  description: string;
  bonusPerLevelLabel: string;
  baseCost: number;
  costMultiplier: number;
  col: number; // 0..2 grid column in skill tree
  row: number; // 0..3 grid row in skill tree
  requires?: { id: SkillNodeId; minLevel: number }[];
  milestones: SkillMilestone[];
}

export interface NetGear {
  id: string;
  name: string;
  description: string;
  cost: number;
  power: number;
  range: number;
  cooldown: number;
  coeffBonus: number;
  color: string;
}

export type FieldId = 'mixed' | 'white' | 'red' | 'blue';
export type FlowerColorBucket = 'white' | 'red' | 'blue';
export type FlowerSpecialType = 'normal' | 'rich' | 'buff' | 'golden';

export interface ZoneTheme {
  id: FieldId;
  name: string;
  shortName: string;
  dominantColor: FlowerColorBucket | null;
  dominantRatio: number;
  skyTop: string;
  skyBottom: string;
  hillFar: string;
  hillNear: string;
  groundTop: string;
  groundBottom: string;
  flowerColors: string[];
  flowerAccent: string;
  archColor: string;
}

export interface LocationDef {
  id: string;
  name: string;
  description: string;
  unlockCost: number;
  minBees: number;
  pollenMultiplier: number;
  abilitySpawnBonus: number;
  skyTop: string;
  skyBottom: string;
  hillFar: string;
  hillNear: string;
  groundTop: string;
  groundBottom: string;
  flowerColors: string[];
  flowerAccent: string;
}

export type SynergyId = 'chain_explosion' | 'golden_alchemy' | 'storm_haste';

export interface SynergyDef {
  id: SynergyId;
  name: string;
  speciesPair: [BeeSpeciesId, BeeSpeciesId];
  description: string;
  color: string;
}

export interface ActiveBuffs {
  hasteUntil: number;
  honeyMarkUntil: number;
  vortexUntil: number;
}

export interface GameStats {
  totalPollen: number;
  totalHoney: number;
  runHoney: number;
  abilitiesTriggered: number;
  upgradesBought: number;
  netSwings: number;
  mergesDone: number;
  synergiesTriggered: number;
  distanceRun: number;
}

export interface GameSaveState {
  honey: number;
  pollen: number;
  royalJelly: number;
  prestigeCount: number;
  bees: OwnedBee[];
  skills: Record<SkillNodeId, number>;
  netId: string;
  unlockedNets: string[];
  locationId: string;
  activeFieldId: FieldId;
  stats: GameStats;
  muted: boolean;
}

export interface TabBadgeCounts {
  swarm: number;
  upgrades: number;
  gear: number;
  queen: number;
}

export interface HudSnapshot {
  honey: number;
  pollen: number;
  royalJelly: number;
  prestigeCount: number;
  beeCount: number;
  locationName: string;
  pollenMultiplier: number;
  gatherCoeff: number;
  comboHits: number;
  comboMult: number;
  comboTimerRatio: number;
  activeBuffs: {
    hasteSec: number;
    honeyMarkSec: number;
    vortexSec: number;
  };
  converting: boolean;
}
