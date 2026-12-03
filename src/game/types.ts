export type GamePhase = 'title' | 'playing' | 'paused';

export type BeeSpeciesId =
  | 'basic'
  | 'bomber'
  | 'honey'
  | 'shocked'
  | 'royal';

export type RarityTier = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type AbilityKind =
  | 'haste'
  | 'bomb'
  | 'honey_mark'
  | 'chain_bolt'
  | 'petal_vortex';

export interface BeeSpecies {
  id: BeeSpeciesId;
  rarity: RarityTier;
  rarityLabel: string;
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
  tier: number;
}

export type SkillNodeId =
  | 'hive_core'
  | 'net_arc'
  | 'combo_rhythm'
  | 'golden_sense'
  | 'wing_speed'
  | 'ability_resonance'
  | 'honey_alchemy'
  | 'royal_nectar'
  | 'bee_instinct'
  | 'token_magnet'
  | 'nectar_pulse';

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
  col: number;
  row: number;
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

export type BiomeId =
  | 'blue_field'
  | 'red_field'
  | 'lavender_hills'
  | 'sunflower_grove'
  | 'night_meadow'
  | 'bear_apiary';

export type FlowerStyle =
  | 'meadow'
  | 'poppy'
  | 'lavender'
  | 'sunflower'
  | 'moonflower'
  | 'autumn';

export type FlowerSpecialType = 'normal' | 'rich' | 'buff' | 'golden';

export interface BiomeDef {
  id: BiomeId;
  name: string;
  shortName: string;
  bonusLabel: string;
  description: string;
  unlockRunHoney: number;
  skyTop: string;
  skyBottom: string;
  hillFar: string;
  hillNear: string;
  groundTop: string;
  groundBottom: string;
  groundPatch: string;
  pathColor: string;
  flowerColors: string[];
  flowerAccent: string;
  flowerStyle: FlowerStyle;
  gateColor: string;
  pollenMult: number;
  honeyMult: number;
  bomberMult: number;
  goldenChanceMult: number;
  isNight?: boolean;
  hasBearBoss?: boolean;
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
  distanceWalked: number;
  bearBossDefeats: number;
}

export interface GameSaveState {
  honey: number;
  pollen: number;
  bees: OwnedBee[];
  skills: Record<SkillNodeId, number>;
  netId: string;
  unlockedNets: string[];
  biomeId: BiomeId;
  unlockedBiomes: BiomeId[];
  seenBiomes: BiomeId[];
  stats: GameStats;
  muted: boolean;
}

export interface TabBadgeCounts {
  swarm: number;
  upgrades: number;
  world: number;
  newLocations: number;
}

export interface BannerMessage {
  id: number;
  text: string;
  subtext?: string;
  color: string;
}

export interface HudSnapshot {
  honey: number;
  pollen: number;
  beeCount: number;
  biomeId: BiomeId;
  locationName: string;
  biomeBonusLabel: string;
  miniBiomeName: string;
  worldMeters: { x: number; y: number };
  pollenMultiplier: number;
  gatherCoeff: number;
  comboHits: number;
  comboMult: number;
  comboTimerRatio: number;
  activeBuffs: {
    hasteSec: number;
    hasteMax: number;
    honeyMarkSec: number;
    honeyMarkMax: number;
    vortexSec: number;
    vortexMax: number;
  };
  converting: boolean;
  banner: BannerMessage | null;
  bearBoss: {
    active: boolean;
    hp: number;
    maxHp: number;
    level: number;
  } | null;
}
