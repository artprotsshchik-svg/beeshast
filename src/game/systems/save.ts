import {
  AMULET_KINDS,
  BACKPACK_BY_ID,
  BEARS,
  BEE_SPECIES,
  BEEQUIP_BY_ID,
  BEEQUIP_STAT_LABEL,
  BELT_BY_ID,
  BLENDER_RECIPE_BY_ID,
  BOOTS_BY_ID,
  BOSS_BY_ID,
  DEFAULT_HOTBAR_SLOTS,
  DISPENSERS,
  FIELD_BY_ID,
  GUARD_BY_ID,
  HOTBAR_ASSIGNABLE_ITEMS,
  INITIAL_HIVE_SLOTS,
  MASK_BY_ID,
  MAX_BEE_LEVEL,
  MAX_BEEQUIP_LEVEL,
  MAX_HIVE_SLOTS,
  MAX_TABBY_LOVE_STACKS,
  MOBS,
  PLANTER_BY_ID,
  ROBO_UPGRADE_BY_ID,
  SPRINKLER_BY_ID,
  STICKER_BY_ID,
  TOOL_BY_ID,
} from '../catalog';
import type {
  AchievementSaveState,
  AmuletBonuses,
  AmuletKind,
  AmuletSaveState,
  BackpackId,
  BearId,
  BearQuestProgress,
  BeeMutationKind,
  BeeSpeciesId,
  BeequipSaveEntry,
  BeequipStatKey,
  BeequipStatRoll,
  BeltId,
  BlenderJob,
  BlenderRecipeId,
  BootsId,
  BossKind,
  ConsumableItemId,
  DispenserId,
  EggId,
  FieldId,
  GameSaveState,
  GuardId,
  HotbarAssignableId,
  MaskId,
  MobKind,
  NectarKind,
  NectarLevelsSave,
  OwnedBee,
  PlanterId,
  PlanterSaveEntry,
  PollenByColor,
  RoboChallengeSaveState,
  RoboRunState,
  RoboUpgradeId,
  SprinklerId,
  StickerId,
  StickerSaveState,
  ToolId,
  WindShrineSaveState,
  WorldEventsSaveState,
} from '../types';
import { getBackpackCapacity } from './economy';
import {
  buildInventoryFromState,
  createInitialConsumableItems,
  createInitialInventory,
  syncLegacyContainersFromInventory,
} from './items';
import { createInitialBearQuests } from './quests';
import { clampNowMs } from './realtime';
import { createInitialRoboChallengeState } from './roboChallenge';
import { createInitialStickerState } from './stickers';
import { createInitialWindShrineState } from './windShrine';

export const SAVE_VERSION = 9;
export const SAVE_STORAGE_KEY = 'roy_i_med_save_v9';
export const LEGACY_SAVE_STORAGE_KEY_V8 = 'roy_i_med_save_v8';
export const LEGACY_SAVE_STORAGE_KEY_V7 = 'roy_i_med_save_v7';
export const LEGACY_SAVE_STORAGE_KEY_V6 = 'roy_i_med_save_v6';
export const LEGACY_SAVE_STORAGE_KEY_V5 = 'roy_i_med_save_v5';
export const LEGACY_SAVE_STORAGE_KEY_V4 = 'roy_i_med_save_v4';
export const LEGACY_SAVE_STORAGE_KEY_V3 = 'roy_i_med_save_v3';

function createInitialDispenserClaims(): Record<DispenserId, number> {
  return {
    honey_dispenser: 0,
    treat_dispenser: 0,
    field_booster: 0,
    ticket_clock: 0,
    glue_dispenser: 0,
    coconut_dispenser: 0,
    strawberry_dispenser: 0,
    blueberry_dispenser: 0,
    royal_jelly_dispenser: 0,
    red_field_booster: 0,
    blue_field_booster: 0,
    mountain_field_booster: 0,
  };
}

export function createInitialSaveState(nowMs = 0): GameSaveState {
  return {
    saveVersion: SAVE_VERSION,
    lastSavedAtMs: clampNowMs(nowMs, 0),
    honey: 0,
    pollen: 0,
    tickets: 5,
    backpackId: 'pouch',
    unlockedBackpacks: ['pouch'],
    toolId: 'scoop',
    unlockedTools: ['scoop'],
    sprinklerId: null,
    unlockedSprinklers: [],
    maskId: null,
    unlockedMasks: [],
    bootsId: null,
    unlockedBoots: [],
    beltId: null,
    unlockedBelts: [],
    guardId: null,
    unlockedGuards: [],
    hiveSlots: INITIAL_HIVE_SLOTS,
    treats: 5,
    starTreats: 0,
    eggInventory: {},
    items: createInitialConsumableItems(),
    inventory: createInitialInventory(),
    bees: [{ uid: 'bee-1', speciesId: 'basic', level: 1, xp: 0 }],
    purchasedEventBees: [],
    tabbyLoveStacks: 0,
    amulets: {},
    fieldId: 'dandelion',
    discoveredFields: ['dandelion'],
    seenFields: ['dandelion', 'sunflower', 'mushroom', 'blue_flower', 'clover'],
    bearQuests: createInitialBearQuests(),
    dispenserLastClaim: createInitialDispenserClaims(),
    fieldBoosterFieldId: null,
    fieldBoosterExtraFieldId: null,
    fieldBoosterMult: 2,
    hotbarSlots: [...DEFAULT_HOTBAR_SLOTS],
    blenderQueue: null,
    planters: [],
    nectars: {},
    events: {},
    beequips: [],
    achievements: { unlockedIds: [], claimedIds: [] },
    cogs: 0,
    roboChallenge: createInitialRoboChallengeState(),
    stickers: createInitialStickerState(),
    windShrine: createInitialWindShrineState(),
    stats: {
      totalPollen: 0,
      pollenByColor: { white: 0, blue: 0, red: 0 },
      totalHoney: 0,
      runHoney: 0,
      convertedHoney: 0,
      abilitiesTriggered: 0,
      upgradesBought: 0,
      toolSwings: 0,
      synergiesTriggered: 0,
      distanceWalked: 0,
      bearBossDefeats: 0,
      mobsDefeated: 0,
      bossesDefeated: 0,
      questsCompleted: 0,
      mobsByKind: {},
      bossesByKind: {},
      eggsHatched: 0,
      treatsFed: 0,
    },
    muted: false,
    screenShake: true,
  };
}

