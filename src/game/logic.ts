import {
  BACKPACK_BY_ID,
  BACKPACKS,
  BEAR_QUESTS,
  BEARS,
  BEE_SPECIES,
  BEE_SPECIES_LIST,
  BELT_BY_ID,
  BELTS,
  BOOTS_BY_ID,
  BOOTS,
  BUFF_META,
  CONSUMABLE_ITEMS,
  DISPENSER_BY_ID,
  EGG_BY_ID,
  EGGS,
  FIELD_BY_ID,
  FIELDS,
  HOTBAR_ITEMS,
  INITIAL_HIVE_SLOTS,
  MASK_BY_ID,
  MASKS,
  MAX_BEE_LEVEL,
  MAX_HIVE_SLOTS,
  SPRINKLER_BY_ID,
  SPRINKLERS,
  STAR_TREAT_COST_HONEY,
  SWARM_SYNERGIES,
  TOOL_BY_ID,
  TOOLS,
  TREAT_COST_HONEY,
  TREAT_XP_VALUE,
} from './catalog';
import type {
  ActiveBuffs,
  ActiveQuestTrackerEntry,
  BackpackDef,
  BackpackId,
  BearId,
  BearQuestProgress,
  BeeColor,
  BeeSpecies,
  BeeSpeciesId,
  BeltId,
  BootsId,
  BossKind,
  BuffHudEntry,
  BuffId,
  ConsumableItemId,
  DispenserId,
  EggHatchResult,
  EggId,
  EquipmentBonuses,
  FieldDef,
  FieldId,
  FlowerSpecialType,
  GameSaveState,
  MaskId,
  MobKind,
  OwnedBee,
  PlayerStatSummary,
  PollenByColor,
  PollenColor,
  QuestDef,
  QuestObjective,
  RarityTier,
  SprinklerDef,
  SprinklerId,
  SynergyDef,
  TabBadgeCounts,
  ToolDef,
  ToolId,
} from './types';

export const SAVE_STORAGE_KEY = 'roy_i_med_save_v4';
export const LEGACY_SAVE_STORAGE_KEY_V3 = 'roy_i_med_save_v3';
export const BASE_GATHER_COEFF = 0.55;
export const BASE_CONVERT_RATE = 45; // пыльцы/сек

const BUFF_IDS: BuffId[] = [
  'haste',
  'focus',
  'melody',
  'honey_mark',
  'pollen_mark',
  'inspire',
  'blue_boost',
  'red_boost',
  'white_boost',
  'berry_red',
  'berry_blue',
  'berry_white',
  'seed_boost',
  'stinger_attack',
  'field_boost',
];

export function createInitialActiveBuffs(): ActiveBuffs {
  const result = {} as ActiveBuffs;
  for (const id of BUFF_IDS) {
    const meta = BUFF_META[id];
    result[id] = {
      stacks: 0,
      maxStacks: meta.maxStacks,
      until: 0,
      maxDuration: meta.durationSec,
    };
  }
  return result;
}

export function applyBuffStack(
  buffs: ActiveBuffs,
  id: BuffId,
  nowSec: number,
  durationSec = BUFF_META[id].durationSec,
): ActiveBuffs {
  const cur = buffs[id];
  const isActive = cur.until > nowSec && cur.stacks > 0;
  const nextStacks = isActive
    ? Math.min(cur.maxStacks, cur.stacks + 1)
    : 1;
  return {
    ...buffs,
    [id]: {
      ...cur,
      stacks: nextStacks,
      maxDuration: durationSec,
      until: nowSec + durationSec,
    },
  };
}

export function getActiveBuffStacks(
  buffs: ActiveBuffs | undefined,
  id: BuffId,
  nowSec: number,
): number {
  if (!buffs) return 0;
  const entry = buffs[id];
  if (!entry || entry.until <= nowSec || entry.stacks <= 0) return 0;
  return entry.stacks;
}

export function getBuffHudEntries(
  buffs: ActiveBuffs,
  nowSec: number,
): BuffHudEntry[] {
  const list: BuffHudEntry[] = [];
  for (const id of BUFF_IDS) {
    const state = buffs[id];
    const meta = BUFF_META[id];
    const sec = Math.max(0, state.until - nowSec);
    if (sec > 0 && state.stacks > 0) {
      list.push({
        id,
        label: meta.label,
        stacks: state.stacks,
        sec,
        maxSec: state.maxDuration,
        color: meta.color,
      });
    }
  }
  return list;
}

export function getEquipmentBonuses(
  state: GameSaveState | undefined,
): EquipmentBonuses & { maxHpBonus: number } {
  const mask = state?.maskId ? MASK_BY_ID[state.maskId] : null;
  const boots = state?.bootsId ? BOOTS_BY_ID[state.bootsId] : null;
  const belt = state?.beltId ? BELT_BY_ID[state.beltId] : null;
  const parts = [mask, boots, belt].filter(Boolean) as EquipmentBonuses[];

  let capacityBonus = 0;
  let pollenBonus = 0;
  let whitePollenBonus = 0;
  let bluePollenBonus = 0;
  let redPollenBonus = 0;
  let convertBonus = 0;
  let speedBonus = 0;
  let attackBonus = 0;
  let defenseBonus = 0;

  for (const p of parts) {
    capacityBonus += p.capacityBonus;
    pollenBonus += p.pollenBonus;
    whitePollenBonus += p.whitePollenBonus;
    bluePollenBonus += p.bluePollenBonus;
    redPollenBonus += p.redPollenBonus;
    convertBonus += p.convertBonus;
    speedBonus += p.speedBonus;
    attackBonus += p.attackBonus;
    defenseBonus += p.defenseBonus;
  }

  const clampedDef = Math.min(0.6, defenseBonus);
  return {
    capacityBonus,
    pollenBonus,
    whitePollenBonus,
    bluePollenBonus,
    redPollenBonus,
    convertBonus,
    speedBonus,
    attackBonus,
    defenseBonus: clampedDef,
    maxHpBonus: Math.round(clampedDef * 120),
  };
}

export function getColorPollenBuffMultiplier(
  buffs: ActiveBuffs | undefined,
  color: PollenColor,
  nowSec: number,
  state?: GameSaveState,
): number {
  const bonuses = getEquipmentBonuses(state);
  const gearColorBonus =
    color === 'blue'
      ? bonuses.bluePollenBonus
      : color === 'red'
        ? bonuses.redPollenBonus
        : bonuses.whitePollenBonus;
  const gearMult = 1 + gearColorBonus;
  if (!buffs) return gearMult;
  const markStacks = getActiveBuffStacks(buffs, 'pollen_mark', nowSec);
  const inspireStacks = getActiveBuffStacks(buffs, 'inspire', nowSec);
  const boostId: BuffId =
    color === 'blue'
      ? 'blue_boost'
      : color === 'red'
        ? 'red_boost'
        : 'white_boost';
  const berryId: BuffId =
    color === 'blue'
      ? 'berry_blue'
      : color === 'red'
        ? 'berry_red'
        : 'berry_white';
  const boostStacks = getActiveBuffStacks(buffs, boostId, nowSec);
  const berryStacks = getActiveBuffStacks(buffs, berryId, nowSec);
  const seedStacks = getActiveBuffStacks(buffs, 'seed_boost', nowSec);
  const markMult = 1 + markStacks * 0.3;
  const boostMult = 1 + boostStacks * 0.25;
  const berryMult = 1 + berryStacks * 0.3;
  const seedMult = 1 + seedStacks * 0.15;
  const inspireMult = inspireStacks > 0 ? Math.pow(2, Math.min(2, inspireStacks)) : 1;
  return markMult * boostMult * berryMult * seedMult * inspireMult * gearMult;
}

