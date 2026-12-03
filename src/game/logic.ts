import {
  BEE_SPECIES,
  BEE_SPECIES_LIST,
  BIOMES,
  SKILL_TREE_NODES,
  SWARM_SYNERGIES,
} from './catalog';
import type {
  ActiveBuffs,
  BeeSpeciesId,
  BiomeDef,
  BiomeId,
  FlowerSpecialType,
  GameSaveState,
  OwnedBee,
  SkillNodeDef,
  SkillNodeId,
  SynergyDef,
  TabBadgeCounts,
} from './types';

export const SAVE_STORAGE_KEY = 'roy_i_med_save_v3';
export const BASE_GATHER_COEFF = 0.35;
export const ZONE_WIDTH = 1400;

export function createEmptySkills(): Record<SkillNodeId, number> {
  return {
    hive_core: 0,
    net_arc: 0,
    combo_rhythm: 0,
    golden_sense: 0,
    wing_speed: 0,
    ability_resonance: 0,
    honey_alchemy: 0,
    royal_nectar: 0,
    bee_instinct: 0,
    token_magnet: 0,
    nectar_pulse: 0,
  };
}

export function createInitialSaveState(): GameSaveState {
  return {
    honey: 0,
    pollen: 0,
    bees: [{ uid: 'bee-1', speciesId: 'basic', level: 1, tier: 1 }],
    skills: createEmptySkills(),
    netId: 'none',
    unlockedNets: [],
    biomeId: 'blue_field',
    unlockedBiomes: ['blue_field'],
    seenBiomes: ['blue_field'],
    stats: {
      totalPollen: 0,
      totalHoney: 0,
      runHoney: 0,
      abilitiesTriggered: 0,
      upgradesBought: 0,
      netSwings: 0,
      mergesDone: 0,
      synergiesTriggered: 0,
      distanceWalked: 0,
      bearBossDefeats: 0,
    },
    muted: false,
  };
}

export function getGatherCoefficient(state: GameSaveState): number {
  const core = getSkillLevel(state, 'hive_core');
  const wave = getSkillLevel(state, 'net_arc');
  const bonus = Math.min(0.65, core * 0.015 + wave * 0.02);
  return Math.round((BASE_GATHER_COEFF + bonus) * 100) / 100;
}

export function getBiome(biomeId: BiomeId): BiomeDef {
  return BIOMES.find((b) => b.id === biomeId) ?? BIOMES[0];
}

export function getCurrentBiome(state: GameSaveState): BiomeDef {
  return getBiome(state.biomeId);
}

export function getPrevBiome(biomeId: BiomeId): BiomeDef | null {
  const idx = BIOMES.findIndex((b) => b.id === biomeId);
  if (idx <= 0) return null;
  return BIOMES[idx - 1];
}

export function getNextBiome(biomeId: BiomeId): BiomeDef | null {
  const idx = BIOMES.findIndex((b) => b.id === biomeId);
  if (idx < 0 || idx >= BIOMES.length - 1) return null;
  return BIOMES[idx + 1];
}

export function getBiomeIndex(biomeId: BiomeId): number {
  const idx = BIOMES.findIndex((b) => b.id === biomeId);
  return idx >= 0 ? idx : 0;
}

export function getBiomeIndexByWorldX(worldX: number): number {
  const raw = Math.floor(worldX / ZONE_WIDTH);
  return Math.max(0, Math.min(BIOMES.length - 1, raw));
}

export function isBiomeUnlocked(state: GameSaveState, biomeId: BiomeId): boolean {
  if (state.unlockedBiomes.includes(biomeId)) return true;
  const def = getBiome(biomeId);
  return (state.stats.runHoney ?? 0) >= def.unlockRunHoney;
}

export function syncUnlockedBiomes(state: GameSaveState): {
  state: GameSaveState;
  newlyUnlocked: BiomeDef[];
} {
  const runHoney = state.stats.runHoney ?? 0;
  const unlocked = new Set<BiomeId>(state.unlockedBiomes);
  const newlyUnlocked: BiomeDef[] = [];

  for (const biome of BIOMES) {
    if (!unlocked.has(biome.id) && runHoney >= biome.unlockRunHoney) {
      unlocked.add(biome.id);
      newlyUnlocked.push(biome);
    }
  }

  if (newlyUnlocked.length === 0) {
    return { state, newlyUnlocked: [] };
  }

  return {
    state: {
      ...state,
      unlockedBiomes: Array.from(unlocked),
    },
    newlyUnlocked,
  };
}