export function serializeSaveState(state: GameSaveState, nowMs = Date.now()): string {
  const rebuiltInv = buildInventoryFromState(state);
  const synced = syncLegacyContainersFromInventory(state, rebuiltInv);
  return JSON.stringify({
    ...state,
    ...synced,
    saveVersion: SAVE_VERSION,
    lastSavedAtMs: clampNowMs(nowMs, state.lastSavedAtMs ?? 0),
  });
}

interface LegacySaveLike {
  saveVersion?: number;
  lastSavedAtMs?: number;
  honey?: number;
  pollen?: number;
  tickets?: number;
  backpackId?: string;
  unlockedBackpacks?: string[];
  toolId?: string;
  unlockedTools?: string[];
  sprinklerId?: string | null;
  unlockedSprinklers?: string[];
  maskId?: string | null;
  unlockedMasks?: string[];
  bootsId?: string | null;
  unlockedBoots?: string[];
  beltId?: string | null;
  unlockedBelts?: string[];
  guardId?: string | null;
  unlockedGuards?: string[];
  hiveSlots?: number;
  treats?: number;
  starTreats?: number;
  eggInventory?: Partial<Record<EggId, number>>;
  items?: Partial<Record<ConsumableItemId, number>>;
  inventory?: Record<string, unknown>;
  fieldId?: string;
  discoveredFields?: string[];
  seenFields?: string[];
  biomeId?: string;
  seenBiomes?: string[];
  bearQuests?: Partial<Record<BearId, BearQuestProgress>>;
  dispenserLastClaim?: Partial<Record<DispenserId, number>>;
  fieldBoosterFieldId?: string | null;
  fieldBoosterExtraFieldId?: string | null;
  fieldBoosterMult?: number;
  hotbarSlots?: unknown;
  blenderQueue?: unknown;
  planters?: unknown;
  nectars?: unknown;
  events?: unknown;
  beequips?: unknown;
  achievements?: unknown;
  purchasedEventBees?: unknown;
  tabbyLoveStacks?: unknown;
  amulets?: unknown;
  cogs?: unknown;
  roboChallenge?: unknown;
  stickers?: unknown;
  windShrine?: unknown;
  bees?: Array<{
    uid?: string;
    speciesId?: BeeSpeciesId;
    level?: number;
    xp?: number;
    tier?: number;
    gifted?: boolean;
    mutation?: { kind?: BeeMutationKind; valuePct?: number };
    radioactive?: boolean;
  }>;
  stats?: Partial<GameSaveState['stats']> & {
    netSwings?: number;
    mergesDone?: number;
  };
  muted?: boolean;
  screenShake?: boolean;
}

function sanitizePlanters(raw: unknown): PlanterSaveEntry[] {
  if (!Array.isArray(raw)) return [];
  const valid: PlanterSaveEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Partial<PlanterSaveEntry>;
    if (
      typeof entry.slot === 'number' &&
      typeof entry.planterId === 'string' &&
      entry.planterId in PLANTER_BY_ID &&
      typeof entry.fieldId === 'string' &&
      entry.fieldId in FIELD_BY_ID
    ) {
      const def = PLANTER_BY_ID[entry.planterId as PlanterId];
      const dur =
        typeof entry.durationSec === 'number' && entry.durationSec > 0
          ? entry.durationSec
          : def.durationSec;
      const clean: PlanterSaveEntry = {
        slot: Math.max(0, Math.floor(entry.slot)),
        planterId: entry.planterId,
        fieldId: entry.fieldId,
        plantedAtMs: clampNowMs(entry.plantedAtMs, 0),
        durationSec: dur,
        progressSec:
          typeof entry.progressSec === 'number' && entry.progressSec >= 0
            ? Math.min(dur, entry.progressSec)
            : 0,
      };
      if (typeof entry.x === 'number' && Number.isFinite(entry.x)) {
        clean.x = entry.x;
      }
      if (typeof entry.y === 'number' && Number.isFinite(entry.y)) {
        clean.y = entry.y;
      }
      valid.push(clean);
    }
  }
  return valid;
}

const VALID_NECTARS: NectarKind[] = [
  'comforting',
  'refreshing',
  'satisfying',
  'motivating',
  'invigorating',
];

function sanitizeNectars(raw: unknown): NectarLevelsSave {
  if (!raw || typeof raw !== 'object') return {};
  const src = raw as Record<string, unknown>;
  const out: NectarLevelsSave = {};
  for (const k of VALID_NECTARS) {
    const v = src[k];
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      out[k] = v;
    }
  }
  return out;
}

