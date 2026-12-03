export type GamePhase = 'title' | 'playing' | 'paused';

export type BeeSpeciesId =
  | 'basic'
  | 'bomber'
  | 'brave'
  | 'bumble'
  | 'cool'
  | 'hasty'
  | 'looker'
  | 'rad'
  | 'rascal'
  | 'stubborn'
  | 'bubble'
  | 'honey'
  | 'shocked'
  | 'music'
  | 'royal'
  | 'fuzzy'
  | 'spicy'
  | 'tadpole';

export type BeeColor = 'white' | 'blue' | 'red' | 'neutral';

export type RarityTier = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type AbilityKind =
  | 'haste'
  | 'focus'
  | 'melody'
  | 'bomb'
  | 'honey_mark'
  | 'pollen_mark'
  | 'inspire'
  | 'blue_boost'
  | 'red_boost'
  | 'white_boost';

export interface BeeSpecies {
  id: BeeSpeciesId;
  rarity: RarityTier;
  rarityLabel: string;
  color: BeeColor;
  colorLabel: string;
  name: string;
  description: string;
  flightStyleLabel: string;
  tokenPool: AbilityKind[];
  abilityName: string;
  abilityDesc: string;
  giftedBonusDesc: string;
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
  xp?: number;
  gifted?: boolean;
}

export type EggId =
  | 'basic_egg'
  | 'silver_egg'
  | 'gold_egg'
  | 'diamond_egg'
  | 'mythic_egg';

export interface EggDef {
  id: EggId;
  name: string;
  description: string;
  baseCost: number;
  costScale: number;
  giftedChance: number;
  rarityWeights: Record<RarityTier, number>;
  shellColor: string;
  spotColor: string;
  accentColor: string;
}

export interface EggHatchResult {
  eggId: EggId;
  bee: OwnedBee;
  species: BeeSpecies;
  replacedUid?: string;
}

export type BackpackId =
  | 'pouch'
  | 'jar'
  | 'backpack'
  | 'canister'
  | 'mega_jug'
  | 'compressor';

export interface BackpackDef {
  id: BackpackId;
  name: string;
  description: string;
  capacity: number;
  cost: number;
  color: string;
  accentColor: string;
}

export type ToolId =
  | 'scoop'
  | 'rake'
  | 'clippers'
  | 'magnet'
  | 'vacuum'
  | 'super_scooper';

export type ToolZoneShape =
  | 'small_sector'
  | 'wide_sector'
  | 'narrow_fast'
  | 'magnet_circle'
  | 'long_cone'
  | 'super_sector';

export interface ToolDef {
  id: ToolId;
  name: string;
  description: string;
  shapeLabel: string;
  shape: ToolZoneShape;
  cost: number;
  power: number;
  cooldown: number;
  range: number;
  arcDeg: number;
  color: string;
  handleColor: string;
}

export type PollenColor = 'white' | 'blue' | 'red';

export interface PollenByColor {
  white: number;
  blue: number;
  red: number;
}

export type FieldId =
  | 'dandelion'
  | 'sunflower'
  | 'mushroom'
  | 'blue_flower'
  | 'clover'
  | 'spider'
  | 'strawberry'
  | 'bamboo'
  | 'pineapple'
  | 'stump'
  | 'pumpkin'
  | 'pine_tree'
  | 'rose'
  | 'mountain_top';

export type FlowerStyle =
  | 'dandelion'
  | 'sunflower'
  | 'mushroom'
  | 'blue_flower'
  | 'clover'
  | 'spider'
  | 'strawberry'
  | 'bamboo'
  | 'pineapple'
  | 'stump'
  | 'pumpkin'
  | 'pine_tree'
  | 'rose'
  | 'mountain_top';

export type FlowerSpecialType = 'normal' | 'rich' | 'buff' | 'golden';

export interface FieldDef {
  id: FieldId;
  name: string;
  shortName: string;
  requiredBees: number;
  dominantColor: PollenColor | 'mixed';
  colorLabel: string;
  colorWeights: PollenByColor;
  pollenMult: number;
  honeyMult: number;
  bomberMult: number;
  goldenChanceMult: number;
  description: string;
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
  gateSide: 'north' | 'south' | 'east' | 'west';
  lawnColor: string;
  lawnPatch: string;
  bedColor: string;
  pathColor: string;
  accentColor: string;
  flowerStyle: FlowerStyle;
  landmark?: 'stump' | 'pine' | 'mountain' | 'webs';
}

export type SynergyId = 'chain_explosion' | 'golden_alchemy' | 'storm_haste';

export interface SynergyDef {
  id: SynergyId;
  name: string;
  speciesPair: [BeeSpeciesId, BeeSpeciesId];
  description: string;
  color: string;
}

export type BuffId =
  | 'haste'
  | 'focus'
  | 'melody'
  | 'honey_mark'
  | 'pollen_mark'
  | 'inspire'
  | 'blue_boost'
  | 'red_boost'
  | 'white_boost';

export interface BuffStackState {
  stacks: number;
  maxStacks: number;
  until: number;
  maxDuration: number;
}

export type ActiveBuffs = Record<BuffId, BuffStackState>;

export interface BuffHudEntry {
  id: BuffId;
  label: string;
  stacks: number;
  sec: number;
  maxSec: number;
  color: string;
}

export interface GameStats {
  totalPollen: number;
  pollenByColor: PollenByColor;
  totalHoney: number;
  runHoney: number;
  abilitiesTriggered: number;
  upgradesBought: number;
  toolSwings: number;
  synergiesTriggered: number;
  distanceWalked: number;
  bearBossDefeats: number;
  eggsHatched?: number;
  treatsFed?: number;
}

export interface GameSaveState {
  saveVersion: number;
  honey: number;
  pollen: number;
  backpackId: BackpackId;
  unlockedBackpacks: BackpackId[];
  toolId: ToolId;
  unlockedTools: ToolId[];
  hiveSlots: number;
  treats: number;
  starTreats: number;
  bees: OwnedBee[];
  fieldId: FieldId;
  discoveredFields: FieldId[];
  seenFields: FieldId[];
  stats: GameStats;
  muted: boolean;
}

export interface TabBadgeCounts {
  swarm: number;
  shop: number;
  map: number;
  quests: number;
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
  capacity: number;
  backpackName: string;
  isBackpackFull: boolean;
  inHiveZone: boolean;
  convertRate: number;
  toolId: ToolId;
  toolName: string;
  beeCount: number;
  hiveSlots: number;
  treats: number;
  fieldId: FieldId | null;
  locationName: string;
  fieldColorLabel: string;
  fieldMultLabel: string;
  worldMeters: { x: number; y: number };
  playerWorldPos: { x: number; y: number };
  pollenMultiplier: number;
  pollenByColor: PollenByColor;
  buffs: BuffHudEntry[];
  converting: boolean;
  banner: BannerMessage | null;
  bearBoss: {
    active: boolean;
    hp: number;
    maxHp: number;
    level: number;
  } | null;
}