export function travelToBiome(
  state: GameSaveState,
  biomeId: BiomeId,
): { ok: boolean; state: GameSaveState } {
  if (!isBiomeUnlocked(state, biomeId)) {
    return { ok: false, state };
  }
  const seen = state.seenBiomes.includes(biomeId)
    ? state.seenBiomes
    : [...state.seenBiomes, biomeId];
  const unlocked = state.unlockedBiomes.includes(biomeId)
    ? state.unlockedBiomes
    : [...state.unlockedBiomes, biomeId];

  return {
    ok: true,
    state: {
      ...state,
      biomeId,
      unlockedBiomes: unlocked,
      seenBiomes: seen,
    },
  };
}

export function markAllBiomesSeen(state: GameSaveState): GameSaveState {
  const missing = state.unlockedBiomes.filter((id) => !state.seenBiomes.includes(id));
  if (missing.length === 0) return state;
  return {
    ...state,
    seenBiomes: [...state.seenBiomes, ...missing],
  };
}

export function discoverMixedBiome(
  state: GameSaveState,
  biomeId: BiomeId,
): { state: GameSaveState; firstTime: boolean } {
  const firstTime = !state.seenBiomes.includes(biomeId);
  const alreadyUnlocked = state.unlockedBiomes.includes(biomeId);
  if (state.biomeId === biomeId && !firstTime && alreadyUnlocked) {
    return { state, firstTime: false };
  }
  return {
    firstTime,
    state: {
      ...state,
      biomeId,
      unlockedBiomes: alreadyUnlocked
        ? state.unlockedBiomes
        : [...state.unlockedBiomes, biomeId],
      seenBiomes: firstTime ? [...state.seenBiomes, biomeId] : state.seenBiomes,
    },
  };
}

export function sampleFlowerSpecialType(
  goldenSenseLvl: number,
  rng = Math.random(),
  biomeGoldenMult = 1,
): FlowerSpecialType {
  const senseBoost = 1 + goldenSenseLvl * 0.12;
  const goldenChance = Math.min(0.14, 0.018 * senseBoost * biomeGoldenMult);
  const buffChance = Math.min(0.11, 0.028 * senseBoost);
  const richChance = Math.min(0.18, 0.06 * senseBoost);

  if (rng < goldenChance) return 'golden';
  if (rng < goldenChance + buffChance) return 'buff';
  if (rng < goldenChance + buffChance + richChance) return 'rich';
  return 'normal';
}

export function getSkillDef(id: SkillNodeId): SkillNodeDef {
  return SKILL_TREE_NODES.find((n) => n.id === id)!;
}

export function getSkillLevel(state: GameSaveState, id: SkillNodeId): number {
  return state.skills[id] ?? 0;
}

export function isSkillUnlocked(state: GameSaveState, id: SkillNodeId): boolean {
  const def = getSkillDef(id);
  if (!def.requires || def.requires.length === 0) return true;
  return def.requires.every((req) => getSkillLevel(state, req.id) >= req.minLevel);
}

export function getSkillCost(state: GameSaveState, id: SkillNodeId): number {
  const def = getSkillDef(id);
  const lvl = getSkillLevel(state, id);
  return Math.round(def.baseCost * Math.pow(def.costMultiplier, lvl));
}

export function getNextMilestone(level: number): 10 | 25 | 50 | null {
  if (level < 10) return 10;
  if (level < 25) return 25;
  if (level < 50) return 50;
  return null;
}