function sanitizeEvents(raw: unknown): WorldEventsSaveState {
  if (!raw || typeof raw !== 'object') return {};
  const src = raw as Partial<WorldEventsSaveState>;
  const out: WorldEventsSaveState = {};
  const numKeys: Array<
    keyof Pick<
      WorldEventsSaveState,
      | 'lastSproutAtMs'
      | 'lastHoneystormAtMs'
      | 'lastStickBugAtMs'
      | 'lastViciousAtMs'
      | 'lastWindyAtMs'
      | 'bestStickBugDamage'
      | 'lastMeteorShowerAtMs'
      | 'lastGumdropRainAtMs'
      | 'lastMondoAtMs'
      | 'lastAntChallengeAtMs'
      | 'lastFreeAntPassAtMs'
      | 'bestAntScore'
      | 'lastBeesmasGiftAtMs'
    >
  > = [
    'lastSproutAtMs',
    'lastHoneystormAtMs',
    'lastStickBugAtMs',
    'lastViciousAtMs',
    'lastWindyAtMs',
    'bestStickBugDamage',
    'lastMeteorShowerAtMs',
    'lastGumdropRainAtMs',
    'lastMondoAtMs',
    'lastAntChallengeAtMs',
    'lastFreeAntPassAtMs',
    'bestAntScore',
    'lastBeesmasGiftAtMs',
  ];
  for (const key of numKeys) {
    const val = src[key];
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      out[key] = Math.floor(val);
    }
  }
  if (typeof src.beesmasEnabled === 'boolean') {
    out.beesmasEnabled = src.beesmasEnabled;
  }
  if (src.lastMemoryMatchAtMs && typeof src.lastMemoryMatchAtMs === 'object') {
    const mm: NonNullable<WorldEventsSaveState['lastMemoryMatchAtMs']> = {};
    for (const tierId of ['normal', 'night', 'extreme'] as const) {
      const val = src.lastMemoryMatchAtMs[tierId];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        mm[tierId] = Math.floor(val);
      }
    }
    if (Object.keys(mm).length > 0) {
      out.lastMemoryMatchAtMs = mm;
    }
  }
  return out;
}

function sanitizeBeequips(raw: unknown): BeequipSaveEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: BeequipSaveEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Partial<BeequipSaveEntry>;
    if (
      typeof entry.uid === 'string' &&
      entry.uid.length > 0 &&
      typeof entry.beequipId === 'string' &&
      entry.beequipId in BEEQUIP_BY_ID
    ) {
      const rawLevel =
        typeof entry.level === 'number' && Number.isFinite(entry.level) && entry.level >= 1
          ? Math.floor(entry.level)
          : 1;
      const cleanRolls: BeequipStatRoll[] = [];
      if (Array.isArray(entry.rolls)) {
        for (const r of entry.rolls.slice(0, 5)) {
          if (
            r &&
            typeof r === 'object' &&
            typeof r.key === 'string' &&
            r.key in BEEQUIP_STAT_LABEL &&
            typeof r.value === 'number' &&
            Number.isFinite(r.value) &&
            r.value > 0
          ) {
            cleanRolls.push({
              key: r.key as BeequipStatKey,
              value: Math.min(0.5, Math.round(r.value * 100) / 100),
            });
          }
        }
      }
      out.push({
        uid: entry.uid,
        beequipId: entry.beequipId,
        equippedBeeUid:
          typeof entry.equippedBeeUid === 'string' ? entry.equippedBeeUid : null,
        level: Math.max(1, Math.min(MAX_BEEQUIP_LEVEL, rawLevel)),
        ...(cleanRolls.length > 0 ? { rolls: cleanRolls } : {}),
      });
    }
  }
  return out;
}

const VALID_HOTBAR_ASSIGNABLE_SET = new Set<string>(HOTBAR_ASSIGNABLE_ITEMS);

function sanitizeHotbarSlots(raw: unknown): HotbarAssignableId[] {
  const slots: HotbarAssignableId[] = [...DEFAULT_HOTBAR_SLOTS];
  if (!Array.isArray(raw)) return slots;
  for (let i = 0; i < 10; i++) {
    const candidate = raw[i];
    if (typeof candidate === 'string' && VALID_HOTBAR_ASSIGNABLE_SET.has(candidate)) {
      slots[i] = candidate as HotbarAssignableId;
    }
  }
  return slots;
}

function sanitizeBlenderQueue(raw: unknown): BlenderJob | null {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw as Partial<BlenderJob>;
  if (typeof src.recipeId !== 'string' || !(src.recipeId in BLENDER_RECIPE_BY_ID)) {
    return null;
  }
  const recipe = BLENDER_RECIPE_BY_ID[src.recipeId as BlenderRecipeId];
  const count =
    typeof src.count === 'number' && Number.isFinite(src.count) && src.count >= 1
      ? Math.min(99, Math.floor(src.count))
      : 1;
  const durationSec =
    typeof src.durationSec === 'number' && Number.isFinite(src.durationSec) && src.durationSec > 0
      ? src.durationSec
      : recipe.durationSec * count;
  const progressSec =
    typeof src.progressSec === 'number' && Number.isFinite(src.progressSec) && src.progressSec >= 0
      ? Math.min(durationSec, src.progressSec)
      : 0;
  return {
    recipeId: src.recipeId as BlenderRecipeId,
    count,
    durationSec,
    progressSec,
    startedAtMs: clampNowMs(src.startedAtMs, 0),
  };
}

