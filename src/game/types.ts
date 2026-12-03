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
  | 'tadpole'
  | 'tabby'
  | 'photon'
  | 'vicious'
  | 'gummy'
  | 'crimson'
  | 'cobalt'
  | 'windy'
  | 'festive'
  | 'digital';

export type BeeColor = 'white' | 'blue' | 'red' | 'neutral';

export type EggRarityTier = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type RarityTier = EggRarityTier | 'event';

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
  | 'white_boost'
  | 'tabby_love'
  | 'beamstorm'
  | 'impale'
  | 'gumdrop_barrage'
  | 'red_pulse'
  | 'blue_pulse'
  | 'tornado'
  | 'festive_gift'
  | 'mind_hack';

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

export type BeeMutationKind =
  | 'gather'
  | 'convert'
  | 'attack'
  | 'energy'
  | 'ability';

export interface BeeMutation {
  kind: BeeMutationKind;
  valuePct: number;
}

export interface OwnedBee {
  uid: string;
  speciesId: BeeSpeciesId;
  level: number;
  xp?: number;
  gifted?: boolean;
  mutation?: BeeMutation;
  radioactive?: boolean;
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
  rarityWeights: Record<EggRarityTier, number>;
  shellColor: string;
  spotColor: string;
  accentColor: string;
}