export function getSwarmAttackMultiplier(
  buffs: ActiveBuffs | undefined,
  bees: OwnedBee[],
  nowSec: number,
  state?: GameSaveState,
): number {
  const stingerStacks = getActiveBuffStacks(buffs, 'stinger_attack', nowSec);
  const giftedBrave = bees.some((b) => b.gifted && b.speciesId === 'brave') ? 1.15 : 1.0;
  const gearMult = 1 + getEquipmentBonuses(state).attackBonus;
  return (stingerStacks > 0 ? 1.5 : 1.0) * giftedBrave * gearMult;
}

export function getCritStats(
  buffs: ActiveBuffs | undefined,
  bees: OwnedBee[],
  nowSec: number,
): { critChance: number; critMultiplier: number } {
  const focusStacks = getActiveBuffStacks(buffs, 'focus', nowSec);
  const melodyStacks = getActiveBuffStacks(buffs, 'melody', nowSec);
  const hasGiftedLooker = bees.some((b) => b.gifted && b.speciesId === 'looker');
  const hasGiftedMusic = bees.some((b) => b.gifted && b.speciesId === 'music');
  const hasGiftedTadpole = bees.some((b) => b.gifted && b.speciesId === 'tadpole');
  const critChance = Math.min(
    0.75,
    0.03 + focusStacks * 0.05 + (hasGiftedTadpole ? 0.04 : 0),
  );
  const critMultiplier =
    1.5 +
    (melodyStacks > 0 ? 1.0 : 0) +
    (hasGiftedLooker ? 0.25 : 0) +
    (hasGiftedMusic ? 0.25 : 0);
  return { critChance, critMultiplier };
}

function createInitialBearQuests(): Record<BearId, BearQuestProgress> {
  return {
    black_bear: { questIndex: 0, objectives: {}, completedCount: 0 },
    brown_bear: { questIndex: 0, objectives: {}, completedCount: 0 },
    mother_bear: { questIndex: 0, objectives: {}, completedCount: 0 },
    panda_bear: { questIndex: 0, objectives: {}, completedCount: 0 },
  };
}

function createInitialItems(): Record<ConsumableItemId, number> {
  return {
    strawberry: 2,
    blueberry: 2,
    pineapple: 2,
    sunflower_seed: 1,
    stinger: 1,
  };
}

function createInitialDispenserClaims(): Record<DispenserId, number> {
  return {
    honey_dispenser: 0,
    treat_dispenser: 0,
    field_booster: 0,
    ticket_clock: 0,
  };
}