function sanitizeAchievements(raw: unknown): AchievementSaveState {
  if (!raw || typeof raw !== 'object') {
    return { unlockedIds: [], claimedIds: [] };
  }
  const src = raw as Partial<AchievementSaveState>;
  const unlockedIds = Array.isArray(src.unlockedIds)
    ? Array.from(new Set(src.unlockedIds.filter((x): x is string => typeof x === 'string')))
    : [];
  const claimedIds = Array.isArray(src.claimedIds)
    ? Array.from(new Set(src.claimedIds.filter((x): x is string => typeof x === 'string')))
    : [];
  return { unlockedIds, claimedIds };
}

const VALID_AMULET_BONUS_KEYS: Array<keyof AmuletBonuses> = [
  'capacityBonus',
  'pollenBonus',
  'whitePollenBonus',
  'bluePollenBonus',
  'redPollenBonus',
  'convertBonus',
  'speedBonus',
  'attackBonus',
  'defenseBonus',
  'critChanceBonus',
  'critPowerBonus',
  'instantConvertRatio',
];

function sanitizeAmulets(raw: unknown): AmuletSaveState {
  if (!raw || typeof raw !== 'object') return {};
  const src = raw as Record<string, unknown>;
  const out: AmuletSaveState = {};
  for (const kind of AMULET_KINDS) {
    const entry = src[kind];
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const rawBonuses = obj.bonuses;
    const cleanBonuses: Partial<AmuletBonuses> = {};
    if (rawBonuses && typeof rawBonuses === 'object') {
      const bSrc = rawBonuses as Record<string, unknown>;
      for (const bk of VALID_AMULET_BONUS_KEYS) {
        const val = bSrc[bk];
        if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
          cleanBonuses[bk] = Math.min(2, val);
        }
      }
    }
    out[kind as AmuletKind] = {
      kind,
      tier:
        typeof obj.tier === 'number' && Number.isFinite(obj.tier)
          ? Math.max(1, Math.min(5, Math.floor(obj.tier)))
          : 1,
      tierName: typeof obj.tierName === 'string' && obj.tierName.length > 0 ? obj.tierName : kind,
      rolls:
        typeof obj.rolls === 'number' && Number.isFinite(obj.rolls) && obj.rolls >= 1
          ? Math.floor(obj.rolls)
          : 1,
      bonuses: cleanBonuses,
    };
  }
  return out;
}

function sanitizePurchasedEventBees(
  raw: unknown,
  bees: OwnedBee[],
): BeeSpeciesId[] {
  const out = new Set<BeeSpeciesId>();
  if (Array.isArray(raw)) {
    for (const id of raw) {
      if (typeof id === 'string' && id in BEE_SPECIES && BEE_SPECIES[id as BeeSpeciesId].rarity === 'event') {
        out.add(id as BeeSpeciesId);
      }
    }
  }
  for (const b of bees) {
    if (BEE_SPECIES[b.speciesId]?.rarity === 'event') {
      out.add(b.speciesId);
    }
  }
  return Array.from(out);
}

function sanitizeKillCounts<K extends string>(
  raw: unknown,
  validMap: Record<string, unknown>,
): Partial<Record<K, number>> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Partial<Record<K, number>> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (k in validMap && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      out[k as K] = Math.floor(v);
    }
  }
  return out;
}

function sanitizeRoboRunState(raw: unknown): RoboRunState | null {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw as Partial<RoboRunState>;
  if (!src.active) return null;
  const round =
    typeof src.round === 'number' && Number.isFinite(src.round) && src.round >= 1
      ? Math.min(25, Math.floor(src.round))
      : 1;
  const maxRoundSec =
    typeof src.maxRoundSec === 'number' && Number.isFinite(src.maxRoundSec) && src.maxRoundSec >= 20
      ? Math.min(180, Math.round(src.maxRoundSec))
      : 65;
  const remainingSec =
    typeof src.remainingSec === 'number' && Number.isFinite(src.remainingSec) && src.remainingSec >= 0
      ? Math.min(maxRoundSec, src.remainingSec)
      : maxRoundSec;
  const targetFieldId: FieldId =
    typeof src.targetFieldId === 'string' && src.targetFieldId in FIELD_BY_ID
      ? (src.targetFieldId as FieldId)
      : 'dandelion';
  const targetPollen =
    typeof src.targetPollen === 'number' && Number.isFinite(src.targetPollen) && src.targetPollen > 0
      ? Math.round(src.targetPollen)
      : 500;
  const pollenCollected =
    typeof src.pollenCollected === 'number' && Number.isFinite(src.pollenCollected) && src.pollenCollected >= 0
      ? src.pollenCollected
      : 0;
  const targetMobs =
    typeof src.targetMobs === 'number' && Number.isFinite(src.targetMobs) && src.targetMobs >= 1
      ? Math.floor(src.targetMobs)
      : 2;
  const mobsDefeated =
    typeof src.mobsDefeated === 'number' && Number.isFinite(src.mobsDefeated) && src.mobsDefeated >= 0
      ? Math.floor(src.mobsDefeated)
      : 0;
  const selectedUpgrades = Array.isArray(src.selectedUpgrades)
    ? src.selectedUpgrades.filter((id): id is RoboUpgradeId => typeof id === 'string' && id in ROBO_UPGRADE_BY_ID)
    : [];
  const offeredUpgrades = Array.isArray(src.offeredUpgrades)
    ? src.offeredUpgrades.filter((id): id is RoboUpgradeId => typeof id === 'string' && id in ROBO_UPGRADE_BY_ID)
    : [];

  return {
    active: true,
    phase: src.phase === 'upgrade_choice' ? 'upgrade_choice' : 'round',
    round,
    remainingSec,
    maxRoundSec,
    targetFieldId,
    targetPollen,
    pollenCollected,
    targetMobs,
    mobsDefeated,
    cogsInRun:
      typeof src.cogsInRun === 'number' && Number.isFinite(src.cogsInRun) && src.cogsInRun >= 0
        ? Math.floor(src.cogsInRun)
        : 0,
    selectedUpgrades,
    offeredUpgrades,
    rerollsUsed:
      typeof src.rerollsUsed === 'number' && Number.isFinite(src.rerollsUsed) && src.rerollsUsed >= 0
        ? Math.floor(src.rerollsUsed)
        : 0,
    totalPollenInRun:
      typeof src.totalPollenInRun === 'number' && Number.isFinite(src.totalPollenInRun) && src.totalPollenInRun >= 0
        ? src.totalPollenInRun
        : 0,
    totalMobsInRun:
      typeof src.totalMobsInRun === 'number' && Number.isFinite(src.totalMobsInRun) && src.totalMobsInRun >= 0
        ? Math.floor(src.totalMobsInRun)
        : 0,
  };
}