export function buySkillNode(
  state: GameSaveState,
  id: SkillNodeId,
): { ok: boolean; hitMilestone: 10 | 25 | 50 | null; state: GameSaveState } {
  if (!isSkillUnlocked(state, id)) {
    return { ok: false, hitMilestone: null, state };
  }
  const cost = getSkillCost(state, id);
  if (state.honey < cost) {
    return { ok: false, hitMilestone: null, state };
  }
  const nextLvl = getSkillLevel(state, id) + 1;
  const hitMilestone =
    nextLvl === 10 || nextLvl === 25 || nextLvl === 50 ? nextLvl : null;
  return {
    ok: true,
    hitMilestone,
    state: {
      ...state,
      honey: state.honey - cost,
      skills: {
        ...state.skills,
        [id]: nextLvl,
      },
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export interface SkillModifiers {
  globalGatherMult: number;
  netPowerMult: number;
  netRangeBonus: number;
  netDoubleChance: number;
  netCritMult: number;
  wingSpeedMult: number;
  beeReturnMult: number;
  comboWindowBonus: number;
  comboPollenMult: number;
  comboMaxCap: number;
  abilityPowerMult: number;
  doubleTokenChance: number;
  synergyPowerMult: number;
  buffDurationBonus: number;
  alchemyMult: number;
  convertSpeedMult: number;
  specialDirectHoneyMult: number;
  goldenBonusMult: number;
  goldenRegrowBoost: number;
  beeCritChance: number;
  beeCritMult: number;
  beeRestReduction: number;
  beeCritHoneyBonus: boolean;
  tokenMagnetRange: number;
  tokenMagnetSpeed: number;
  tokenLifeBonus: number;
  tokenEchoPollen: boolean;
  nectarPulseLevel: number;
  nectarPulsePowerMult: number;
  nectarPulseRadius: number;
  nectarPulseAutoConvert: boolean;
  nectarPulseCooldown: number;
}

export function getSkillModifiers(state: GameSaveState): SkillModifiers {
  const core = getSkillLevel(state, 'hive_core');
  const net = getSkillLevel(state, 'net_arc');
  const wing = getSkillLevel(state, 'wing_speed');
  const alchemy = getSkillLevel(state, 'honey_alchemy');
  const combo = getSkillLevel(state, 'combo_rhythm');
  const abil = getSkillLevel(state, 'ability_resonance');
  const royal = getSkillLevel(state, 'royal_nectar');
  const gold = getSkillLevel(state, 'golden_sense');
  const instinct = getSkillLevel(state, 'bee_instinct');
  const magnet = getSkillLevel(state, 'token_magnet');
  const pulse = getSkillLevel(state, 'nectar_pulse');

  const coreMile =
    (core >= 10 ? 1.25 : 1) * (core >= 25 ? 1.5 : 1) * (core >= 50 ? 2 : 1);
  const netMileCrit = net >= 50 ? 2 : 1;
  const wingMileGather =
    (wing >= 25 ? 1.35 : 1) * (wing >= 50 ? 1.6 : 1);
  const alchMile =
    (alchemy >= 10 ? 1.2 : 1) * (alchemy >= 50 ? 1.75 : 1);
  const royalMile =
    (royal >= 25 ? 1.25 : 1) * (royal >= 50 ? 1.5 : 1);

  return {
    globalGatherMult: (1 + core * 0.12) * coreMile,
    netPowerMult: (1 + net * 0.18) * (1 + combo * 0.08),
    netRangeBonus: net * 4 + (net >= 25 ? 28 : 0),
    netDoubleChance: net >= 10 ? 0.2 : 0,
    netCritMult: netMileCrit,
    wingSpeedMult: (1 + wing * 0.12) * wingMileGather,
    beeReturnMult: wing >= 10 ? 1.25 : 1,
    comboWindowBonus: combo >= 10 ? 0.8 : 0,
    comboPollenMult: (combo >= 25 ? 1.35 : 1) * (1 + combo * 0.04),
    comboMaxCap: combo >= 50 ? 6 : 5,
    abilityPowerMult: 1 + abil * 0.12,
    doubleTokenChance: abil >= 10 ? 0.25 : 0,
    synergyPowerMult: abil >= 25 ? 1.5 : 1,
    buffDurationBonus: (abil >= 50 ? 4 : 0) + (royal >= 10 ? 2 : 0),
    alchemyMult: (1 + alchemy * 0.14) * alchMile * royalMile,
    convertSpeedMult: alchemy >= 25 ? 1.4 : 1,
    specialDirectHoneyMult: 0.15 + royal * 0.08,
    goldenBonusMult:
      (1 + gold * 0.08) * (gold >= 10 ? 1.35 : 1) * (gold >= 50 ? 2 : 1),
    goldenRegrowBoost: gold >= 25 ? 0.72 : 1,
    beeCritChance: Math.min(0.65, instinct * 0.06),
    beeCritMult: instinct >= 10 ? 3.0 : 2.5,
    beeRestReduction: instinct >= 25 ? 0.7 : 1,
    beeCritHoneyBonus: instinct >= 50,
    tokenMagnetRange: 75 + magnet * 22 + (magnet >= 25 ? 80 : 0),
    tokenMagnetSpeed: magnet >= 10 ? 275 : 180,
    tokenLifeBonus: magnet * 1.0,
    tokenEchoPollen: magnet >= 50,
    nectarPulseLevel: pulse,
    nectarPulsePowerMult: 1 + pulse * 0.2,
    nectarPulseRadius: 165 + (pulse >= 10 ? 45 : 0),
    nectarPulseAutoConvert: pulse >= 25,
    nectarPulseCooldown: pulse >= 50 ? 2.5 : 5.0,
  };
}

export function getSkillCurrentAndNextLabel(
  state: GameSaveState,
  id: SkillNodeId,
): { current: string; next: string } {
  const lvl = getSkillLevel(state, id);
  const nextLvl = lvl + 1;
  switch (id) {
    case 'hive_core':
      return { current: `+${lvl * 12}%`, next: `+${nextLvl * 12}%` };
    case 'net_arc': {
      const curRange = lvl * 4 + (lvl >= 25 ? 28 : 0);
      const nxtRange = nextLvl * 4 + (nextLvl >= 25 ? 28 : 0);
      return {
        current: `+${lvl * 18}% / +${curRange}px`,
        next: `+${nextLvl * 18}% / +${nxtRange}px`,
      };
    }
    case 'wing_speed':
      return { current: `+${lvl * 12}%`, next: `+${nextLvl * 12}%` };
    case 'honey_alchemy':
      return { current: `+${lvl * 14}%`, next: `+${nextLvl * 14}%` };
    case 'combo_rhythm':
      return { current: `+${lvl * 8}%`, next: `+${nextLvl * 8}%` };
    case 'ability_resonance':
      return { current: `+${lvl * 12}%`, next: `+${nextLvl * 12}%` };
    case 'royal_nectar':
      return {
        current: `+${15 + lvl * 8}%`,
        next: `+${15 + nextLvl * 8}%`,
      };
    case 'golden_sense':
      return { current: `+${lvl * 12}%`, next: `+${nextLvl * 12}%` };
    case 'bee_instinct':
      return {
        current: `${Math.min(65, lvl * 6)}%`,
        next: `${Math.min(65, nextLvl * 6)}%`,
      };
    case 'token_magnet': {
      const curMag = 75 + lvl * 22 + (lvl >= 25 ? 80 : 0);
      const nxtMag = 75 + nextLvl * 22 + (nextLvl >= 25 ? 80 : 0);
      return {
        current: `${curMag}px / +${lvl}с`,
        next: `${nxtMag}px / +${nextLvl}с`,
      };
    }
    case 'nectar_pulse':
      return {
        current: lvl > 0 ? `+${lvl * 20}%` : 'Неакт.',
        next: `+${nextLvl * 20}%`,
      };
  }
}

export function computeComboMultiplier(hits: number, maxCap = 5): number {
  if (hits <= 0) return 1;
  const raw = 1 + hits * 0.25;
  return Math.min(maxCap, Math.round(raw * 100) / 100);
}

export function getBeePowerMultiplier(bee: OwnedBee): number {
  const lvlMult = 1 + (bee.level - 1) * 0.32;
  const milestoneMult =
    (bee.level >= 10 ? 1.5 : 1) *
    (bee.level >= 25 ? 1.85 : 1) *
    (bee.level >= 50 ? 2.5 : 1);
  const tierMult = Math.pow(2.4, Math.max(0, (bee.tier ?? 1) - 1));
  return lvlMult * milestoneMult * tierMult;
}

export function getEggCost(
  state: GameSaveState,
  speciesId: BeeSpeciesId,
): number {
  const species = BEE_SPECIES[speciesId];
  const rawSame = state.bees.filter((b) => b.speciesId === speciesId).length;
  const samePenaltyCount =
    speciesId === 'basic' ? Math.max(0, rawSame - 1) : rawSame;
  const totalCount = state.bees.length;
  const multiplier =
    Math.pow(1.26, Math.max(0, totalCount - 1)) *
    Math.pow(1.12, samePenaltyCount);
  return Math.round(species.baseCost * multiplier);
}

export function getBeeLevelUpCost(bee: OwnedBee): number {
  const species = BEE_SPECIES[bee.speciesId];
  const tierFactor = Math.pow(1.4, Math.max(0, (bee.tier ?? 1) - 1));
  return Math.round(
    (species.baseCost * 0.45 + 20) * tierFactor * Math.pow(1.24, bee.level - 1),
  );
}

export function getMergeableGroups(
  bees: OwnedBee[],
): Array<{ speciesId: BeeSpeciesId; tier: number; count: number }> {
  const map = new Map<string, { speciesId: BeeSpeciesId; tier: number; count: number }>();
  for (const b of bees) {
    const tier = b.tier ?? 1;
    const key = `${b.speciesId}:${tier}`;
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(key, { speciesId: b.speciesId, tier, count: 1 });
    }
  }
  return Array.from(map.values()).filter((g) => g.count >= 3);
}

export function mergeThreeBees(
  state: GameSaveState,
  speciesId: BeeSpeciesId,
  tier: number,
): { ok: boolean; state: GameSaveState; mergedBee?: OwnedBee } {
  const matching = state.bees.filter(
    (b) => b.speciesId === speciesId && (b.tier ?? 1) === tier,
  );
  if (matching.length < 3) {
    return { ok: false, state };
  }
  const toConsume = new Set(matching.slice(0, 3).map((b) => b.uid));
  const bestLevel = matching
    .slice(0, 3)
    .reduce((max, b) => Math.max(max, b.level), 1);

  const mergedBee: OwnedBee = {
    uid: `bee-m-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    speciesId,
    level: bestLevel,
    tier: tier + 1,
  };

  const remaining = state.bees.filter((b) => !toConsume.has(b.uid));
  return {
    ok: true,
    mergedBee,
    state: {
      ...state,
      bees: [...remaining, mergedBee],
      stats: {
        ...state.stats,
        mergesDone: state.stats.mergesDone + 1,
      },
    },
  };
}

export function getActiveSynergies(bees: OwnedBee[]): SynergyDef[] {
  const speciesSet = new Set(bees.map((b) => b.speciesId));
  return SWARM_SYNERGIES.filter(
    (syn) => speciesSet.has(syn.speciesPair[0]) && speciesSet.has(syn.speciesPair[1]),
  );
}

export function getConversionMultiplier(
  state: GameSaveState,
  buffs?: ActiveBuffs,
  nowSec = 0,
): number {
  const mods = getSkillModifiers(state);
  const biome = getCurrentBiome(state);
  const activeSynergies = getActiveSynergies(state.bees);
  const goldenAlchemyBonus = activeSynergies.some((s) => s.id === 'golden_alchemy')
    ? 1.2
    : 1.0;
  const honeyMarkActive = buffs ? buffs.honeyMarkUntil > nowSec : false;
  const buffMult = honeyMarkActive ? 1.5 : 1.0;
  return mods.alchemyMult * goldenAlchemyBonus * buffMult * biome.honeyMult;
}

export function addPollen(
  state: GameSaveState,
  rawPollen: number,
): { state: GameSaveState; added: number } {
  const added = Math.max(0, rawPollen);
  if (added <= 0) {
    return { state, added: 0 };
  }
  return {
    state: {
      ...state,
      pollen: state.pollen + added,
      stats: {
        ...state.stats,
        totalPollen: state.stats.totalPollen + added,
      },
    },
    added,
  };
}

export function addDirectHoney(
  state: GameSaveState,
  rawHoney: number,
): GameSaveState {
  const gained = Math.max(0, Math.round(rawHoney));
  if (gained <= 0) return state;
  const updated: GameSaveState = {
    ...state,
    honey: state.honey + gained,
    stats: {
      ...state.stats,
      totalHoney: state.stats.totalHoney + gained,
      runHoney: (state.stats.runHoney ?? 0) + gained,
    },
  };
  return syncUnlockedBiomes(updated).state;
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
  const updated: GameSaveState = {
    ...state,
    pollen: remainingPollen < 0.05 ? 0 : remainingPollen,
    honey: state.honey + honeyGained,
    stats: {
      ...state.stats,
      totalHoney: state.stats.totalHoney + honeyGained,
      runHoney: (state.stats.runHoney ?? 0) + honeyGained,
    },
  };
  return {
    state: syncUnlockedBiomes(updated).state,
    honeyGained,
    pollenUsed: usable,
  };
}

export function buyBeeEgg(
  state: GameSaveState,
  speciesId: BeeSpeciesId,
): { ok: boolean; state: GameSaveState; newBee?: OwnedBee } {
  const cost = getEggCost(state, speciesId);
  if (state.honey < cost) {
    return { ok: false, state };
  }
  const newBee: OwnedBee = {
    uid: `bee-${Date.now()}-${state.bees.length + 1}-${speciesId}`,
    speciesId,
    level: 1,
    tier: 1,
  };
  return {
    ok: true,
    newBee,
    state: {
      ...state,
      honey: state.honey - cost,
      bees: [...state.bees, newBee],
    },
  };
}

export function upgradeIndividualBee(
  state: GameSaveState,
  beeUid: string,
): { ok: boolean; hitMilestone: 10 | 25 | 50 | null; state: GameSaveState } {
  const target = state.bees.find((b) => b.uid === beeUid);
  if (!target) {
    return { ok: false, hitMilestone: null, state };
  }
  const cost = getBeeLevelUpCost(target);
  if (state.honey < cost) {
    return { ok: false, hitMilestone: null, state };
  }
  const nextLvl = target.level + 1;
  const hitMilestone =
    nextLvl === 10 || nextLvl === 25 || nextLvl === 50 ? nextLvl : null;
  return {
    ok: true,
    hitMilestone,
    state: {
      ...state,
      honey: state.honey - cost,
      bees: state.bees.map((b) =>
        b.uid === beeUid ? { ...b, level: nextLvl } : b,
      ),
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function getTabBadgeCounts(state: GameSaveState): TabBadgeCounts {
  const eggAffordable = BEE_SPECIES_LIST.filter(
    (sp) => state.honey >= getEggCost(state, sp.id),
  ).length;
  const mergeReady = getMergeableGroups(state.bees).length;
  const beeLevelAffordable = state.bees.filter(
    (b) => state.honey >= getBeeLevelUpCost(b),
  ).length;

  const skillAffordable = SKILL_TREE_NODES.filter(
    (n) => isSkillUnlocked(state, n.id) && state.honey >= getSkillCost(state, n.id),
  ).length;

  const newLocations = state.unlockedBiomes.filter(
    (id) => !state.seenBiomes.includes(id),
  ).length;

  return {
    swarm: eggAffordable + mergeReady + (beeLevelAffordable > 0 ? 1 : 0),
    upgrades: skillAffordable,
    world: newLocations,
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
  return JSON.stringify(state);
}

export function deserializeSaveState(raw: string | null): GameSaveState {
  const base = createInitialSaveState();
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw) as Partial<GameSaveState> & {
      swarmUpgrades?: Partial<Record<string, number>>;
      distanceRun?: number;
    };
    const migratedSkills = createEmptySkills();
    if (parsed.swarmUpgrades) {
      migratedSkills.wing_speed = parsed.swarmUpgrades.bee_speed ?? 0;
      migratedSkills.hive_core = parsed.swarmUpgrades.bee_gather ?? 0;
      migratedSkills.ability_resonance = parsed.swarmUpgrades.ability_power ?? 0;
      migratedSkills.honey_alchemy = parsed.swarmUpgrades.honey_alchemy ?? 0;
    }
    if (parsed.skills) {
      Object.assign(migratedSkills, parsed.skills);
    }

    const validBiome = BIOMES.some((b) => b.id === parsed.biomeId)
      ? (parsed.biomeId as BiomeId)
      : 'blue_field';

    const unlockedBiomes =
      Array.isArray(parsed.unlockedBiomes) && parsed.unlockedBiomes.length > 0
        ? (parsed.unlockedBiomes.filter((id) =>
            BIOMES.some((b) => b.id === id),
          ) as BiomeId[])
        : ['blue_field' as BiomeId];
    if (!unlockedBiomes.includes('blue_field')) unlockedBiomes.unshift('blue_field');

    const seenBiomes =
      Array.isArray(parsed.seenBiomes) && parsed.seenBiomes.length > 0
        ? (parsed.seenBiomes.filter((id) =>
            BIOMES.some((b) => b.id === id),
          ) as BiomeId[])
        : ['blue_field' as BiomeId];

    const restored: GameSaveState = {
      ...base,
      ...parsed,
      skills: migratedSkills,
      stats: {
        ...base.stats,
        ...(parsed.stats ?? {}),
        runHoney: parsed.stats?.runHoney ?? parsed.stats?.totalHoney ?? 0,
        bearBossDefeats: parsed.stats?.bearBossDefeats ?? 0,
      },
      bees:
        Array.isArray(parsed.bees) && parsed.bees.length > 0
          ? parsed.bees.map((b) => ({
              ...b,
              tier: typeof b.tier === 'number' && b.tier >= 1 ? b.tier : 1,
            }))
          : base.bees,
      unlockedNets:
        Array.isArray(parsed.unlockedNets) && parsed.unlockedNets.length > 0
          ? parsed.unlockedNets
          : base.unlockedNets,
      biomeId: validBiome,
      unlockedBiomes,
      seenBiomes,
    };
    return syncUnlockedBiomes(restored).state;
  } catch {
    return base;
  }
}