export function createInitialSaveState(): GameSaveState {
  return {
    saveVersion: 4,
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
    items: createInitialItems(),
    bees: [{ uid: 'bee-1', speciesId: 'basic', level: 1, xp: 0 }],
    fieldId: 'dandelion',
    discoveredFields: ['dandelion'],
    seenFields: ['dandelion', 'sunflower', 'mushroom', 'blue_flower', 'clover'],
    bearQuests: createInitialBearQuests(),
    dispenserLastClaim: createInitialDispenserClaims(),
    fieldBoosterFieldId: null,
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

// ---- Backpacks & Tools ----
export function getBackpack(id: BackpackId): BackpackDef {
  return BACKPACK_BY_ID[id] ?? BACKPACKS[0];
}

export function getCurrentBackpack(state: GameSaveState): BackpackDef {
  return getBackpack(state.backpackId);
}

export function getBackpackCapacity(state: GameSaveState): number {
  const baseCap = getCurrentBackpack(state).capacity;
  const bonus = getEquipmentBonuses(state).capacityBonus;
  return Math.round(baseCap * (1 + bonus));
}

export function isBackpackFull(state: GameSaveState): boolean {
  return state.pollen >= getBackpackCapacity(state);
}

export function buyOrEquipBackpack(
  state: GameSaveState,
  backpackId: BackpackId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = BACKPACK_BY_ID[backpackId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedBackpacks.includes(backpackId)) {
    if (state.backpackId === backpackId) {
      return { ok: false, bought: false, state };
    }
    const clampedPollen = Math.min(state.pollen, def.capacity);
    return {
      ok: true,
      bought: false,
      state: {
        ...state,
        backpackId,
        pollen: clampedPollen,
      },
    };
  }

  if (state.honey < def.cost) {
    return { ok: false, bought: false, state };
  }

  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      backpackId,
      unlockedBackpacks: [...state.unlockedBackpacks, backpackId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function getTool(id: ToolId): ToolDef {
  return TOOL_BY_ID[id] ?? TOOLS[0];
}

export function getCurrentTool(state: GameSaveState): ToolDef {
  return getTool(state.toolId);
}

export function buyOrEquipTool(
  state: GameSaveState,
  toolId: ToolId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = TOOL_BY_ID[toolId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedTools.includes(toolId)) {
    if (state.toolId === toolId) {
      return { ok: false, bought: false, state };
    }
    return {
      ok: true,
      bought: false,
      state: {
        ...state,
        toolId,
      },
    };
  }

  if (state.honey < def.cost) {
    return { ok: false, bought: false, state };
  }

  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      toolId,
      unlockedTools: [...state.unlockedTools, toolId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

function normalizeAngleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

export function isPointInToolZone(
  px: number,
  py: number,
  lookAngle: number,
  tool: ToolDef,
  fx: number,
  fy: number,
): boolean {
  const dx = fx - px;
  const dy = fy - py;
  const distSq = dx * dx + dy * dy;
  if (distSq > tool.range * tool.range) return false;

  if (tool.shape === 'magnet_circle' || tool.arcDeg >= 360) {
    return true;
  }

  if (distSq <= 24 * 24) return true;

  const angleToFlower = Math.atan2(dy, dx);
  const halfArcRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
  return normalizeAngleDiff(angleToFlower, lookAngle) <= halfArcRad;
}

// ---- 14 BSS Fields & Bee Gates ----
export function getField(fieldId: FieldId): FieldDef {
  return FIELD_BY_ID[fieldId] ?? FIELDS[0];
}

export function getCurrentField(state: GameSaveState): FieldDef {
  return getField(state.fieldId);
}

export function getFieldAt(wx: number, wy: number): FieldDef | null {
  for (let i = 0; i < FIELDS.length; i++) {
    const f = FIELDS[i];
    if (
      Math.abs(wx - f.cx) <= f.halfW &&
      Math.abs(wy - f.cy) <= f.halfH
    ) {
      return f;
    }
  }
  return null;
}

export function getNearestField(wx: number, wy: number): FieldDef {
  let best = FIELDS[0];
  let bestDistSq = Infinity;
  for (let i = 0; i < FIELDS.length; i++) {
    const f = FIELDS[i];
    const dx = wx - f.cx;
    const dy = wy - f.cy;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      best = f;
    }
  }
  return best;
}

export function isFieldGateOpen(state: GameSaveState, requiredBees: number): boolean {
  return state.bees.length >= requiredBees;
}

export function isFieldUnlocked(state: GameSaveState, field: FieldDef): boolean {
  return isFieldGateOpen(state, field.requiredBees);
}

export function getUnlockedFields(state: GameSaveState): FieldDef[] {
  return FIELDS.filter((f) => isFieldGateOpen(state, f.requiredBees));
}

export function markAllUnlockedFieldsSeen(state: GameSaveState): GameSaveState {
  const unlockedIds = getUnlockedFields(state).map((f) => f.id);
  const missing = unlockedIds.filter((id) => !state.seenFields.includes(id));
  if (missing.length === 0) return state;
  return {
    ...state,
    seenFields: [...state.seenFields, ...missing],
  };
}

export function discoverField(
  state: GameSaveState,
  fieldId: FieldId,
): { state: GameSaveState; firstTime: boolean } {
  const firstTime = !state.discoveredFields.includes(fieldId);
  const alreadySeen = state.seenFields.includes(fieldId);
  if (state.fieldId === fieldId && !firstTime && alreadySeen) {
    return { state, firstTime: false };
  }
  return {
    firstTime,
    state: {
      ...state,
      fieldId,
      discoveredFields: firstTime
        ? [...state.discoveredFields, fieldId]
        : state.discoveredFields,
      seenFields: alreadySeen ? state.seenFields : [...state.seenFields, fieldId],
    },
  };
}

export function pickFlowerPollenColor(
  field: FieldDef,
  rng = Math.random(),
): PollenColor {
  const { white, blue, red } = field.colorWeights;
  const total = white + blue + red;
  if (total <= 0) return 'white';
  const r = rng * total;
  if (r < white) return 'white';
  if (r < white + blue) return 'blue';
  return 'red';
}

export function getGatherCoefficient(state: GameSaveState): number {
  const tool = getCurrentTool(state);
  const toolFactor = 1 + (tool.power - TOOLS[0].power) * 0.012;
  const giftedUnique = new Set(
    state.bees.filter((b) => b.gifted).map((b) => b.speciesId),
  ).size;
  const giftedBasicBonus = state.bees.some(
    (b) => b.gifted && b.speciesId === 'basic',
  )
    ? 0.2
    : 0;
  const giftedSwarmBonus = 1 + giftedUnique * 0.04 + giftedBasicBonus;
  const gearBonus = 1 + getEquipmentBonuses(state).pollenBonus;
  return Math.round(BASE_GATHER_COEFF * toolFactor * giftedSwarmBonus * gearBonus * 100) / 100;
}

export function sampleFlowerSpecialType(
  rng = Math.random(),
  fieldGoldenMult = 1,
): FlowerSpecialType {
  const goldenChance = Math.min(0.14, 0.018 * fieldGoldenMult);
  const buffChance = 0.032;
  const richChance = 0.07;

  if (rng < goldenChance) return 'golden';
  if (rng < goldenChance + buffChance) return 'buff';
  if (rng < goldenChance + buffChance + richChance) return 'rich';
  return 'normal';
}

// ---- Swarm, Color Bonuses, Gifted, Eggs (RNG), Hive 5..50, Treats (1..25) ----
export function getBeePowerMultiplier(bee: OwnedBee): number {
  const clampedLevel = Math.max(1, Math.min(MAX_BEE_LEVEL, bee.level));
  const lvlMult = 1 + (clampedLevel - 1) * 0.24;
  const giftedMult = bee.gifted ? 1.5 : 1;
  return lvlMult * giftedMult;
}

export function getBeeFlowerColorMultiplier(
  beeColor: BeeColor,
  flowerColor: PollenColor,
): number {
  if (beeColor === 'neutral') return 1.0;
  return beeColor === flowerColor ? 1.5 : 1.0;
}

export function getHiveSlotCost(currentSlots: number): number {
  if (currentSlots >= MAX_HIVE_SLOTS) return Infinity;
  const bought = Math.max(0, currentSlots - INITIAL_HIVE_SLOTS);
  return Math.round(140 * Math.pow(1.26, bought));
}

export function buyHiveSlot(
  state: GameSaveState,
): { ok: boolean; state: GameSaveState } {
  if (state.hiveSlots >= MAX_HIVE_SLOTS) {
    return { ok: false, state };
  }
  const cost = getHiveSlotCost(state.hiveSlots);
  if (state.honey < cost) {
    return { ok: false, state };
  }
  return {
    ok: true,
    state: {
      ...state,
      honey: state.honey - cost,
      hiveSlots: state.hiveSlots + 1,
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function getEggPrice(state: GameSaveState, eggId: EggId): number {
  const egg = EGG_BY_ID[eggId] ?? EGGS[0];
  const extraBees = Math.max(0, state.bees.length - 1);
  return Math.round(egg.baseCost * Math.pow(egg.costScale, extraBees));
}

export function rollRarityFromEgg(
  eggId: EggId,
  rng = Math.random(),
): RarityTier {
  const egg = EGG_BY_ID[eggId] ?? EGGS[0];
  const w = egg.rarityWeights;
  const tiers: RarityTier[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];
  const total = tiers.reduce((sum, t) => sum + w[t], 0);
  if (total <= 0) return 'common';
  let cursor = rng * total;
  for (const t of tiers) {
    cursor -= w[t];
    if (cursor <= 0 && w[t] > 0) return t;
  }
  for (let i = tiers.length - 1; i >= 0; i--) {
    if (w[tiers[i]] > 0) return tiers[i];
  }
  return 'common';
}

export function rollBeeFromEgg(
  eggId: EggId,
  rngRarity = Math.random(),
  rngSpecies = Math.random(),
  rngGifted = Math.random(),
): { species: BeeSpecies; gifted: boolean } {
  const egg = EGG_BY_ID[eggId] ?? EGGS[0];
  const rarity = rollRarityFromEgg(eggId, rngRarity);
  const pool = BEE_SPECIES_LIST.filter((s) => s.rarity === rarity);
  const chosenPool = pool.length > 0 ? pool : BEE_SPECIES_LIST;
  const idx = Math.min(
    chosenPool.length - 1,
    Math.floor(Math.max(0, Math.min(0.999999, rngSpecies)) * chosenPool.length),
  );
  const species = chosenPool[idx];
  const gifted = rngGifted < egg.giftedChance;
  return { species, gifted };
}

export function buyAndHatchEgg(
  state: GameSaveState,
  eggId: EggId,
  replaceUid?: string,
  rngRarity = Math.random(),
  rngSpecies = Math.random(),
  rngGifted = Math.random(),
): {
  ok: boolean;
  reason?: 'no_honey' | 'hive_full';
  state: GameSaveState;
  hatchResult?: EggHatchResult;
} {
  const cost = getEggPrice(state, eggId);
  if (state.honey < cost) {
    return { ok: false, reason: 'no_honey', state };
  }
  if (!replaceUid && state.bees.length >= state.hiveSlots) {
    return { ok: false, reason: 'hive_full', state };
  }

  const rolled = rollBeeFromEgg(eggId, rngRarity, rngSpecies, rngGifted);
  const newBee: OwnedBee = {
    uid: `bee-${Date.now()}-${state.bees.length + 1}-${rolled.species.id}-${Math.floor(rngSpecies * 1000)}`,
    speciesId: rolled.species.id,
    level: 1,
    xp: 0,
    ...(rolled.gifted ? { gifted: true } : {}),
  };

  let nextBees: OwnedBee[];
  if (replaceUid && state.bees.some((b) => b.uid === replaceUid)) {
    nextBees = state.bees.map((b) => (b.uid === replaceUid ? newBee : b));
  } else {
    nextBees = [...state.bees, newBee];
  }

  return {
    ok: true,
    hatchResult: {
      eggId,
      bee: newBee,
      species: rolled.species,
      ...(replaceUid ? { replacedUid: replaceUid } : {}),
    },
    state: {
      ...state,
      honey: state.honey - cost,
      bees: nextBees,
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
        eggsHatched: (state.stats.eggsHatched ?? 0) + 1,
      },
    },
  };
}

export function getBeeXpForNextLevel(level: number): number {
  if (level >= MAX_BEE_LEVEL) return Infinity;
  return Math.round(20 * Math.pow(1.36, Math.max(0, level - 1)));
}

export function getTreatsNeededForNextLevel(bee: OwnedBee): number {
  if (bee.level >= MAX_BEE_LEVEL) return 0;
  const needXp = getBeeXpForNextLevel(bee.level);
  const remXp = Math.max(0, needXp - (bee.xp ?? 0));
  return Math.max(1, Math.ceil(remXp / TREAT_XP_VALUE));
}

export function buyTreatsPack(
  state: GameSaveState,
  amount: number,
  cost = amount * TREAT_COST_HONEY,
): { ok: boolean; state: GameSaveState } {
  if (amount <= 0 || state.honey < cost) {
    return { ok: false, state };
  }
  return {
    ok: true,
    state: {
      ...state,
      honey: state.honey - cost,
      treats: state.treats + amount,
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function buyStarTreat(
  state: GameSaveState,
): { ok: boolean; state: GameSaveState } {
  if (state.honey < STAR_TREAT_COST_HONEY) {
    return { ok: false, state };
  }
  return {
    ok: true,
    state: {
      ...state,
      honey: state.honey - STAR_TREAT_COST_HONEY,
      starTreats: (state.starTreats ?? 0) + 1,
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function feedBeeTreats(
  state: GameSaveState,
  beeUid: string,
  requestedTreats: number,
): { ok: boolean; treatsUsed: number; levelsGained: number; state: GameSaveState } {
  const target = state.bees.find((b) => b.uid === beeUid);
  if (!target || target.level >= MAX_BEE_LEVEL || state.treats <= 0 || requestedTreats <= 0) {
    return { ok: false, treatsUsed: 0, levelsGained: 0, state };
  }

  const maxSpend = Math.min(state.treats, Math.floor(requestedTreats));
  let curLevel = target.level;
  let curXp = target.xp ?? 0;
  let spent = 0;

  while (spent < maxSpend && curLevel < MAX_BEE_LEVEL) {
    spent += 1;
    curXp += TREAT_XP_VALUE;
    while (curLevel < MAX_BEE_LEVEL) {
      const req = getBeeXpForNextLevel(curLevel);
      if (curXp >= req) {
        curXp -= req;
        curLevel += 1;
      } else {
        break;
      }
    }
    if (curLevel >= MAX_BEE_LEVEL) {
      curXp = 0;
      break;
    }
  }

  if (spent <= 0) {
    return { ok: false, treatsUsed: 0, levelsGained: 0, state };
  }

  const nextState: GameSaveState = {
    ...state,
    treats: state.treats - spent,
    bees: state.bees.map((b) =>
      b.uid === beeUid ? { ...b, level: curLevel, xp: curXp } : b,
    ),
    stats: {
      ...state.stats,
      treatsFed: (state.stats.treatsFed ?? 0) + spent,
    },
  };

  return {
    ok: true,
    treatsUsed: spent,
    levelsGained: curLevel - target.level,
    state: recordQuestProgress(nextState, { treatsFed: spent }),
  };
}

export function giveBeeStarTreat(
  state: GameSaveState,
  beeUid: string,
): { ok: boolean; state: GameSaveState } {
  if ((state.starTreats ?? 0) <= 0) return { ok: false, state };
  const target = state.bees.find((b) => b.uid === beeUid);
  if (!target || target.gifted) return { ok: false, state };
  return {
    ok: true,
    state: {
      ...state,
      starTreats: state.starTreats - 1,
      bees: state.bees.map((b) =>
        b.uid === beeUid ? { ...b, gifted: true } : b,
      ),
    },
  };
}

export function getActiveSynergies(bees: OwnedBee[]): SynergyDef[] {
  const speciesSet = new Set(bees.map((b) => b.speciesId));
  return SWARM_SYNERGIES.filter(
    (syn) => speciesSet.has(syn.speciesPair[0]) && speciesSet.has(syn.speciesPair[1]),
  );
}

// ---- Phase 4: Egg Inventory, Sprinklers, Hotbar Items, Quests, Dispensers ----
export function hatchInventoryEgg(
  state: GameSaveState,
  eggId: EggId,
  replaceUid?: string,
  rngRarity = Math.random(),
  rngSpecies = Math.random(),
  rngGifted = Math.random(),
): {
  ok: boolean;
  reason?: 'no_egg' | 'hive_full';
  state: GameSaveState;
  hatchResult?: EggHatchResult;
} {
  const count = state.eggInventory?.[eggId] ?? 0;
  if (count <= 0) {
    return { ok: false, reason: 'no_egg', state };
  }
  if (!replaceUid && state.bees.length >= state.hiveSlots) {
    return { ok: false, reason: 'hive_full', state };
  }

  const rolled = rollBeeFromEgg(eggId, rngRarity, rngSpecies, rngGifted);
  const newBee: OwnedBee = {
    uid: `bee-${Date.now()}-${state.bees.length + 1}-${rolled.species.id}-${Math.floor(rngSpecies * 1000)}`,
    speciesId: rolled.species.id,
    level: 1,
    xp: 0,
    ...(rolled.gifted ? { gifted: true } : {}),
  };

  const nextBees =
    replaceUid && state.bees.some((b) => b.uid === replaceUid)
      ? state.bees.map((b) => (b.uid === replaceUid ? newBee : b))
      : [...state.bees, newBee];

  const nextInv = { ...(state.eggInventory ?? {}) };
  if (count - 1 <= 0) delete nextInv[eggId];
  else nextInv[eggId] = count - 1;

  return {
    ok: true,
    hatchResult: {
      eggId,
      bee: newBee,
      species: rolled.species,
      ...(replaceUid ? { replacedUid: replaceUid } : {}),
    },
    state: {
      ...state,
      eggInventory: nextInv,
      bees: nextBees,
      stats: {
        ...state.stats,
        eggsHatched: (state.stats.eggsHatched ?? 0) + 1,
      },
    },
  };
}

export function getSprinkler(id: SprinklerId | null): SprinklerDef | null {
  if (!id) return null;
  return SPRINKLER_BY_ID[id] ?? null;
}

export function getCurrentSprinkler(state: GameSaveState): SprinklerDef | null {
  return getSprinkler(state.sprinklerId);
}

export function buyOrEquipSprinkler(
  state: GameSaveState,
  sprinklerId: SprinklerId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = SPRINKLER_BY_ID[sprinklerId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedSprinklers.includes(sprinklerId)) {
    if (state.sprinklerId === sprinklerId) {
      return { ok: false, bought: false, state };
    }
    return {
      ok: true,
      bought: false,
      state: { ...state, sprinklerId },
    };
  }

  if (state.honey < def.cost) {
    return { ok: false, bought: false, state };
  }

  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      sprinklerId,
      unlockedSprinklers: [...state.unlockedSprinklers, sprinklerId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

// ---- Phase 5: Masks, Boots, Belts & Stat Summary ----
export function buyOrEquipMask(
  state: GameSaveState,
  maskId: MaskId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = MASK_BY_ID[maskId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedMasks.includes(maskId)) {
    if (state.maskId === maskId) return { ok: false, bought: false, state };
    return { ok: true, bought: false, state: { ...state, maskId } };
  }

  if (state.honey < def.cost) return { ok: false, bought: false, state };
  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      maskId,
      unlockedMasks: [...state.unlockedMasks, maskId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function buyOrEquipBoots(
  state: GameSaveState,
  bootsId: BootsId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = BOOTS_BY_ID[bootsId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedBoots.includes(bootsId)) {
    if (state.bootsId === bootsId) return { ok: false, bought: false, state };
    return { ok: true, bought: false, state: { ...state, bootsId } };
  }

  if (state.honey < def.cost) return { ok: false, bought: false, state };
  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      bootsId,
      unlockedBoots: [...state.unlockedBoots, bootsId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function buyOrEquipBelt(
  state: GameSaveState,
  beltId: BeltId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = BELT_BY_ID[beltId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedBelts.includes(beltId)) {
    if (state.beltId === beltId) return { ok: false, bought: false, state };
    return { ok: true, bought: false, state: { ...state, beltId } };
  }

  if (state.honey < def.cost) return { ok: false, bought: false, state };
  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      beltId,
      unlockedBelts: [...state.unlockedBelts, beltId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function buyConsumableWithTickets(
  state: GameSaveState,
  itemId: ConsumableItemId,
  amount = 1,
): { ok: boolean; state: GameSaveState } {
  const meta = HOTBAR_ITEMS.find((h) => h.id === itemId);
  const unitCost = meta?.ticketCost ?? 2;
  const totalCost = unitCost * Math.max(1, amount);
  if (state.tickets < totalCost || amount <= 0) {
    return { ok: false, state };
  }
  return {
    ok: true,
    state: {
      ...state,
      tickets: state.tickets - totalCost,
      items: {
        ...state.items,
        [itemId]: (state.items[itemId] ?? 0) + amount,
      },
    },
  };
}

export function consumeHotbarItem(
  state: GameSaveState,
  itemId: ConsumableItemId,
): { ok: boolean; buffId: BuffId; healHp: number; state: GameSaveState } {
  const count = state.items[itemId] ?? 0;
  const buffMap: Record<ConsumableItemId, BuffId> = {
    strawberry: 'berry_red',
    blueberry: 'berry_blue',
    pineapple: 'berry_white',
    sunflower_seed: 'seed_boost',
    stinger: 'stinger_attack',
  };
  const buffId = buffMap[itemId];
  if (count <= 0) {
    return { ok: false, buffId, healHp: 0, state };
  }
  const healHp =
    itemId === 'strawberry' || itemId === 'blueberry' || itemId === 'pineapple'
      ? 20
      : 0;
  return {
    ok: true,
    buffId,
    healHp,
    state: {
      ...state,
      items: {
        ...state.items,
        [itemId]: count - 1,
      },
    },
  };
}

// ---- Bear Quests ----
export function getBearQuestView(
  state: GameSaveState,
  bearId: BearId,
): {
  quest: QuestDef | null;
  objectives: QuestObjective[];
  progress: Record<string, number>;
  isComplete: boolean;
  completedCount: number;
} {
  const chain = BEAR_QUESTS[bearId] ?? [];
  const entry = state.bearQuests?.[bearId] ?? {
    questIndex: 0,
    objectives: {},
    completedCount: 0,
  };
  if (chain.length === 0) {
    return {
      quest: null,
      objectives: [],
      progress: {},
      isComplete: false,
      completedCount: entry.completedCount,
    };
  }

  const bearMeta = BEARS.find((b) => b.id === bearId);
  let quest: QuestDef | null = null;
  let scale = 1;

  if (entry.questIndex < chain.length) {
    quest = chain[entry.questIndex];
  } else if (bearMeta?.repeatableAfterChain) {
    const repeatIdx = (entry.questIndex - chain.length) % chain.length;
    const cycle = Math.floor((entry.questIndex - chain.length) / chain.length) + 1;
    quest = chain[repeatIdx];
    scale = Math.pow(1.65, cycle);
  }

  if (!quest) {
    return {
      quest: null,
      objectives: [],
      progress: {},
      isComplete: false,
      completedCount: entry.completedCount,
    };
  }

  const objectives = quest.objectives.map((obj) => ({
    ...obj,
    target:
      obj.type === 'bee_count' || obj.type === 'defeat_boss'
        ? obj.target
        : Math.round(obj.target * scale),
  }));

  const progress: Record<string, number> = {};
  let allDone = true;
  for (const obj of objectives) {
    const val =
      obj.type === 'bee_count'
        ? state.bees.length
        : Math.min(obj.target, entry.objectives[obj.id] ?? 0);
    progress[obj.id] = val;
    if (val < obj.target) allDone = false;
  }

  return {
    quest,
    objectives,
    progress,
    isComplete: allDone,
    completedCount: entry.completedCount,
  };
}

export function recordQuestProgress(
  state: GameSaveState,
  event: {
    fieldId?: FieldId | null;
    pollenByColor?: Partial<PollenByColor>;
    convertedHoney?: number;
    mobKind?: MobKind;
    bossKind?: BossKind;
    treatsFed?: number;
  },
): GameSaveState {
  const prevQuests = state.bearQuests ?? createInitialBearQuests();
  let changed = false;
  const nextQuests: Record<BearId, BearQuestProgress> = { ...prevQuests };

  const totalBatchPollen =
    (event.pollenByColor?.white ?? 0) +
    (event.pollenByColor?.blue ?? 0) +
    (event.pollenByColor?.red ?? 0);

  for (const bear of BEARS) {
    const view = getBearQuestView(state, bear.id);
    if (!view.quest) continue;

    const entry = prevQuests[bear.id] ?? {
      questIndex: 0,
      objectives: {},
      completedCount: 0,
    };
    let entryChanged = false;
    const nextObj = { ...entry.objectives };

    for (const obj of view.objectives) {
      let delta = 0;
      if (obj.type === 'field_pollen' && event.fieldId && obj.fieldId === event.fieldId) {
        delta = totalBatchPollen;
      } else if (obj.type === 'color_pollen' && obj.pollenColor && event.pollenByColor) {
        delta = event.pollenByColor[obj.pollenColor] ?? 0;
      } else if (obj.type === 'total_pollen') {
        delta = totalBatchPollen;
      } else if (obj.type === 'convert_honey' && event.convertedHoney) {
        delta = event.convertedHoney;
      } else if (obj.type === 'defeat_mobs' && event.mobKind) {
        if (!obj.mobKind || obj.mobKind === 'any' || obj.mobKind === event.mobKind) {
          delta = 1;
        }
      } else if (obj.type === 'defeat_boss' && event.bossKind) {
        if (!obj.bossKind || obj.bossKind === 'any' || obj.bossKind === event.bossKind) {
          delta = 1;
        }
      } else if (obj.type === 'feed_treats' && event.treatsFed) {
        delta = event.treatsFed;
      }

      if (delta > 0) {
        const cur = nextObj[obj.id] ?? 0;
        const nextVal = Math.min(obj.target, cur + delta);
        if (nextVal > cur) {
          nextObj[obj.id] = nextVal;
          entryChanged = true;
        }
      }
    }

    if (entryChanged) {
      nextQuests[bear.id] = { ...entry, objectives: nextObj };
      changed = true;
    }
  }

  return changed ? { ...state, bearQuests: nextQuests } : state;
}

export function claimBearQuest(
  state: GameSaveState,
  bearId: BearId,
): { ok: boolean; questTitle?: string; reward?: QuestDef['reward']; state: GameSaveState } {
  const view = getBearQuestView(state, bearId);
  if (!view.quest || !view.isComplete) {
    return { ok: false, state };
  }

  const bearMeta = BEARS.find((b) => b.id === bearId);
  const chainLen = (BEAR_QUESTS[bearId] ?? []).length;
  const entry = state.bearQuests[bearId];
  const cycle =
    bearMeta?.repeatableAfterChain && entry.questIndex >= chainLen
      ? Math.floor((entry.questIndex - chainLen) / chainLen) + 1
      : 0;
  const rewardScale = cycle > 0 ? Math.pow(1.45, cycle) : 1;

  const r = view.quest.reward;
  const honeyAdd = Math.round((r.honey ?? 0) * rewardScale);
  const treatsAdd = Math.round((r.treats ?? 0) * rewardScale);
  const ticketsAdd = r.tickets ?? 0;
  const starAdd = r.starTreats ?? 0;

  const nextEggInv = { ...(state.eggInventory ?? {}) };
  if (r.eggId) {
    nextEggInv[r.eggId] = (nextEggInv[r.eggId] ?? 0) + 1;
  }

  const nextItems = { ...state.items };
  if (r.items) {
    for (const k of CONSUMABLE_ITEMS) {
      const add = r.items[k] ?? 0;
      if (add > 0) {
        nextItems[k] = (nextItems[k] ?? 0) + add;
      }
    }
  }

  return {
    ok: true,
    questTitle: view.quest.title,
    reward: r,
    state: {
      ...state,
      honey: state.honey + honeyAdd,
      treats: state.treats + treatsAdd,
      tickets: state.tickets + ticketsAdd,
      starTreats: (state.starTreats ?? 0) + starAdd,
      eggInventory: nextEggInv,
      items: nextItems,
      bearQuests: {
        ...state.bearQuests,
        [bearId]: {
          questIndex: entry.questIndex + 1,
          objectives: {},
          completedCount: entry.completedCount + 1,
        },
      },
      stats: {
        ...state.stats,
        totalHoney: state.stats.totalHoney + honeyAdd,
        runHoney: (state.stats.runHoney ?? 0) + honeyAdd,
        questsCompleted: (state.stats.questsCompleted ?? 0) + 1,
      },
    },
  };
}

export function getActiveQuestTrackers(state: GameSaveState): ActiveQuestTrackerEntry[] {
  const list: ActiveQuestTrackerEntry[] = [];
  for (const bear of BEARS) {
    const view = getBearQuestView(state, bear.id);
    if (!view.quest) continue;
    let sumRatio = 0;
    for (const obj of view.objectives) {
      const cur = view.progress[obj.id] ?? 0;
      sumRatio += Math.min(1, cur / Math.max(1, obj.target));
    }
    const ratio = sumRatio / Math.max(1, view.objectives.length);
    const firstPending =
      view.objectives.find((o) => (view.progress[o.id] ?? 0) < o.target) ??
      view.objectives[0];
    const pCur = firstPending ? Math.floor(view.progress[firstPending.id] ?? 0) : 0;
    const progressLabel = view.isComplete
      ? `Готово! Поговори с ${bear.name.split(' ')[0]}`
      : firstPending
        ? `${firstPending.label}: ${formatNum(pCur)}/${formatNum(firstPending.target)}`
        : '';
    list.push({
      bearId: bear.id,
      bearName: bear.name,
      accentColor: bear.accentColor,
      questTitle: view.quest.title,
      progressLabel,
      ratio,
      canComplete: view.isComplete,
    });
  }
  return list;
}

// ---- Dispensers ----
export function getDispenserStatus(
  state: GameSaveState,
  dispenserId: DispenserId,
  nowMs = Date.now(),
): { ready: boolean; remainingSec: number } {
  const def = DISPENSER_BY_ID[dispenserId];
  const lastMs = state.dispenserLastClaim?.[dispenserId] ?? 0;
  if (!def || lastMs <= 0) {
    return { ready: true, remainingSec: 0 };
  }
  const elapsedSec = Math.max(0, (nowMs - lastMs) / 1000);
  const remainingSec = Math.max(0, Math.ceil(def.cooldownSec - elapsedSec));
  return { ready: remainingSec <= 0, remainingSec };
}

export function claimDispenser(
  state: GameSaveState,
  dispenserId: DispenserId,
  nowMs = Date.now(),
  rng = Math.random(),
): {
  ok: boolean;
  remainingSec: number;
  rewardText: string;
  boostedFieldId?: FieldId;
  grantHaste?: boolean;
  state: GameSaveState;
} {
  const status = getDispenserStatus(state, dispenserId, nowMs);
  if (!status.ready) {
    return {
      ok: false,
      remainingSec: status.remainingSec,
      rewardText: '',
      state,
    };
  }

  let next = {
    ...state,
    dispenserLastClaim: {
      ...state.dispenserLastClaim,
      [dispenserId]: nowMs,
    },
  };

  if (dispenserId === 'honey_dispenser') {
    const amount = Math.round(150 + state.bees.length * 75 + state.stats.totalHoney * 0.03);
    next = {
      ...next,
      honey: next.honey + amount,
      stats: {
        ...next.stats,
        totalHoney: next.stats.totalHoney + amount,
        runHoney: (next.stats.runHoney ?? 0) + amount,
      },
    };
    return {
      ok: true,
      remainingSec: 0,
      rewardText: `+${formatNum(amount)} мёда`,
      state: next,
    };
  }

  if (dispenserId === 'treat_dispenser') {
    const treatsAdd = 5 + state.bees.length * 2;
    const berryKeys: ConsumableItemId[] = ['strawberry', 'blueberry', 'pineapple'];
    const berry = berryKeys[Math.floor(rng * berryKeys.length) % berryKeys.length];
    next = {
      ...next,
      treats: next.treats + treatsAdd,
      items: {
        ...next.items,
        [berry]: (next.items[berry] ?? 0) + 2,
      },
    };
    return {
      ok: true,
      remainingSec: 0,
      rewardText: `+${treatsAdd} угощений и +2 ягоды`,
      state: next,
    };
  }

  if (dispenserId === 'field_booster') {
    const unlocked = getUnlockedFields(state);
    const chosen =
      unlocked[Math.floor(rng * unlocked.length) % unlocked.length] ?? FIELDS[0];
    next = {
      ...next,
      fieldBoosterFieldId: chosen.id,
    };
    return {
      ok: true,
      remainingSec: 0,
      rewardText: `×2 пыльцы на поле «${chosen.shortName}» (120с)`,
      boostedFieldId: chosen.id,
      state: next,
    };
  }

  // ticket_clock
  const ticketsAdd = 2 + Math.floor(state.bees.length / 6);
  next = {
    ...next,
    tickets: next.tickets + ticketsAdd,
  };
  return {
    ok: true,
    remainingSec: 0,
    rewardText: `+${ticketsAdd} билетов и Ускорение!`,
    grantHaste: true,
    state: next,
  };
}

// ---- Pollen, Backpack Capacity, Color Stats & Hive Conversion ----
export function getConvertRatePerSec(
  state: GameSaveState,
  buffs?: ActiveBuffs,
  nowSec = 0,
): number {
  const totalLevels = state.bees.reduce((sum, b) => sum + b.level, 0);
  const honeyBees = state.bees.filter((b) => b.speciesId === 'honey').length;
  const giftedHoneyBonus = state.bees.some(
    (b) => b.gifted && b.speciesId === 'honey',
  )
    ? 1.25
    : 1.0;
  const honeyMarkStacks = getActiveBuffStacks(buffs, 'honey_mark', nowSec);
  const seedStacks = getActiveBuffStacks(buffs, 'seed_boost', nowSec);
  const markRateMult = 1 + honeyMarkStacks * 0.35 + seedStacks * 0.25;
  const gearConvertMult = 1 + getEquipmentBonuses(state).convertBonus;
  const base =
    BASE_CONVERT_RATE + state.bees.length * 24 + totalLevels * 6 + honeyBees * 18;
  return Math.round(base * markRateMult * giftedHoneyBonus * gearConvertMult);
}

export function getPlayerStatSummary(
  state: GameSaveState,
  buffs?: ActiveBuffs,
  nowSec = 0,
): PlayerStatSummary {
  const bonuses = getEquipmentBonuses(state);
  const hasteStacks = getActiveBuffStacks(buffs, 'haste', nowSec);
  const giftedHasty = state.bees.some((b) => b.gifted && b.speciesId === 'hasty');
  const speedMult =
    (1 + bonuses.speedBonus) * (1 + hasteStacks * 0.1) * (giftedHasty ? 1.15 : 1.0);
  const crit = getCritStats(buffs, state.bees, nowSec);
  return {
    capacity: getBackpackCapacity(state),
    convertRatePerSec: getConvertRatePerSec(state, buffs, nowSec),
    gatherCoeff: getGatherCoefficient(state),
    whiteMult: getColorPollenBuffMultiplier(buffs, 'white', nowSec, state),
    blueMult: getColorPollenBuffMultiplier(buffs, 'blue', nowSec, state),
    redMult: getColorPollenBuffMultiplier(buffs, 'red', nowSec, state),
    speedMult,
    attackMult: getSwarmAttackMultiplier(buffs, state.bees, nowSec, state),
    defenseRatio: bonuses.defenseBonus,
    maxHp: 100 + bonuses.maxHpBonus,
    critChance: crit.critChance,
    critMultiplier: crit.critMultiplier,
  };
}

export function getConversionMultiplier(
  state: GameSaveState,
  buffs?: ActiveBuffs,
  nowSec = 0,
): number {
  const activeSynergies = getActiveSynergies(state.bees);
  const goldenAlchemyBonus = activeSynergies.some((s) => s.id === 'golden_alchemy')
    ? 1.2
    : 1.0;
  const honeyMarkStacks = getActiveBuffStacks(buffs, 'honey_mark', nowSec);
  const buffMult = 1 + honeyMarkStacks * 0.25;
  return goldenAlchemyBonus * buffMult;
}

export function addPollen(
  state: GameSaveState,
  rawPollen: number,
  color: PollenColor = 'white',
): { state: GameSaveState; added: number; overflow: number; isFull: boolean } {
  const capacity = getBackpackCapacity(state);
  const cleanRaw = Math.max(0, rawPollen);
  const spaceLeft = Math.max(0, capacity - state.pollen);
  if (cleanRaw <= 0 || spaceLeft <= 0) {
    return {
      state,
      added: 0,
      overflow: cleanRaw,
      isFull: state.pollen >= capacity,
    };
  }
  const added = Math.min(cleanRaw, spaceLeft);
  const nextPollen = Math.min(capacity, state.pollen + added);
  const overflow = Math.max(0, cleanRaw - added);
  const prevColors = state.stats.pollenByColor ?? { white: 0, blue: 0, red: 0 };
  return {
    state: {
      ...state,
      pollen: nextPollen,
      stats: {
        ...state.stats,
        totalPollen: state.stats.totalPollen + added,
        pollenByColor: {
          ...prevColors,
          [color]: prevColors[color] + added,
        },
      },
    },
    added,
    overflow,
    isFull: nextPollen >= capacity - 0.01,
  };
}

export function addColoredPollenBatch(
  state: GameSaveState,
  batch: Partial<PollenByColor>,
): {
  state: GameSaveState;
  added: number;
  addedByColor: PollenByColor;
  isFull: boolean;
} {
  const w = Math.max(0, batch.white ?? 0);
  const b = Math.max(0, batch.blue ?? 0);
  const r = Math.max(0, batch.red ?? 0);
  const rawTotal = w + b + r;
  const capacity = getBackpackCapacity(state);
  const spaceLeft = Math.max(0, capacity - state.pollen);

  if (rawTotal <= 0 || spaceLeft <= 0) {
    return {
      state,
      added: 0,
      addedByColor: { white: 0, blue: 0, red: 0 },
      isFull: state.pollen >= capacity,
    };
  }

  const ratio = Math.min(1, spaceLeft / rawTotal);
  const addW = w * ratio;
  const addB = b * ratio;
  const addR = r * ratio;
  const added = addW + addB + addR;
  const nextPollen = Math.min(capacity, state.pollen + added);
  const prevColors = state.stats.pollenByColor ?? { white: 0, blue: 0, red: 0 };

  return {
    state: {
      ...state,
      pollen: nextPollen,
      stats: {
        ...state.stats,
        totalPollen: state.stats.totalPollen + added,
        pollenByColor: {
          white: prevColors.white + addW,
          blue: prevColors.blue + addB,
          red: prevColors.red + addR,
        },
      },
    },
    added,
    addedByColor: { white: addW, blue: addB, red: addR },
    isFull: nextPollen >= capacity - 0.01,
  };
}

export function addDirectHoney(
  state: GameSaveState,
  rawHoney: number,
): GameSaveState {
  const gained = Math.max(0, Math.round(rawHoney));
  if (gained <= 0) return state;
  return {
    ...state,
    honey: state.honey + gained,
    stats: {
      ...state.stats,
      totalHoney: state.stats.totalHoney + gained,
      runHoney: (state.stats.runHoney ?? 0) + gained,
    },
  };
}

export function convertPollenAmount(
  state: GameSaveState,
  pollenToConvert: number,
  buffs?: ActiveBuffs,
  nowSec = 0,
): { state: GameSaveState; honeyGained: number; pollenUsed: number } {
  const usable = Math.min(state.pollen, Math.max(0, pollenToConvert));
  if (usable <= 0) {
    return { state, honeyGained: 0, pollenUsed: 0 };
  }
  const mult = getConversionMultiplier(state, buffs, nowSec);
  const honeyGained = Math.max(1, Math.round(usable * mult));
  const remainingPollen = Math.max(0, state.pollen - usable);
  const nextState: GameSaveState = {
    ...state,
    pollen: remainingPollen < 0.05 ? 0 : remainingPollen,
    honey: state.honey + honeyGained,
    stats: {
      ...state.stats,
      totalHoney: state.stats.totalHoney + honeyGained,
      runHoney: (state.stats.runHoney ?? 0) + honeyGained,
      convertedHoney: (state.stats.convertedHoney ?? 0) + honeyGained,
    },
  };
  return {
    state: recordQuestProgress(nextState, { convertedHoney: honeyGained }),
    honeyGained,
    pollenUsed: usable,
  };
}

export function getTabBadgeCounts(state: GameSaveState): TabBadgeCounts {
  const canBuySlot =
    state.hiveSlots < MAX_HIVE_SLOTS && state.honey >= getHiveSlotCost(state.hiveSlots);
  const hasFreeEgg = Object.values(state.eggInventory ?? {}).some((v) => (v ?? 0) > 0);
  const canHatchInEmptySlot =
    state.bees.length < state.hiveSlots &&
    (hasFreeEgg || EGGS.some((e) => state.honey >= getEggPrice(state, e.id)));
  const canFeedBee =
    state.treats > 0 && state.bees.some((b) => b.level < MAX_BEE_LEVEL);

  const affordableTools = TOOLS.filter(
    (t) => !state.unlockedTools.includes(t.id) && state.honey >= t.cost,
  ).length;
  const affordableBackpacks = BACKPACKS.filter(
    (b) => !state.unlockedBackpacks.includes(b.id) && state.honey >= b.cost,
  ).length;
  const affordableSprinklers = SPRINKLERS.filter(
    (sp) => !state.unlockedSprinklers.includes(sp.id) && state.honey >= sp.cost,
  ).length;
  const affordableGear =
    MASKS.filter((m) => !state.unlockedMasks.includes(m.id) && state.honey >= m.cost).length +
    BOOTS.filter((b) => !state.unlockedBoots.includes(b.id) && state.honey >= b.cost).length +
    BELTS.filter((b) => !state.unlockedBelts.includes(b.id) && state.honey >= b.cost).length;

  const newLocations = getUnlockedFields(state).filter(
    (f) => !state.seenFields.includes(f.id),
  ).length;

  const readyQuests = getActiveQuestTrackers(state).filter((q) => q.canComplete).length;

  return {
    swarm: (canHatchInEmptySlot ? 1 : 0) + (canBuySlot ? 1 : 0) + (canFeedBee ? 1 : 0),
    shop: affordableTools + affordableBackpacks + affordableSprinklers + affordableGear,
    map: newLocations,
    quests: readyQuests,
    newLocations,
  };
}

export function formatNum(n: number): string {
  const rounded = Math.round(n);
  if (rounded >= 1_000_000) {
    return `${(rounded / 1_000_000).toFixed(1)}M`;
  }
  if (rounded >= 10_000) {
    return `${(rounded / 1_000).toFixed(1)}K`;
  }
  return rounded.toLocaleString('ru-RU');
}

export function serializeSaveState(state: GameSaveState): string {
  return JSON.stringify({ ...state, saveVersion: 4 });
}

interface LegacySaveLike {
  saveVersion?: number;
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
  fieldId?: string;
  discoveredFields?: string[];
  seenFields?: string[];
  biomeId?: string;
  seenBiomes?: string[];
  bearQuests?: Partial<Record<BearId, BearQuestProgress>>;
  dispenserLastClaim?: Partial<Record<DispenserId, number>>;
  fieldBoosterFieldId?: string | null;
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

export function deserializeSaveState(raw: string | null): GameSaveState {
  const base = createInitialSaveState();
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw) as LegacySaveLike;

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
              b.speciesId && b.speciesId in BEE_SPECIES ? b.speciesId : 'basic';
            const legacyTier = typeof b.tier === 'number' && b.tier > 1 ? b.tier - 1 : 0;
            const rawLevel = typeof b.level === 'number' && b.level >= 1 ? b.level : 1;
            const clampedLvl = Math.min(MAX_BEE_LEVEL, rawLevel + legacyTier * 2);
            return {
              uid: b.uid || `bee-m-${idx}`,
              speciesId: sp,
              level: clampedLvl,
              xp: typeof b.xp === 'number' && b.xp >= 0 ? b.xp : 0,
              ...(b.gifted ? { gifted: true } : {}),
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

    const capacity = getBackpack(backpackId).capacity;
    const rawPollen =
      typeof parsed.pollen === 'number' && parsed.pollen >= 0 ? parsed.pollen : 0;
    const clampedPollen = Math.min(capacity, rawPollen);

    const legacyTotalPollen = parsed.stats?.totalPollen ?? 0;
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

    const items = { ...base.items };
    if (parsed.items) {
      for (const k of CONSUMABLE_ITEMS) {
        const val = parsed.items[k];
        if (typeof val === 'number' && val >= 0) items[k] = Math.floor(val);
      }
    }

    const eggInventory: Partial<Record<EggId, number>> = {};
    if (parsed.eggInventory) {
      for (const egg of EGGS) {
        const val = parsed.eggInventory[egg.id];
        if (typeof val === 'number' && val > 0) eggInventory[egg.id] = Math.floor(val);
      }
    }

    const bearQuests = createInitialBearQuests();
    if (parsed.bearQuests) {
      for (const bear of BEARS) {
        const entry = parsed.bearQuests[bear.id];
        if (entry && typeof entry.questIndex === 'number') {
          bearQuests[bear.id] = {
            questIndex: Math.max(0, entry.questIndex),
            objectives: entry.objectives ? { ...entry.objectives } : {},
            completedCount: Math.max(0, entry.completedCount ?? 0),
          };
        }
      }
    }

    const dispenserLastClaim = { ...base.dispenserLastClaim };
    if (parsed.dispenserLastClaim) {
      for (const id of ['honey_dispenser', 'treat_dispenser', 'field_booster', 'ticket_clock'] as const) {
        const v = parsed.dispenserLastClaim[id];
        if (typeof v === 'number' && v >= 0) dispenserLastClaim[id] = v;
      }
    }

    const fieldBoosterFieldId: FieldId | null =
      parsed.fieldBoosterFieldId && parsed.fieldBoosterFieldId in FIELD_BY_ID
        ? (parsed.fieldBoosterFieldId as FieldId)
        : null;

    return {
      saveVersion: 4,
      honey: typeof parsed.honey === 'number' && parsed.honey >= 0 ? parsed.honey : 0,
      pollen: clampedPollen,
      tickets: typeof parsed.tickets === 'number' && parsed.tickets >= 0 ? Math.floor(parsed.tickets) : base.tickets,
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
      treats: typeof parsed.treats === 'number' && parsed.treats >= 0 ? parsed.treats : base.treats,
      starTreats:
        typeof parsed.starTreats === 'number' && parsed.starTreats >= 0
          ? parsed.starTreats
          : 0,
      eggInventory,
      items,
      bees,
      fieldId,
      discoveredFields,
      seenFields,
      bearQuests,
      dispenserLastClaim,
      fieldBoosterFieldId,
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
        mobsByKind: parsed.stats?.mobsByKind ?? {},
        bossesByKind: parsed.stats?.bossesByKind ?? {},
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