function sanitizeRoboChallenge(raw: unknown): RoboChallengeSaveState {
  const base = createInitialRoboChallengeState();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<RoboChallengeSaveState>;
  const enh = src.digitalEnhancements;
  return {
    bestRound:
      typeof src.bestRound === 'number' && Number.isFinite(src.bestRound) && src.bestRound >= 0
        ? Math.min(25, Math.floor(src.bestRound))
        : 0,
    totalCogsEarned:
      typeof src.totalCogsEarned === 'number' && Number.isFinite(src.totalCogsEarned) && src.totalCogsEarned >= 0
        ? Math.floor(src.totalCogsEarned)
        : 0,
    runsCompleted:
      typeof src.runsCompleted === 'number' && Number.isFinite(src.runsCompleted) && src.runsCompleted >= 0
        ? Math.floor(src.runsCompleted)
        : 0,
    lastFreePassAtMs: clampNowMs(src.lastFreePassAtMs, 0),
    activeRun: sanitizeRoboRunState(src.activeRun),
    digitalEnhancements: {
      redDrives:
        typeof enh?.redDrives === 'number' && Number.isFinite(enh.redDrives) && enh.redDrives >= 0
          ? Math.min(25, Math.floor(enh.redDrives))
          : 0,
      blueDrives:
        typeof enh?.blueDrives === 'number' && Number.isFinite(enh.blueDrives) && enh.blueDrives >= 0
          ? Math.min(25, Math.floor(enh.blueDrives))
          : 0,
      whiteDrives:
        typeof enh?.whiteDrives === 'number' && Number.isFinite(enh.whiteDrives) && enh.whiteDrives >= 0
          ? Math.min(25, Math.floor(enh.whiteDrives))
          : 0,
      glitchedDrives:
        typeof enh?.glitchedDrives === 'number' && Number.isFinite(enh.glitchedDrives) && enh.glitchedDrives >= 0
          ? Math.min(25, Math.floor(enh.glitchedDrives))
          : 0,
    },
  };
}

function sanitizeStickers(raw: unknown): StickerSaveState {
  const base = createInitialStickerState();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<StickerSaveState>;
  const owned: Partial<Record<StickerId, number>> = {};
  if (src.owned && typeof src.owned === 'object') {
    for (const [k, v] of Object.entries(src.owned)) {
      if (k in STICKER_BY_ID && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        owned[k as StickerId] = Math.floor(v);
      }
    }
  }
  const stacked = Array.isArray(src.stacked)
    ? Array.from(
        new Set(
          src.stacked.filter((id): id is StickerId => typeof id === 'string' && id in STICKER_BY_ID),
        ),
      )
    : [];
  const totalDiscovered =
    typeof src.totalDiscovered === 'number' && Number.isFinite(src.totalDiscovered) && src.totalDiscovered >= 0
      ? Math.floor(src.totalDiscovered)
      : stacked.length + Object.values(owned).reduce((a, b) => a + (b ?? 0), 0);
  return { owned, stacked, totalDiscovered };
}

function sanitizeWindShrine(raw: unknown): WindShrineSaveState {
  const base = createInitialWindShrineState();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<WindShrineSaveState>;
  const activeWinds: WindShrineSaveState['activeWinds'] = {};
  if (src.activeWinds && typeof src.activeWinds === 'object') {
    for (const [k, entry] of Object.entries(src.activeWinds)) {
      if (
        k in FIELD_BY_ID &&
        entry &&
        typeof entry === 'object' &&
        typeof entry.stacks === 'number' &&
        Number.isFinite(entry.stacks) &&
        entry.stacks > 0 &&
        typeof entry.untilMs === 'number' &&
        Number.isFinite(entry.untilMs) &&
        entry.untilMs > 0
      ) {
        activeWinds[k as FieldId] = {
          fieldId: k as FieldId,
          stacks: Math.max(1, Math.min(12, Math.floor(entry.stacks))),
          untilMs: Math.floor(entry.untilMs),
        };
      }
    }
  }
  return {
    favor:
      typeof src.favor === 'number' && Number.isFinite(src.favor) && src.favor >= 0
        ? Math.floor(src.favor)
        : 0,
    totalDonations:
      typeof src.totalDonations === 'number' &&
      Number.isFinite(src.totalDonations) &&
      src.totalDonations >= 0
        ? Math.floor(src.totalDonations)
        : 0,
    cloudVialsDonated:
      typeof src.cloudVialsDonated === 'number' &&
      Number.isFinite(src.cloudVialsDonated) &&
      src.cloudVialsDonated >= 0
        ? Math.floor(src.cloudVialsDonated)
        : 0,
    lastDonationAtMs: clampNowMs(src.lastDonationAtMs, 0),
    activeWinds,
    lastResult: src.lastResult && typeof src.lastResult === 'object' ? src.lastResult : null,
  };
}

