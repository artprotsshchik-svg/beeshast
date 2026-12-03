import {
  BACKPACK_BY_ID,
  BACKPACKS,
  BEE_SPECIES,
  BEE_SPECIES_LIST,
  EGG_BY_ID,
  EGGS,
  FIELD_BY_ID,
  FIELDS,
  INITIAL_HIVE_SLOTS,
  MAX_BEE_LEVEL,
  MAX_HIVE_SLOTS,
  STAR_TREAT_COST_HONEY,
  SWARM_SYNERGIES,
  TOKEN_META,
  TOOL_BY_ID,
  TOOLS,
  TREAT_COST_HONEY,
  TREAT_XP_VALUE,
} from './catalog';
import type {
  ActiveBuffs,
  BackpackDef,
  BackpackId,
  BeeColor,
  BeeSpecies,
  BeeSpeciesId,
  BuffHudEntry,
  BuffId,
  EggHatchResult,
  EggId,
  FieldDef,
  FieldId,
  FlowerSpecialType,
  GameSaveState,
  OwnedBee,
  PollenByColor,
  PollenColor,
  RarityTier,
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
];

export function createInitialActiveBuffs(): ActiveBuffs {
  return {
    haste: {
      stacks: 0,
      maxStacks: TOKEN_META.haste.maxStacks,
      until: 0,
      maxDuration: TOKEN_META.haste.durationSec,
    },
    focus: {
      stacks: 0,
      maxStacks: TOKEN_META.focus.maxStacks,
      until: 0,
      maxDuration: TOKEN_META.focus.durationSec,
    },
    melody: {
      stacks: 0,
      maxStacks: TOKEN_META.melody.maxStacks,
      until: 0,
      maxDuration: TOKEN_META.melody.durationSec,
    },
    honey_mark: {
      stacks: 0,
      maxStacks: TOKEN_META.honey_mark.maxStacks,
      until: 0,
      maxDuration: TOKEN_META.honey_mark.durationSec,
    },
    pollen_mark: {
      stacks: 0,
      maxStacks: TOKEN_META.pollen_mark.maxStacks,
      until: 0,
      maxDuration: TOKEN_META.pollen_mark.durationSec,
    },
    inspire: {
      stacks: 0,
      maxStacks: TOKEN_META.inspire.maxStacks,
      until: 0,
      maxDuration: TOKEN_META.inspire.durationSec,
    },
    blue_boost: {
      stacks: 0,
      maxStacks: TOKEN_META.blue_boost.maxStacks,
      until: 0,
      maxDuration: TOKEN_META.blue_boost.durationSec,
    },
    red_boost: {
      stacks: 0,
      maxStacks: TOKEN_META.red_boost.maxStacks,
      until: 0,
      maxDuration: TOKEN_META.red_boost.durationSec,
    },
    white_boost: {
      stacks: 0,
      maxStacks: TOKEN_META.white_boost.maxStacks,
      until: 0,
      maxDuration: TOKEN_META.white_boost.durationSec,
    },
  };
}

