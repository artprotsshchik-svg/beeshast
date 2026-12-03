import {
  BACKPACK_BY_ID,
  BEARS,
  BEE_SPECIES,
  BELT_BY_ID,
  BOOTS_BY_ID,
  DISPENSERS,
  FIELD_BY_ID,
  INITIAL_HIVE_SLOTS,
  MASK_BY_ID,
  MAX_BEE_LEVEL,
  MAX_HIVE_SLOTS,
  SPRINKLER_BY_ID,
  TOOL_BY_ID,
} from '../catalog';
import type {
  AchievementSaveState,
  BackpackId,
  BearId,
  BearQuestProgress,
  BeeSpeciesId,
  BeequipSaveEntry,
  BeltId,
  BootsId,
  ConsumableItemId,
  DispenserId,
  EggId,
  FieldId,
  GameSaveState,
  MaskId,
  NectarKind,
  NectarLevelsSave,
  OwnedBee,
  PlanterSaveEntry,
  PollenByColor,
  SprinklerId,
  ToolId,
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

export const SAVE_VERSION = 5;
export const SAVE_STORAGE_KEY = 'roy_i_med_save_v5';
export const LEGACY_SAVE_STORAGE_KEY_V4 = 'roy_i_med_save_v4';
export const LEGACY_SAVE_STORAGE_KEY_V3 = 'roy_i_med_save_v3';

function createInitialDispenserClaims(): Record<DispenserId, number> {
  return {
    honey_dispenser: 0,
    treat_dispenser: 0,
    field_booster: 0,
    ticket_clock: 0,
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
    hiveSlots: INITIAL_HIVE_SLOTS,
    treats: 5,
    starTreats: 0,
    eggInventory: {},
    items: createInitialConsumableItems(),
    inventory: createInitialInventory(),
    bees: [{ uid: 'bee-1', speciesId: 'basic', level: 1, xp: 0 }],
    fieldId: 'dandelion',
    discoveredFields: ['dandelion'],
    seenFields: ['dandelion', 'sunflower', 'mushroom', 'blue_flower', 'clover'],
    bearQuests: createInitialBearQuests(),
    dispenserLastClaim: createInitialDispenserClaims(),
    fieldBoosterFieldId: null,
    planters: [],
    nectars: {},
    events: {},
    beequips: [],
    achievements: { unlockedIds: [], claimedIds: [] },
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
  planters?: unknown;
  nectars?: unknown;
  events?: unknown;
  beequips?: unknown;
  achievements?: unknown;
  bees?: Array<{
    uid?: string;
    speciesId?: BeeSpeciesId;
    level?: number;
    xp?: number;
    tier?: number;
    gifted?: boolean;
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
      typeof entry.fieldId === 'string' &&
      entry.fieldId in FIELD_BY_ID
    ) {
      valid.push({
        slot: Math.max(0, Math.floor(entry.slot)),
        planterId: entry.planterId,
        fieldId: entry.fieldId,
        plantedAtMs: clampNowMs(entry.plantedAtMs, 0),
        durationSec:
          typeof entry.durationSec === 'number' && entry.durationSec > 0
            ? entry.durationSec
            : 0,
        progressSec:
          typeof entry.progressSec === 'number' && entry.progressSec >= 0
            ? entry.progressSec
            : 0,
      });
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
  if (typeof src.lastSproutAtMs === 'number' && src.lastSproutAtMs >= 0) {
    out.lastSproutAtMs = Math.floor(src.lastSproutAtMs);
  }
  if (typeof src.lastStickBugAtMs === 'number' && src.lastStickBugAtMs >= 0) {
    out.lastStickBugAtMs = Math.floor(src.lastStickBugAtMs);
  }
  if (typeof src.lastViciousAtMs === 'number' && src.lastViciousAtMs >= 0) {
    out.lastViciousAtMs = Math.floor(src.lastViciousAtMs);
  }
  if (typeof src.lastWindyAtMs === 'number' && src.lastWindyAtMs >= 0) {
    out.lastWindyAtMs = Math.floor(src.lastWindyAtMs);
  }
  return out;
}

function sanitizeBeequips(raw: unknown): BeequipSaveEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: BeequipSaveEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Partial<BeequipSaveEntry>;
    if (typeof entry.uid === 'string' && typeof entry.beequipId === 'string') {
      out.push({
        uid: entry.uid,
        beequipId: entry.beequipId,
        equippedBeeUid:
          typeof entry.equippedBeeUid === 'string' ? entry.equippedBeeUid : null,
        level:
          typeof entry.level === 'number' && entry.level >= 1
            ? Math.floor(entry.level)
            : 1,
      });
    }
  }
  return out;
}

function sanitizeAchievements(raw: unknown): AchievementSaveState {
  if (!raw || typeof raw !== 'object') {
    return { unlockedIds: [], claimedIds: [] };
  }
  const src = raw as Partial<AchievementSaveState>;
  const unlockedIds = Array.isArray(src.unlockedIds)
    ? src.unlockedIds.filter((x): x is string => typeof x === 'string')
    : [];
  const claimedIds = Array.isArray(src.claimedIds)
    ? src.claimedIds.filter((x): x is string => typeof x === 'string')
    : [];
  return { unlockedIds, claimedIds };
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

    const bees: OwnedBee[] =
      Array.isArray(parsed.bees) && parsed.bees.length > 0
        ? parsed.bees.slice(0, MAX_HIVE_SLOTS).map((b, idx) => {
            const sp: BeeSpeciesId =
              b && b.speciesId && b.speciesId in BEE_SPECIES ? b.speciesId : 'basic';
            const legacyTier = b && typeof b.tier === 'number' && b.tier > 1 ? b.tier - 1 : 0;
            const rawLevel = b && typeof b.level === 'number' && b.level >= 1 ? b.level : 1;
            const clampedLvl = Math.min(MAX_BEE_LEVEL, rawLevel + legacyTier * 2);
            return {
              uid: b?.uid || `bee-m-${idx}`,
              speciesId: sp,
              level: clampedLvl,
              xp: b && typeof b.xp === 'number' && b.xp >= 0 ? b.xp : 0,
              ...(b?.gifted ? { gifted: true } : {}),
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

    const capacity = getBackpackCapacity({
      ...base,
      backpackId,
      maskId,
      bootsId,
      beltId,
      bees,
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
      hiveSlots,
      ...syncedInv,
      bees,
      fieldId,
      discoveredFields,
      seenFields,
      bearQuests,
      dispenserLastClaim,
      fieldBoosterFieldId,
      planters: sanitizePlanters(parsed.planters),
      nectars: sanitizeNectars(parsed.nectars),
      events: sanitizeEvents(parsed.events),
      beequips: sanitizeBeequips(parsed.beequips),
      achievements: sanitizeAchievements(parsed.achievements),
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
        mobsByKind:
          parsed.stats?.mobsByKind && typeof parsed.stats.mobsByKind === 'object'
            ? parsed.stats.mobsByKind
            : {},
        bossesByKind:
          parsed.stats?.bossesByKind && typeof parsed.stats.bossesByKind === 'object'
            ? parsed.stats.bossesByKind
            : {},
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