export interface EventBeeOfferDef {
  speciesId: BeeSpeciesId;
  ticketCost: number;
  altItemCost?: { itemId: ItemId; count: number };
  recommendedFieldHint: string;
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
  | 'compressor'
  | 'elite_barrel'
  | 'port_o_hive'
  | 'porcelain_port_o_hive'
  | 'coconut_canister';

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
  | 'super_scooper'
  | 'pulsar'
  | 'electro_magnet'
  | 'honey_dipper'
  | 'bubble_wand'
  | 'scythe'
  | 'porcelain_dipper'
  | 'petal_wand'
  | 'tide_popper'
  | 'dark_scythe'
  | 'gummyballer';

export type ToolZoneShape =
  | 'small_sector'
  | 'wide_sector'
  | 'narrow_fast'
  | 'magnet_circle'
  | 'long_cone'
  | 'super_sector'
  | 'pulse_ring'
  | 'scythe_arc'
  | 'petal_wave';

export interface ToolDef {
  id: ToolId;
  name: string;
  description: string;
  passiveDesc?: string;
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
  | 'cactus'
  | 'rose'
  | 'coconut'
  | 'mountain_top'
  | 'pepper';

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
  | 'cactus'
  | 'rose'
  | 'coconut'
  | 'mountain_top'
  | 'pepper';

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
  landmark?: 'stump' | 'pine' | 'mountain' | 'webs' | 'cactus' | 'coconut' | 'pepper';
}

export type SynergyId =
  | 'chain_explosion'
  | 'golden_alchemy'
  | 'storm_haste'
  | 'crimson_cobalt';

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
  | 'white_boost'
  | 'berry_red'
  | 'berry_blue'
  | 'berry_white'
  | 'seed_boost'
  | 'stinger_attack'
  | 'field_boost'
  | 'oil_boost'
  | 'enzymes_boost'
  | 'red_extract_boost'
  | 'blue_extract_boost'
  | 'glue_boost'
  | 'tropical_boost'
  | 'gumdrops_boost'
  | 'cloud_boost'
  | 'festive_blessing'
  | 'super_smoothie_boost'
  | 'red_drive_boost'
  | 'blue_drive_boost'
  | 'white_drive_boost'
  | 'glitched_drive_boost'
  | 'beesmas_cheer';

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

// ---- Phase 4: NPC Bears, Quests, Mobs, Bosses, Sprinklers, Hotbar, Dispensers ----
export type BearId = 'black_bear' | 'brown_bear' | 'mother_bear' | 'panda_bear';

export type MobKind =
  | 'ladybug'
  | 'rhino_beetle'
  | 'spider'
  | 'scorpion'
  | 'werewolf'
  | 'mantis'
  | 'ant'
  | 'cave_monster'
  | 'mini_crab';

export type BossKind =
  | 'king_beetle'
  | 'tunnel_bear'
  | 'stump_snail'
  | 'commando_chick'
  | 'coconut_crab'
  | 'mondo_chick'
  | 'vicious_bee'
  | 'windy_bee';

export type SprinklerId =
  | 'basic_sprinkler'
  | 'silver_sprinkler'
  | 'golden_sprinkler'
  | 'diamond_sprinkler';

export interface SprinklerDef {
  id: SprinklerId;
  name: string;
  description: string;
  cost: number;
  maxPlaced: number;
  radius: number;
  powerPerSec: number;
  regrowBoost: number;
  color: string;
  accentColor: string;
}

export interface PlacedSprinkler {
  id: string;
  sprinklerId: SprinklerId;
  fieldId: FieldId;
  x: number;
  y: number;
}

export type ConsumableItemId =
  | 'strawberry'
  | 'blueberry'
  | 'pineapple'
  | 'sunflower_seed'
  | 'stinger';

export type HotbarItemId = 'sprinkler' | 'treat' | ConsumableItemId;

export type HotbarAssignableId =
  | HotbarItemId
  | 'micro_converter'
  | 'gumdrops'
  | 'field_dice'
  | 'smooth_dice'
  | 'loaded_dice'
  | 'magic_bean'
  | 'cloud_vial'
  | 'tropical_drink'
  | 'oil'
  | 'enzymes'
  | 'red_extract'
  | 'blue_extract'
  | 'glue'
  | 'glitter'
  | 'super_smoothie'
  | 'red_drive'
  | 'blue_drive'
  | 'white_drive'
  | 'glitched_drive';

export interface HotbarItemDef {
  id: HotbarItemId;
  slot: number;
  name: string;
  shortName: string;
  description: string;
  color: string;
  ticketCost?: number;
}

export type DispenserId =
  | 'honey_dispenser'
  | 'treat_dispenser'
  | 'field_booster'
  | 'ticket_clock'
  | 'glue_dispenser'
  | 'coconut_dispenser'
  | 'strawberry_dispenser'
  | 'blueberry_dispenser'
  | 'royal_jelly_dispenser'
  | 'red_field_booster'
  | 'blue_field_booster'
  | 'mountain_field_booster';

export interface DispenserDef {
  id: DispenserId;
  name: string;
  shortName: string;
  description: string;
  cooldownSec: number;
  x: number;
  y: number;
  color: string;
  accentColor: string;
}

export type CannonId =
  | 'yellow_cannon'
  | 'blue_cannon'
  | 'red_cannon'
  | 'peak_cannon';

export interface CannonDef {
  id: CannonId;
  name: string;
  shortName: string;
  description: string;
  requiredBees: number;
  x: number;
  y: number;
  targetFieldId: FieldId;
  color: string;
  accentColor: string;
  interactRadius: number;
}

export interface MountainZoneTierDef {
  tierBees: 0 | 5 | 10 | 15 | 25 | 35;
  label: string;
  subtitle: string;
  elevationPct: number;
  color: string;
  accentColor: string;
  fieldIds: FieldId[];
}

export interface MobDef {
  kind: MobKind;
  name: string;
  maxHp: number;
  damage: number;
  speed: number;
  aggroRadius: number;
  attackCooldown: number;
  respawnSec: number;
  bodyColor: string;
  accentColor: string;
  rewardHoney: number;
  rewardTreats: number;
  ticketChance: number;
  berryDrop?: ConsumableItemId;
}

export interface BossDef {
  kind: BossKind;
  name: string;
  title: string;
  baseHp: number;
  damage: number;
  speed: number;
  aggroRadius: number;
  attackCooldown: number;
  respawnSec: number;
  x: number;
  y: number;
  bodyColor: string;
  accentColor: string;
  rewardHoney: number;
  rewardTreats: number;
  rewardTickets: number;
  fieldId?: FieldId;
  requiredBees?: number;
  spawnMode?: 'fixed' | 'stinger' | 'periodic';
  rewardItem?: ItemId;
  rewardItemCount?: number;
  rewardTicketScale?: number;
  phase2Mult?: number;
}

export type QuestObjectiveType =
  | 'field_pollen'
  | 'color_pollen'
  | 'convert_honey'
  | 'defeat_mobs'
  | 'defeat_boss'
  | 'feed_treats'
  | 'bee_count'
  | 'total_pollen';

export interface QuestObjective {
  id: string;
  type: QuestObjectiveType;
  label: string;
  target: number;
  fieldId?: FieldId;
  pollenColor?: PollenColor;
  mobKind?: MobKind | 'any';
  bossKind?: BossKind | 'any';
}

export interface QuestReward {
  honey?: number;
  treats?: number;
  tickets?: number;
  eggId?: EggId;
  starTreats?: number;
  items?: Partial<Record<ConsumableItemId, number>>;
}

export interface QuestDef {
  id: string;
  bearId: BearId;
  title: string;
  introDialogue: string;
  progressDialogue: string;
  completeDialogue: string;
  objectives: QuestObjective[];
  reward: QuestReward;
}

export interface BearDef {
  id: BearId;
  name: string;
  role: string;
  furColor: string;
  snoutColor: string;
  accentColor: string;
  x: number;
  y: number;
  greeting: string;
  repeatableAfterChain?: boolean;
}

export interface BearQuestProgress {
  questIndex: number;
  objectives: Record<string, number>;
  completedCount: number;
}

export interface GameStats {
  totalPollen: number;
  pollenByColor: PollenByColor;
  totalHoney: number;
  runHoney: number;
  convertedHoney?: number;
  abilitiesTriggered: number;
  upgradesBought: number;
  toolSwings: number;
  synergiesTriggered: number;
  distanceWalked: number;
  bearBossDefeats: number;
  mobsDefeated?: number;
  bossesDefeated?: number;
  questsCompleted?: number;
  mobsByKind?: Partial<Record<MobKind, number>>;
  bossesByKind?: Partial<Record<BossKind, number>>;
  eggsHatched?: number;
  treatsFed?: number;
}

export type MaskId =
  | 'honey_mask'
  | 'fire_mask'
  | 'bubble_mask'
  | 'gummy_mask'
  | 'demon_mask'
  | 'diamond_mask';
export type BootsId =
  | 'beekeepers_boots'
  | 'hiking_boots'
  | 'coconut_clogs'
  | 'gummy_boots';
export type BeltId =
  | 'mondo_belt'
  | 'honeycomb_belt'
  | 'petal_belt'
  | 'coconut_belt';
export type GuardId =
  | 'brave_guard'
  | 'riley_guard'
  | 'bucko_guard'
  | 'crimson_guard'
  | 'cobalt_guard';

export type EquipmentSetId =
  | 'honey_set'
  | 'fire_set'
  | 'azure_set'
  | 'gummy_white_set';

export interface EquipmentBonuses {
  capacityBonus: number;
  pollenBonus: number;
  whitePollenBonus: number;
  bluePollenBonus: number;
  redPollenBonus: number;
  convertBonus: number;
  speedBonus: number;
  attackBonus: number;
  defenseBonus: number;
}

export interface MaskDef extends EquipmentBonuses {
  id: MaskId;
  name: string;
  description: string;
  cost: number;
  color: string;
  accentColor: string;
}

export interface BootsDef extends EquipmentBonuses {
  id: BootsId;
  name: string;
  description: string;
  cost: number;
  color: string;
  accentColor: string;
}

export interface BeltDef extends EquipmentBonuses {
  id: BeltId;
  name: string;
  description: string;
  cost: number;
  color: string;
  accentColor: string;
}

export interface GuardDef extends EquipmentBonuses {
  id: GuardId;
  name: string;
  description: string;
  cost: number;
  color: string;
  accentColor: string;
}

export interface EquipmentSetDef {
  id: EquipmentSetId;
  name: string;
  description: string;
  color: string;
  requiredMasks?: MaskId[];
  requiredBoots?: BootsId[];
  requiredBelts?: BeltId[];
  requiredGuards?: GuardId[];
  bonuses: Partial<EquipmentBonuses>;
}

export interface PlayerStatSummary {
  capacity: number;
  convertRatePerSec: number;
  gatherCoeff: number;
  whiteMult: number;
  blueMult: number;
  redMult: number;
  speedMult: number;
  attackMult: number;
  defenseRatio: number;
  maxHp: number;
  critChance: number;
  critMultiplier: number;
}

export type ItemId =
  | ConsumableItemId
  | 'treat'
  | 'star_treat'
  | EggId
  | 'royal_jelly'
  | 'star_jelly'
  | 'bitterberry'
  | 'neonberry'
  | 'moon_charm'
  | 'gumdrops'
  | 'magic_bean'
  | 'cloud_vial'
  | 'tropical_drink'
  | 'micro_converter'
  | 'field_dice'
  | 'smooth_dice'
  | 'loaded_dice'
  | 'super_smoothie'
  | 'oil'
  | 'enzymes'
  | 'red_extract'
  | 'blue_extract'
  | 'glue'
  | 'glitter'
  | 'soft_wax'
  | 'hard_wax'
  | 'swirled_wax'
  | 'caustic_wax'
  | 'turpentine'
  | 'planter_paper'
  | 'planter_ticket'
  | 'planter_plastic'
  | 'planter_candy'
  | 'planter_blue_clay'
  | 'planter_red_clay'
  | 'robo_pass'
  | 'ant_pass'
  | 'red_drive'
  | 'blue_drive'
  | 'white_drive'
  | 'glitched_drive';

export interface ItemDef {
  id: ItemId;
  name: string;
  shortName: string;
  category: 'consumable' | 'treat' | 'egg' | 'material' | 'boost' | 'planter';
  color: string;
  description: string;
}

export interface GiftedBonuses {
  uniqueGiftedSpeciesCount: number;
  swarmUniqueGatherBonus: number;
  pollenBonus: number;
  whitePollenBonus: number;
  bluePollenBonus: number;
  redPollenBonus: number;
  capacityBonus: number;
  blueCapacityBonus: number;
  convertRateBonus: number;
  playerSpeedBonus: number;
  swarmGatherSpeedBonus: number;
  beeAttackBonus: number;
  critChanceBonus: number;
  critPowerBonus: number;
  bombPollenBonus: number;
  redBombPollenBonus: number;
  blueAbilityPollenBonus: number;
  markPowerBonus: number;
  shockedChainBonus: number;
  instantConvertBonus: number;
  whiteInstantConvertBonus: number;
  blueInstantConvertBonus: number;
  redInstantConvertBonus: number;
  honeyPerPollenBonus: number;
  mobRespawnBonus: number;
  lootLuckBonus: number;
  unlockedSpecies: BeeSpeciesId[];
}

export type PlanterId =
  | 'paper'
  | 'ticket'
  | 'plastic'
  | 'candy'
  | 'blue_clay'
  | 'red_clay';

export interface PlanterDef {
  id: PlanterId;
  itemId: ItemId;
  name: string;
  description: string;
  consumable: boolean;
  costHoney: number;
  costTickets?: number;
  ingredients?: Partial<Record<ItemId, number>>;
  durationSec: number;
  nectarMult: number;
  lootMult: number;
  bonusColor?: PollenColor;
  color: string;
  accentColor: string;
}

export interface PlanterSaveEntry {
  slot: number;
  planterId: string;
  fieldId: FieldId;
  plantedAtMs: number;
  durationSec: number;
  progressSec: number;
  x?: number;
  y?: number;
}

export type NectarKind =
  | 'comforting'
  | 'refreshing'
  | 'satisfying'
  | 'motivating'
  | 'invigorating';

export interface NectarDef {
  id: NectarKind;
  name: string;
  shortName: string;
  description: string;
  color: string;
  accentColor: string;
}

export interface NectarHudEntry {
  id: NectarKind;
  name: string;
  shortName: string;
  seconds: number;
  ratio: number;
  color: string;
}

export type BlenderRecipeId =
  | 'craft_oil'
  | 'craft_enzymes'
  | 'craft_red_extract'
  | 'craft_blue_extract'
  | 'craft_glue'
  | 'craft_glitter'
  | 'craft_tropical_drink'
  | 'craft_soft_wax'
  | 'craft_hard_wax'
  | 'craft_micro_converter'
  | 'craft_moon_charm'
  | 'craft_smooth_dice'
  | 'craft_loaded_dice'
  | 'craft_super_smoothie';

export interface BlenderRecipeDef {
  id: BlenderRecipeId;
  outputItemId: ItemId;
  outputCount: number;
  honeyCost: number;
  durationSec: number;
  ingredients: Partial<Record<ItemId, number>>;
  description: string;
}

export interface BlenderJob {
  recipeId: BlenderRecipeId;
  count: number;
  durationSec: number;
  progressSec: number;
  startedAtMs: number;
}

export type NectarLevelsSave = Partial<Record<NectarKind, number>>;

export type SproutTierId =
  | 'normal'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'supreme'
  | 'gummy'
  | 'moon';

export interface SproutTierDef {
  id: SproutTierId;
  name: string;
  weight: number;
  pollenMult: number;
  rewardMult: number;
  color: string;
  glowColor: string;
}

export interface SpecialShopItemDef {
  id: ItemId;
  name: string;
  description: string;
  honeyCost?: number;
  ticketCost?: number;
  color: string;
}

export type MemoryMatchTierId = 'normal' | 'night' | 'extreme';

export interface MemoryMatchRewardDef {
  itemId: ItemId | 'tickets' | 'honey' | 'treats';
  amount: number;
  label: string;
  weight: number;
  color: string;
}

export interface MemoryMatchTierDef {
  id: MemoryMatchTierId;
  name: string;
  subtitle: string;
  requiredBees: number;
  honeyCost: number;
  cooldownSec: number;
  pairsCount: number;
  maxTries: number;
  accentColor: string;
  rewards: MemoryMatchRewardDef[];
}

export interface MemoryMatchCard {
  index: number;
  pairId: string;
  reward: MemoryMatchRewardDef;
}

export type AntMobVariantKind =
  | 'worker_ant'
  | 'army_ant'
  | 'fire_ant'
  | 'flying_ant'
  | 'giant_ant';

export interface AntMobVariantDef {
  kind: AntMobVariantKind;
  name: string;
  baseHp: number;
  damage: number;
  speed: number;
  scoreValue: number;
  minWave: number;
  bodyColor: string;
  accentColor: string;
}

export type ScheduledWorldEventId =
  | 'sprout'
  | 'honeystorm'
  | 'meteor_shower'
  | 'gumdrop_rain'
  | 'stick_bug'
  | 'windy_bee'
  | 'mondo_chick';

export interface ScheduledEventStatus {
  id: ScheduledWorldEventId;
  name: string;
  unlocked: boolean;
  unlockHint: string;
  active: boolean;
  ready: boolean;
  remainingCooldownSec: number;
  activeRemainingSec: number;
  intervalSec: number;
  color: string;
}

export interface WorldEventsSaveState {
  lastSproutAtMs?: number;
  lastHoneystormAtMs?: number;
  lastStickBugAtMs?: number;
  lastViciousAtMs?: number;
  lastWindyAtMs?: number;
  bestStickBugDamage?: number;
  lastMeteorShowerAtMs?: number;
  lastGumdropRainAtMs?: number;
  lastMondoAtMs?: number;
  lastAntChallengeAtMs?: number;
  lastFreeAntPassAtMs?: number;
  bestAntScore?: number;
  lastMemoryMatchAtMs?: Partial<Record<MemoryMatchTierId, number>>;
  beesmasEnabled?: boolean;
  lastBeesmasGiftAtMs?: number;
}

export type BeequipId =
  | 'thimble'
  | 'sweatband'
  | 'paper_angel'
  | 'toy_drum'
  | 'smiley_sticker'
  | 'rose_headband'
  | 'bubble_light'
  | 'icicle';

export type WaxItemId =
  | 'soft_wax'
  | 'hard_wax'
  | 'swirled_wax'
  | 'caustic_wax'
  | 'turpentine';

export interface BeequipDef {
  id: BeequipId;
  name: string;
  description: string;
  costHoney: number;
  minBeeLevel: number;
  requiredColor?: BeeColor;
  color: string;
  accentColor: string;
  beeGatherBonus?: number;
  beeConvertBonus?: number;
  beeAttackBonus?: number;
  beeSpeedBonus?: number;
  beeAbilityBonus?: number;
  capacityBonus?: number;
  pollenBonus?: number;
  whitePollenBonus?: number;
  bluePollenBonus?: number;
  redPollenBonus?: number;
  convertBonus?: number;
  speedBonus?: number;
  attackBonus?: number;
  defenseBonus?: number;
  critChanceBonus?: number;
  critPowerBonus?: number;
}

export interface WaxShopOfferDef {
  itemId: WaxItemId;
  honeyCost?: number;
  ticketCost?: number;
  successChanceLabel: string;
  effectLabel: string;
}

export type BadgeId =
  | 'pollen'
  | 'white'
  | 'blue'
  | 'red'
  | 'honey'
  | 'quests'
  | 'battle'
  | 'hive';

export interface BadgeTierDef {
  tier: 1 | 2 | 3 | 4 | 5;
  rankName: string;
  target: number;
  rewardTickets: number;
  rewardItem?: { itemId: ItemId; count: number };
  bonusLabel: string;
  bonus: Partial<{
    pollenBonus: number;
    whitePollenBonus: number;
    bluePollenBonus: number;
    redPollenBonus: number;
    convertBonus: number;
    capacityBonus: number;
    attackBonus: number;
    speedBonus: number;
    critChanceBonus: number;
  }>;
}

export interface BadgeDef {
  id: BadgeId;
  name: string;
  metricLabel: string;
  description: string;
  color: string;
  tiers: [BadgeTierDef, BadgeTierDef, BadgeTierDef, BadgeTierDef, BadgeTierDef];
}

export type BeequipStatKey =
  | 'beeGatherBonus'
  | 'beeConvertBonus'
  | 'beeAttackBonus'
  | 'beeSpeedBonus'
  | 'beeAbilityBonus'
  | 'pollenBonus'
  | 'whitePollenBonus'
  | 'bluePollenBonus'
  | 'redPollenBonus'
  | 'capacityBonus'
  | 'convertBonus'
  | 'speedBonus'
  | 'attackBonus'
  | 'defenseBonus'
  | 'critChanceBonus'
  | 'critPowerBonus';

export interface BeequipStatRoll {
  key: BeequipStatKey;
  value: number;
}

export interface BeequipSaveEntry {
  uid: string;
  beequipId: string;
  equippedBeeUid: string | null;
  level: number;
  rolls?: BeequipStatRoll[];
}

export type AmuletKind = 'star' | 'moon' | 'king_beetle' | 'stick_bug' | 'cog' | 'ant';

export interface AmuletBonuses {
  capacityBonus: number;
  pollenBonus: number;
  whitePollenBonus: number;
  bluePollenBonus: number;
  redPollenBonus: number;
  convertBonus: number;
  speedBonus: number;
  attackBonus: number;
  defenseBonus: number;
  critChanceBonus: number;
  critPowerBonus: number;
  instantConvertRatio: number;
}

export interface EquippedAmuletEntry {
  kind: AmuletKind;
  tier: number;
  tierName: string;
  rolls: number;
  bonuses: Partial<AmuletBonuses>;
}

export type AmuletSaveState = Partial<Record<AmuletKind, EquippedAmuletEntry>>;

export interface StarAmuletTierDef {
  tier: 1 | 2 | 3 | 4 | 5;
  name: string;
  requiredGiftedSpecies: number;
  honeyCost: number;
  color: string;
  baseBonuses: Partial<AmuletBonuses>;
}

export interface StickBugAmuletTierDef {
  tier: 1 | 2 | 3 | 4;
  name: string;
  requiredBestDamage: number;
  honeyCost: number;
  color: string;
  baseBonuses: Partial<AmuletBonuses>;
}

export interface KingBeetleAmuletTierDef {
  tier: 1 | 2 | 3 | 4;
  name: string;
  requiredKills: number;
  honeyCost: number;
  color: string;
  baseBonuses: Partial<AmuletBonuses>;
}

export interface CogAmuletTierDef {
  tier: 1 | 2 | 3 | 4 | 5;
  name: string;
  requiredBestRound: number;
  honeyCost: number;
  cogCost: number;
  color: string;
  baseBonuses: Partial<AmuletBonuses>;
}

export interface AntAmuletTierDef {
  tier: 1 | 2 | 3 | 4 | 5;
  name: string;
  requiredBestScore: number;
  honeyCost: number;
  color: string;
  baseBonuses: Partial<AmuletBonuses>;
}

export type DriveItemId = 'red_drive' | 'blue_drive' | 'white_drive' | 'glitched_drive';

export type RoboUpgradeId =
  | 'robo_white_boost'
  | 'robo_blue_boost'
  | 'robo_red_boost'
  | 'robo_all_pollen'
  | 'robo_capacity'
  | 'robo_convert'
  | 'robo_attack'
  | 'robo_speed'
  | 'robo_crit'
  | 'robo_ability_power'
  | 'robo_cog_bonus'
  | 'robo_time_extend';

export interface RoboUpgradeDef {
  id: RoboUpgradeId;
  name: string;
  description: string;
  cogCost: number;
  maxStacks: number;
  color: string;
  bonuses: Partial<{
    pollenBonus: number;
    whitePollenBonus: number;
    bluePollenBonus: number;
    redPollenBonus: number;
    capacityBonus: number;
    convertBonus: number;
    attackBonus: number;
    speedBonus: number;
    critChanceBonus: number;
    cogGainBonus: number;
    extraTimeSec: number;
  }>;
}

export type RoboMobKind = 'mechsquito' | 'cogmower' | 'mega_mechsquito' | 'golden_cogmower';

export interface RoboMobDef {
  kind: RoboMobKind;
  name: string;
  baseHp: number;
  damage: number;
  speed: number;
  aggroRadius: number;
  attackCooldown: number;
  minRound: number;
  cogReward: number;
  stickerChance: number;
  bodyColor: string;
  accentColor: string;
}

export interface RoboRunState {
  active: boolean;
  phase: 'round' | 'upgrade_choice';
  round: number;
  remainingSec: number;
  maxRoundSec: number;
  targetFieldId: FieldId;
  targetPollen: number;
  pollenCollected: number;
  targetMobs: number;
  mobsDefeated: number;
  cogsInRun: number;
  selectedUpgrades: RoboUpgradeId[];
  offeredUpgrades: RoboUpgradeId[];
  rerollsUsed: number;
  totalPollenInRun: number;
  totalMobsInRun: number;
}

export interface DigitalBeeEnhancements {
  redDrives: number;
  blueDrives: number;
  whiteDrives: number;
  glitchedDrives: number;
}

export interface RoboChallengeSaveState {
  bestRound: number;
  totalCogsEarned: number;
  runsCompleted: number;
  lastFreePassAtMs?: number;
  activeRun: RoboRunState | null;
  digitalEnhancements?: DigitalBeeEnhancements;
}

export type StickerId =
  | 'simple_sun'
  | 'golden_flower'
  | 'honey_drop'
  | 'blue_hive'
  | 'crimson_flame'
  | 'cobalt_star'
  | 'rubber_duck'
  | 'robot_bee'
  | 'cog_gear'
  | 'glitch_cube'
  | 'diamond_crown'
  | 'traffic_light'
  | 'tiny_house'
  | 'rainbow_cloud'
  | 'mythic_egg_sticker';

export type StickerRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface StickerDef {
  id: StickerId;
  name: string;
  rarity: StickerRarity;
  rarityLabel: string;
  description: string;
  sourceHint: string;
  color: string;
  accentColor: string;
  stackRewardHoney: number;
  stackRewardTickets: number;
  stackBonusLabel: string;
  stackBonus: Partial<{
    pollenBonus: number;
    whitePollenBonus: number;
    bluePollenBonus: number;
    redPollenBonus: number;
    capacityBonus: number;
    convertBonus: number;
    attackBonus: number;
    speedBonus: number;
    critChanceBonus: number;
    instantConvertRatio: number;
  }>;
}

export interface StickerSaveState {
  owned: Partial<Record<StickerId, number>>;
  stacked: StickerId[];
  totalDiscovered: number;
}

export interface AchievementSaveState {
  unlockedIds: string[];
  claimedIds: string[];
}

export interface FieldWindEntry {
  fieldId: FieldId;
  stacks: number;
  untilMs: number;
}

export interface WindShrineDonationLog {
  itemId: ItemId;
  amount: number;
  favorGained: number;
  windsGranted: Array<{ fieldId: FieldId; stacks: number }>;
  wildWindyFieldId: FieldId | null;
  tamedWindyBee: boolean;
  bonusLootLabel?: string;
  spiritMessage: string;
  atMs: number;
}

export interface WindShrineSaveState {
  favor: number;
  totalDonations: number;
  cloudVialsDonated: number;
  lastDonationAtMs?: number;
  activeWinds: Partial<Record<FieldId, FieldWindEntry>>;
  lastResult?: WindShrineDonationLog | null;
}

export interface ShrineOfferingDef {
  itemId: ItemId;
  favorPerUnit: number;
  maxPerDonation: number;
  windTier: 1 | 2 | 3 | 4;
  wildWindyChance: number;
  note: string;
}

export interface GameSaveState {
  saveVersion: number;
  lastSavedAtMs?: number;
  honey: number;
  pollen: number;
  tickets: number;
  backpackId: BackpackId;
  unlockedBackpacks: BackpackId[];
  toolId: ToolId;
  unlockedTools: ToolId[];
  sprinklerId: SprinklerId | null;
  unlockedSprinklers: SprinklerId[];
  maskId: MaskId | null;
  unlockedMasks: MaskId[];
  bootsId: BootsId | null;
  unlockedBoots: BootsId[];
  beltId: BeltId | null;
  unlockedBelts: BeltId[];
  guardId?: GuardId | null;
  unlockedGuards?: GuardId[];
  hiveSlots: number;
  treats: number;
  starTreats: number;
  eggInventory: Partial<Record<EggId, number>>;
  items: Record<ConsumableItemId, number>;
  inventory: Record<string, number>;
  bees: OwnedBee[];
  purchasedEventBees?: BeeSpeciesId[];
  tabbyLoveStacks?: number;
  amulets?: AmuletSaveState;
  fieldId: FieldId;
  discoveredFields: FieldId[];
  seenFields: FieldId[];
  bearQuests: Record<BearId, BearQuestProgress>;
  dispenserLastClaim: Record<DispenserId, number>;
  fieldBoosterFieldId: FieldId | null;
  fieldBoosterExtraFieldId?: FieldId | null;
  fieldBoosterMult?: number;
  hotbarSlots?: HotbarAssignableId[];
  blenderQueue?: BlenderJob | null;
  planters?: PlanterSaveEntry[];
  nectars?: NectarLevelsSave;
  events?: WorldEventsSaveState;
  beequips?: BeequipSaveEntry[];
  achievements?: AchievementSaveState;
  cogs?: number;
  roboChallenge?: RoboChallengeSaveState;
  stickers?: StickerSaveState;
  windShrine?: WindShrineSaveState;
  stats: GameStats;
  muted: boolean;
  screenShake?: boolean;
}

export interface TabBadgeCounts {
  swarm: number;
  shop: number;
  inventory: number;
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

export interface ActiveQuestTrackerEntry {
  bearId: BearId;
  bearName: string;
  accentColor: string;
  questTitle: string;
  progressLabel: string;
  ratio: number;
  canComplete: boolean;
}

export interface HudSnapshot {
  honey: number;
  pollen: number;
  tickets: number;
  capacity: number;
  backpackName: string;
  isBackpackFull: boolean;
  inHiveZone: boolean;
  convertRate: number;
  toolId: ToolId;
  toolName: string;
  guardId: GuardId | null;
  sprinklerId: SprinklerId | null;
  placedSprinklersCount: number;
  maxSprinklers: number;
  beeCount: number;
  hiveSlots: number;
  treats: number;
  playerHp: number;
  playerMaxHp: number;
  fieldId: FieldId | null;
  locationName: string;
  fieldColorLabel: string;
  fieldMultLabel: string;
  worldMeters: { x: number; y: number };
  playerWorldPos: { x: number; y: number };
  pollenMultiplier: number;
  pollenByColor: PollenByColor;
  buffs: BuffHudEntry[];
  hotbarSlots: HotbarAssignableId[];
  hotbarCounts: Record<HotbarAssignableId, number>;
  blenderQueue: BlenderJob | null;
  activeQuests: ActiveQuestTrackerEntry[];
  nearBear: {
    id: BearId;
    name: string;
    role: string;
    questTitle: string;
    canComplete: boolean;
  } | null;
  nearDispenser: {
    id: DispenserId;
    name: string;
    ready: boolean;
    remainingSec: number;
  } | null;
  nearCannon?: {
    id: CannonId;
    name: string;
    targetFieldId: FieldId;
    targetFieldName: string;
    unlocked: boolean;
    requiredBees: number;
  } | null;
  converting: boolean;
  banner: BannerMessage | null;
  bossBar: {
    kind: BossKind;
    name: string;
    hp: number;
    maxHp: number;
    level: number;
    color: string;
    phase: 1 | 2;
    isRogue?: boolean;
  } | null;
  rogueHint?: {
    kind: 'stinger' | 'vicious_bee' | 'windy_bee';
    fieldId: FieldId;
    label: string;
  } | null;
  nectars?: NectarHudEntry[];
  activePlantersCount?: number;
  readyPlantersCount?: number;
  activeSprout?: {
    tierId: SproutTierId;
    tierName: string;
    fieldId: FieldId;
    fieldName: string;
    pollenRemaining: number;
    pollenMax: number;
    remainingSec: number;
    color: string;
  } | null;
  honeystormRemainingSec?: number;
  honeystormCooldownSec?: number;
  stickBugChallenge?: {
    active: boolean;
    fieldId: FieldId;
    fieldName: string;
    hp: number;
    maxHp: number;
    totalDamage: number;
    remainingSec: number;
    totemsAlive: number;
  } | null;
  stickBugCooldownSec?: number;
  magicBeanCount?: number;
  cogs?: number;
  roboPassCount?: number;
  stackedStickersCount?: number;
  totalOwnedStickersCount?: number;
  roboChallenge?: {
    active: boolean;
    phase: 'round' | 'upgrade_choice';
    round: number;
    remainingSec: number;
    targetFieldId: FieldId;
    targetFieldName: string;
    pollenCollected: number;
    targetPollen: number;
    mobsDefeated: number;
    targetMobs: number;
    cogsInRun: number;
  } | null;
  nearWindShrine?: {
    ready: boolean;
    remainingSec: number;
    unlocked: boolean;
  } | null;
  activeFieldWinds?: Array<{
    fieldId: FieldId;
    fieldName: string;
    stacks: number;
    pollenBonusPct: number;
    instantConvertPct: number;
    remainingSec: number;
  }>;
  currentFieldWind?: {
    fieldId: FieldId;
    stacks: number;
    pollenBonusPct: number;
    instantConvertPct: number;
    remainingSec: number;
  } | null;
  meteorShowerRemainingSec?: number;
  meteorShowerCooldownSec?: number;
  gumdropRainRemainingSec?: number;
  gumdropRainCooldownSec?: number;
  beesmasActive?: boolean;
  antChallenge?: {
    active: boolean;
    wave: number;
    score: number;
    remainingSec: number;
    mobsAlive: number;
    fieldName: string;
  } | null;
  antPassCount?: number;
  readyEventsCount?: number;
}

export interface MasteryBonuses {
  pollenBonus: number;
  capacityBonus: number;
  convertBonus: number;
  attackBonus: number;
}

export interface MasteryRankDef {
  rank: number;
  title: string;
  requiredPoints: number;
  color: string;
  bonuses: MasteryBonuses;
}

export type MetaMilestoneId =
  | 'first_honey'
  | 'honey_baron'
  | 'bee_collector_10'
  | 'hive_25'
  | 'hive_50'
  | 'gifted_swarm_8'
  | 'field_explorer_10'
  | 'field_master_17'
  | 'quest_helper_10'
  | 'boss_hunter_5'
  | 'nectar_keeper'
  | 'amulet_forger_4'
  | 'badge_master_15'
  | 'sticker_curator_5'
  | 'challenger_triad'
  | 'grand_beekeeper';

export interface MetaMilestoneDef {
  id: MetaMilestoneId;
  title: string;
  description: string;
  metricLabel: string;
  target: number;
  masteryPoints: number;
  rewardTickets: number;
  rewardHoney?: number;
  rewardItem?: { itemId: ItemId; count: number };
  color: string;
}

export interface MetaMilestoneView {
  def: MetaMilestoneDef;
  value: number;
  reached: boolean;
  claimed: boolean;
  ratio: number;
}

export interface MasteryRankSummary {
  points: number;
  rank: MasteryRankDef;
  nextRank: MasteryRankDef | null;
  progressRatio: number;
  bonuses: MasteryBonuses;
  claimedMilestones: number;
  totalMilestones: number;
  claimableMilestones: number;
}

export interface CollectionProgressSummary {
  uniqueBeesOwned: number;
  totalBeesSpecies: number;
  uniqueGiftedOwned: number;
  unlockedFieldsCount: number;
  totalFieldsCount: number;
  unlockedGearCount: number;
  totalGearCount: number;
  amuletsOwned: number;
  totalAmulets: number;
  claimedBadgeTiers: number;
  totalBadgeTiers: number;
  stackedStickers: number;
  totalStickers: number;
  overallPercent: number;
}

export interface OfflineSummary {
  elapsedSec: number;
  readyPlantersCount: number;
  blenderCompleted: boolean;
}

export type AutoJellyTarget =
  | 'gifted'
  | 'legendary_plus'
  | 'mythic'
  | 'gifted_or_mythic'
  | BeeSpeciesId;

export interface AutoJellyResult {
  ok: boolean;
  reason?: 'no_item' | 'no_bee' | 'is_event_bee' | 'invalid_target';
  matched: boolean;
  attempts: number;
  finalSpecies?: BeeSpecies;
  becameGifted?: boolean;
  state: GameSaveState;
}