export function deserializeSaveState(raw: string | null): GameSaveState {
  const base = createInitialSaveState();
  if (!raw) return base;
  try {
    const parsedRaw = JSON.parse(raw);
    if (!parsedRaw || typeof parsedRaw !== 'object') return base;
    const parsed = parsedRaw as LegacySaveLike;

    const unlockedBackpacks: BackpackId[] = Array.isArray(parsed.unlockedBackpacks)
      ? parsed.unlockedBackpacks.filter((id): id is BackpackId => id in BACKPACK_BY_ID)
      : ['pouch'];
    if (!unlockedBackpacks.includes('pouch')) unlockedBackpacks.unshift('pouch');
    const backpackId: BackpackId =
      parsed.backpackId && parsed.backpackId in BACKPACK_BY_ID
        ? (parsed.backpackId as BackpackId)
        : 'pouch';

    const unlockedTools: ToolId[] = Array.isArray(parsed.unlockedTools)
      ? parsed.unlockedTools.filter((id): id is ToolId => id in TOOL_BY_ID)
      : ['scoop'];
    if (!unlockedTools.includes('scoop')) unlockedTools.unshift('scoop');
    const toolId: ToolId =
      parsed.toolId && parsed.toolId in TOOL_BY_ID
        ? (parsed.toolId as ToolId)
        : 'scoop';

    const unlockedSprinklers: SprinklerId[] = Array.isArray(parsed.unlockedSprinklers)
      ? parsed.unlockedSprinklers.filter((id): id is SprinklerId => id in SPRINKLER_BY_ID)
      : [];
    const sprinklerId: SprinklerId | null =
      parsed.sprinklerId && parsed.sprinklerId in SPRINKLER_BY_ID
        ? (parsed.sprinklerId as SprinklerId)
        : unlockedSprinklers[unlockedSprinklers.length - 1] ?? null;

    const unlockedMasks: MaskId[] = Array.isArray(parsed.unlockedMasks)
      ? parsed.unlockedMasks.filter((id): id is MaskId => id in MASK_BY_ID)
      : [];
    const maskId: MaskId | null =
      parsed.maskId && parsed.maskId in MASK_BY_ID
        ? (parsed.maskId as MaskId)
        : unlockedMasks[unlockedMasks.length - 1] ?? null;

    const unlockedBoots: BootsId[] = Array.isArray(parsed.unlockedBoots)
      ? parsed.unlockedBoots.filter((id): id is BootsId => id in BOOTS_BY_ID)
      : [];
    const bootsId: BootsId | null =
      parsed.bootsId && parsed.bootsId in BOOTS_BY_ID
        ? (parsed.bootsId as BootsId)
        : unlockedBoots[unlockedBoots.length - 1] ?? null;

    const unlockedBelts: BeltId[] = Array.isArray(parsed.unlockedBelts)
      ? parsed.unlockedBelts.filter((id): id is BeltId => id in BELT_BY_ID)
      : [];
    const beltId: BeltId | null =
      parsed.beltId && parsed.beltId in BELT_BY_ID
        ? (parsed.beltId as BeltId)
        : unlockedBelts[unlockedBelts.length - 1] ?? null;

    const unlockedGuards: GuardId[] = Array.isArray(parsed.unlockedGuards)
      ? parsed.unlockedGuards.filter((id): id is GuardId => id in GUARD_BY_ID)
      : [];
    const guardId: GuardId | null =
      parsed.guardId && parsed.guardId in GUARD_BY_ID
        ? (parsed.guardId as GuardId)
        : unlockedGuards[unlockedGuards.length - 1] ?? null;

    const validMutationKinds = new Set<BeeMutationKind>([
      'gather',
      'convert',
      'attack',
      'energy',
      'ability',
    ]);

    const bees: OwnedBee[] =
      Array.isArray(parsed.bees) && parsed.bees.length > 0
        ? parsed.bees.slice(0, MAX_HIVE_SLOTS).map((b, idx) => {
            const sp: BeeSpeciesId =
              b && b.speciesId && b.speciesId in BEE_SPECIES ? b.speciesId : 'basic';
            const legacyTier = b && typeof b.tier === 'number' && b.tier > 1 ? b.tier - 1 : 0;
            const rawLevel = b && typeof b.level === 'number' && b.level >= 1 ? b.level : 1;
            const clampedLvl = Math.min(MAX_BEE_LEVEL, rawLevel + legacyTier * 2);
            const rawMut = b?.mutation;
            const cleanMutation =
              rawMut &&
              typeof rawMut === 'object' &&
              typeof rawMut.kind === 'string' &&
              validMutationKinds.has(rawMut.kind as BeeMutationKind) &&
              typeof rawMut.valuePct === 'number' &&
              Number.isFinite(rawMut.valuePct)
                ? {
                    kind: rawMut.kind as BeeMutationKind,
                    valuePct: Math.max(1, Math.min(50, Math.round(rawMut.valuePct))),
                  }
                : undefined;
            return {
              uid: b?.uid || `bee-m-${idx}`,
              speciesId: sp,
              level: clampedLvl,
              xp: b && typeof b.xp === 'number' && b.xp >= 0 ? b.xp : 0,
              ...(b?.gifted ? { gifted: true } : {}),
              ...(cleanMutation ? { mutation: cleanMutation } : {}),
              ...(b?.radioactive ? { radioactive: true } : {}),
            };
          })
        : base.bees;

    const rawSlots =
      typeof parsed.hiveSlots === 'number' && parsed.hiveSlots >= INITIAL_HIVE_SLOTS
        ? parsed.hiveSlots
        : INITIAL_HIVE_SLOTS;
    const hiveSlots = Math.min(
      MAX_HIVE_SLOTS,
      Math.max(INITIAL_HIVE_SLOTS, bees.length, rawSlots),
    );

    const fieldId: FieldId =
      parsed.fieldId && parsed.fieldId in FIELD_BY_ID
        ? (parsed.fieldId as FieldId)
        : 'dandelion';

    const discoveredFields: FieldId[] =
      Array.isArray(parsed.discoveredFields) && parsed.discoveredFields.length > 0
        ? parsed.discoveredFields.filter((id): id is FieldId => id in FIELD_BY_ID)
        : ['dandelion'];
    if (!discoveredFields.includes('dandelion')) discoveredFields.unshift('dandelion');

    const seenFields: FieldId[] =
      Array.isArray(parsed.seenFields) && parsed.seenFields.length > 0
        ? parsed.seenFields.filter((id): id is FieldId => id in FIELD_BY_ID)
        : [...base.seenFields];

    const amulets = sanitizeAmulets(parsed.amulets);
    const purchasedEventBees = sanitizePurchasedEventBees(parsed.purchasedEventBees, bees);
    const tabbyLoveStacks =
      typeof parsed.tabbyLoveStacks === 'number' &&
      Number.isFinite(parsed.tabbyLoveStacks) &&
      parsed.tabbyLoveStacks >= 0
        ? Math.min(MAX_TABBY_LOVE_STACKS, Math.floor(parsed.tabbyLoveStacks))
        : 0;
    const cogs =
      typeof parsed.cogs === 'number' && Number.isFinite(parsed.cogs) && parsed.cogs >= 0
        ? Math.floor(parsed.cogs)
        : 0;
    const roboChallenge = sanitizeRoboChallenge(parsed.roboChallenge);
    const stickers = sanitizeStickers(parsed.stickers);

    const capacity = getBackpackCapacity({
      ...base,
      backpackId,
      maskId,
      bootsId,
      beltId,
      guardId,
      bees,
      amulets,
      roboChallenge,
      stickers,
    });
    const rawPollen =
      typeof parsed.pollen === 'number' && Number.isFinite(parsed.pollen) && parsed.pollen >= 0
        ? parsed.pollen
        : 0;
    const clampedPollen = Math.min(capacity, rawPollen);

    const legacyTotalPollen =
      typeof parsed.stats?.totalPollen === 'number' && parsed.stats.totalPollen >= 0
        ? parsed.stats.totalPollen
        : 0;
    const rawByColor = parsed.stats?.pollenByColor;
    const pollenByColor: PollenByColor =
      rawByColor &&
      typeof rawByColor.white === 'number' &&
      typeof rawByColor.blue === 'number' &&
      typeof rawByColor.red === 'number'
        ? {
            white: Math.max(0, rawByColor.white),
            blue: Math.max(0, rawByColor.blue),
            red: Math.max(0, rawByColor.red),
          }
        : {
            white: legacyTotalPollen,
            blue: 0,
            red: 0,
          };

    const mergedInventory = buildInventoryFromState({
      inventory: { ...base.inventory, ...(parsed.inventory ?? {}) },
      items: parsed.items,
      treats:
        typeof parsed.treats === 'number' && parsed.treats >= 0
          ? parsed.treats
          : undefined,
      starTreats:
        typeof parsed.starTreats === 'number' && parsed.starTreats >= 0
          ? parsed.starTreats
          : undefined,
      eggInventory: parsed.eggInventory,
    });
    const syncedInv = syncLegacyContainersFromInventory(base, mergedInventory);

    const bearQuests = createInitialBearQuests();
    if (parsed.bearQuests && typeof parsed.bearQuests === 'object') {
      for (const bear of BEARS) {
        const entry = parsed.bearQuests[bear.id];
        if (entry && typeof entry.questIndex === 'number') {
          const cleanObjectives: Record<string, number> = {};
          if (entry.objectives && typeof entry.objectives === 'object') {
            for (const [ok, ov] of Object.entries(entry.objectives)) {
              if (typeof ov === 'number' && Number.isFinite(ov) && ov >= 0) {
                cleanObjectives[ok] = ov;
              }
            }
          }
          bearQuests[bear.id] = {
            questIndex: Math.max(0, entry.questIndex),
            objectives: cleanObjectives,
            completedCount: Math.max(0, entry.completedCount ?? 0),
          };
        }
      }
    }

    const dispenserLastClaim = { ...base.dispenserLastClaim };
    if (parsed.dispenserLastClaim && typeof parsed.dispenserLastClaim === 'object') {
      for (const disp of DISPENSERS) {
        const v = parsed.dispenserLastClaim[disp.id];
        if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
          dispenserLastClaim[disp.id] = v;
        }
      }
    }

    const fieldBoosterFieldId: FieldId | null =
      parsed.fieldBoosterFieldId && parsed.fieldBoosterFieldId in FIELD_BY_ID
        ? (parsed.fieldBoosterFieldId as FieldId)
        : null;
    const fieldBoosterExtraFieldId: FieldId | null =
      parsed.fieldBoosterExtraFieldId && parsed.fieldBoosterExtraFieldId in FIELD_BY_ID
        ? (parsed.fieldBoosterExtraFieldId as FieldId)
        : null;
    const fieldBoosterMult =
      typeof parsed.fieldBoosterMult === 'number' &&
      Number.isFinite(parsed.fieldBoosterMult) &&
      parsed.fieldBoosterMult >= 1
        ? Math.min(5, parsed.fieldBoosterMult)
        : 2;

    return {
      saveVersion: SAVE_VERSION,
      lastSavedAtMs: clampNowMs(parsed.lastSavedAtMs, 0),
      honey:
        typeof parsed.honey === 'number' && Number.isFinite(parsed.honey) && parsed.honey >= 0
          ? parsed.honey
          : 0,
      pollen: clampedPollen,
      tickets:
        typeof parsed.tickets === 'number' && Number.isFinite(parsed.tickets) && parsed.tickets >= 0
          ? Math.floor(parsed.tickets)
          : base.tickets,
      backpackId,
      unlockedBackpacks,
      toolId,
      unlockedTools,
      sprinklerId,
      unlockedSprinklers,
      maskId,
      unlockedMasks,
      bootsId,
      unlockedBoots,
      beltId,
      unlockedBelts,
      guardId,
      unlockedGuards,
      hiveSlots,
      ...syncedInv,
      bees,
      purchasedEventBees,
      tabbyLoveStacks,
      amulets,
      fieldId,
      discoveredFields,
      seenFields,
      bearQuests,
      dispenserLastClaim,
      fieldBoosterFieldId,
      fieldBoosterExtraFieldId,
      fieldBoosterMult,
      hotbarSlots: sanitizeHotbarSlots(parsed.hotbarSlots),
      blenderQueue: sanitizeBlenderQueue(parsed.blenderQueue),
      planters: sanitizePlanters(parsed.planters),
      nectars: sanitizeNectars(parsed.nectars),
      events: sanitizeEvents(parsed.events),
      beequips: sanitizeBeequips(parsed.beequips),
      achievements: sanitizeAchievements(parsed.achievements),
      cogs,
      roboChallenge,
      stickers,
      windShrine: sanitizeWindShrine(parsed.windShrine),
      stats: {
        totalPollen: legacyTotalPollen,
        pollenByColor,
        totalHoney: parsed.stats?.totalHoney ?? 0,
        runHoney: parsed.stats?.runHoney ?? parsed.stats?.totalHoney ?? 0,
        convertedHoney: parsed.stats?.convertedHoney ?? parsed.stats?.totalHoney ?? 0,
        abilitiesTriggered: parsed.stats?.abilitiesTriggered ?? 0,
        upgradesBought: parsed.stats?.upgradesBought ?? 0,
        toolSwings: parsed.stats?.toolSwings ?? parsed.stats?.netSwings ?? 0,
        synergiesTriggered: parsed.stats?.synergiesTriggered ?? 0,
        distanceWalked: parsed.stats?.distanceWalked ?? 0,
        bearBossDefeats: parsed.stats?.bearBossDefeats ?? 0,
        mobsDefeated: parsed.stats?.mobsDefeated ?? 0,
        bossesDefeated: parsed.stats?.bossesDefeated ?? parsed.stats?.bearBossDefeats ?? 0,
        questsCompleted: parsed.stats?.questsCompleted ?? 0,
        mobsByKind: sanitizeKillCounts<MobKind>(parsed.stats?.mobsByKind, MOBS),
        bossesByKind: sanitizeKillCounts<BossKind>(parsed.stats?.bossesByKind, BOSS_BY_ID),
        eggsHatched: parsed.stats?.eggsHatched ?? 0,
        treatsFed: parsed.stats?.treatsFed ?? 0,
      },
      muted: Boolean(parsed.muted),
      screenShake: parsed.screenShake !== false,
    };
  } catch {
    return base;
  }
}

export function importSaveStateFromText(
  raw: string,
): { ok: boolean; state?: GameSaveState; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Вставьте строку сохранения в формате JSON.' };
  }
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Некорректный формат: ожидается JSON-объект сохранения.' };
    }
    const obj = parsed as Record<string, unknown>;
    const looksLikeSave =
      'saveVersion' in obj ||
      'honey' in obj ||
      'bees' in obj ||
      'backpackId' in obj ||
      'stats' in obj;
    if (!looksLikeSave) {
      return { ok: false, error: 'В JSON не найдены данные пасеки «Рой и Мёд».' };
    }
    return {
      ok: true,
      state: deserializeSaveState(trimmed),
    };
  } catch {
    return { ok: false, error: 'Ошибка чтения JSON. Проверьте целостность строки.' };
  }
}