export function applyBuffStack(
  buffs: ActiveBuffs,
  id: BuffId,
  nowSec: number,
  durationSec = TOKEN_META[id].durationSec,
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
    const meta = TOKEN_META[id];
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

export function getColorPollenBuffMultiplier(
  buffs: ActiveBuffs | undefined,
  color: PollenColor,
  nowSec: number,
): number {
  if (!buffs) return 1;
  const markStacks = getActiveBuffStacks(buffs, 'pollen_mark', nowSec);
  const inspireStacks = getActiveBuffStacks(buffs, 'inspire', nowSec);
  const boostId: BuffId =
    color === 'blue'
      ? 'blue_boost'
      : color === 'red'
        ? 'red_boost'
        : 'white_boost';
  const boostStacks = getActiveBuffStacks(buffs, boostId, nowSec);
  const markMult = 1 + markStacks * 0.3;
  const boostMult = 1 + boostStacks * 0.25;
  const inspireMult = inspireStacks > 0 ? Math.pow(2, Math.min(2, inspireStacks)) : 1;
  return markMult * boostMult * inspireMult;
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

export function createInitialSaveState(): GameSaveState {
  return {
    saveVersion: 4,
    honey: 0,
    pollen: 0,
    backpackId: 'pouch',
    unlockedBackpacks: ['pouch'],
    toolId: 'scoop',
    unlockedTools: ['scoop'],
    hiveSlots: INITIAL_HIVE_SLOTS,
    treats: 5,
    starTreats: 0,
    bees: [{ uid: 'bee-1', speciesId: 'basic', level: 1, xp: 0 }],
    fieldId: 'dandelion',
    discoveredFields: ['dandelion'],
    seenFields: ['dandelion', 'sunflower', 'mushroom', 'blue_flower', 'clover'],
    stats: {
      totalPollen: 0,
      pollenByColor: { white: 0, blue: 0, red: 0 },
      totalHoney: 0,
      runHoney: 0,
      abilitiesTriggered: 0,
      upgradesBought: 0,
      toolSwings: 0,
      synergiesTriggered: 0,
      distanceWalked: 0,
      bearBossDefeats: 0,
      eggsHatched: 0,
      treatsFed: 0,
    },
    muted: false,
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
  return getCurrentBackpack(state).capacity;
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
  return Math.round(BASE_GATHER_COEFF * toolFactor * giftedSwarmBonus * 100) / 100;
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

  return {
    ok: true,
    treatsUsed: spent,
    levelsGained: curLevel - target.level,
    state: {
      ...state,
      treats: state.treats - spent,
      bees: state.bees.map((b) =>
        b.uid === beeUid ? { ...b, level: curLevel, xp: curXp } : b,
      ),
      stats: {
        ...state.stats,
        treatsFed: (state.stats.treatsFed ?? 0) + spent,
      },
    },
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
  const markRateMult = 1 + honeyMarkStacks * 0.35;
  const base =
    BASE_CONVERT_RATE + state.bees.length * 24 + totalLevels * 6 + honeyBees * 18;
  return Math.round(base * markRateMult * giftedHoneyBonus);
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
  return {
    state: {
      ...state,
      pollen: remainingPollen < 0.05 ? 0 : remainingPollen,
      honey: state.honey + honeyGained,
      stats: {
        ...state.stats,
        totalHoney: state.stats.totalHoney + honeyGained,
        runHoney: (state.stats.runHoney ?? 0) + honeyGained,
      },
    },
    honeyGained,
    pollenUsed: usable,
  };
}

export function getTabBadgeCounts(state: GameSaveState): TabBadgeCounts {
  const canBuySlot =
    state.hiveSlots < MAX_HIVE_SLOTS && state.honey >= getHiveSlotCost(state.hiveSlots);
  const canHatchInEmptySlot =
    state.bees.length < state.hiveSlots &&
    EGGS.some((e) => state.honey >= getEggPrice(state, e.id));
  const canFeedBee =
    state.treats > 0 && state.bees.some((b) => b.level < MAX_BEE_LEVEL);

  const affordableTools = TOOLS.filter(
    (t) => !state.unlockedTools.includes(t.id) && state.honey >= t.cost,
  ).length;
  const affordableBackpacks = BACKPACKS.filter(
    (b) => !state.unlockedBackpacks.includes(b.id) && state.honey >= b.cost,
  ).length;

  const newLocations = getUnlockedFields(state).filter(
    (f) => !state.seenFields.includes(f.id),
  ).length;

  return {
    swarm: (canHatchInEmptySlot ? 1 : 0) + (canBuySlot ? 1 : 0) + (canFeedBee ? 1 : 0),
    shop: affordableTools + affordableBackpacks,
    map: newLocations,
    quests: 0,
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
  backpackId?: string;
  unlockedBackpacks?: string[];
  toolId?: string;
  unlockedTools?: string[];
  hiveSlots?: number;
  treats?: number;
  starTreats?: number;
  fieldId?: string;
  discoveredFields?: string[];
  seenFields?: string[];
  biomeId?: string;
  seenBiomes?: string[];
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

    return {
      saveVersion: 4,
      honey: typeof parsed.honey === 'number' && parsed.honey >= 0 ? parsed.honey : 0,
      pollen: clampedPollen,
      backpackId,
      unlockedBackpacks,
      toolId,
      unlockedTools,
      hiveSlots,
      treats: typeof parsed.treats === 'number' && parsed.treats >= 0 ? parsed.treats : base.treats,
      starTreats:
        typeof parsed.starTreats === 'number' && parsed.starTreats >= 0
          ? parsed.starTreats
          : 0,
      bees,
      fieldId,
      discoveredFields,
      seenFields,
      stats: {
        totalPollen: legacyTotalPollen,
        pollenByColor,
        totalHoney: parsed.stats?.totalHoney ?? 0,
        runHoney: parsed.stats?.runHoney ?? parsed.stats?.totalHoney ?? 0,
        abilitiesTriggered: parsed.stats?.abilitiesTriggered ?? 0,
        upgradesBought: parsed.stats?.upgradesBought ?? 0,
        toolSwings: parsed.stats?.toolSwings ?? parsed.stats?.netSwings ?? 0,
        synergiesTriggered: parsed.stats?.synergiesTriggered ?? 0,
        distanceWalked: parsed.stats?.distanceWalked ?? 0,
        bearBossDefeats: parsed.stats?.bearBossDefeats ?? 0,
        eggsHatched: parsed.stats?.eggsHatched ?? 0,
        treatsFed: parsed.stats?.treatsFed ?? 0,
      },
      muted: Boolean(parsed.muted),
    };
  } catch {
    return base;
  }
}
