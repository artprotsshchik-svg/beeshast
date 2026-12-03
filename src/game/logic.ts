import {
  BEE_SPECIES,
  BEE_SPECIES_LIST,
  LOCATIONS,
  NET_GEARS,
  SKILL_TREE_NODES,
  SWARM_SYNERGIES,
  ZONE_THEMES,
} from './catalog';
import type {
  ActiveBuffs,
  BeeSpeciesId,
  FieldId,
  FlowerColorBucket,
  FlowerSpecialType,
  GameSaveState,
  LocationDef,
  NetGear,
  OwnedBee,
  SkillNodeDef,
  SkillNodeId,
  SynergyDef,
  TabBadgeCounts,
  ZoneTheme,
} from './types';

export const SAVE_STORAGE_KEY = 'roy_i_med_save_v2';
export const BASE_GATHER_COEFF = 0.2;
export const PRESTIGE_HONEY_THRESHOLD = 1200;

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
  };
}

export function createInitialSaveState(
  royalJelly = 0,
  prestigeCount = 0,
): GameSaveState {
  return {
    honey: 0,
    pollen: 0,
    royalJelly,
    prestigeCount,
    bees: [{ uid: 'bee-1', speciesId: 'basic', level: 1, tier: 1 }],
    skills: createEmptySkills(),
    netId: 'net_starter',
    unlockedNets: ['net_starter'],
    locationId: 'clover',
    activeFieldId: 'mixed',
    stats: {
      totalPollen: 0,
      totalHoney: 0,
      runHoney: 0,
      abilitiesTriggered: 0,
      upgradesBought: 0,
      netSwings: 0,
      mergesDone: 0,
      synergiesTriggered: 0,
      distanceRun: 0,
    },
    muted: false,
  };
}

export function getNet(state: GameSaveState): NetGear {
  return NET_GEARS.find((n) => n.id === state.netId) ?? NET_GEARS[0];
}

export function getGatherCoefficient(state: GameSaveState): number {
  const net = getNet(state);
  return Math.round((BASE_GATHER_COEFF + net.coeffBonus) * 100) / 100;
}

export function getLocation(state: GameSaveState): LocationDef {
  return LOCATIONS.find((l) => l.id === state.locationId) ?? LOCATIONS[0];
}

export function getFieldTheme(fieldId: FieldId): ZoneTheme {
  return ZONE_THEMES.find((z) => z.id === fieldId) ?? ZONE_THEMES[0];
}

export function sampleFlowerColorBucket(
  fieldId: FieldId,
  rng = Math.random(),
): FlowerColorBucket {
  const theme = getFieldTheme(fieldId);
  if (!theme.dominantColor || theme.dominantRatio <= 0) {
    if (rng < 1 / 3) return 'white';
    if (rng < 2 / 3) return 'red';
    return 'blue';
  }
  const others: FlowerColorBucket[] = (['white', 'red', 'blue'] as const).filter(
    (c) => c !== theme.dominantColor,
  );
  if (rng < theme.dominantRatio) {
    return theme.dominantColor;
  }
  const rem =
    (rng - theme.dominantRatio) / Math.max(0.0001, 1 - theme.dominantRatio);
  return rem < 0.5 ? others[0] : others[1];
}

export function sampleFlowerSpecialType(
  goldenSenseLvl: number,
  rng = Math.random(),
): FlowerSpecialType {
  const senseBoost = 1 + goldenSenseLvl * 0.12;
  const goldenChance = Math.min(0.08, 0.015 * senseBoost);
  const buffChance = Math.min(0.10, 0.025 * senseBoost);
  const richChance = Math.min(0.16, 0.055 * senseBoost);

  if (rng < goldenChance) return 'golden';
  if (rng < goldenChance + buffChance) return 'buff';
  if (rng < goldenChance + buffChance + richChance) return 'rich';
  return 'normal';
}

export function getPrestigeMultiplier(state: GameSaveState): number {
  return 1 + Math.max(0, state.royalJelly) * 0.25;
}

export function getPendingRoyalJelly(state: GameSaveState): number {
  const runHoney = state.stats.runHoney ?? 0;
  if (runHoney < PRESTIGE_HONEY_THRESHOLD) return 0;
  return Math.max(1, Math.floor(Math.pow(runHoney / PRESTIGE_HONEY_THRESHOLD, 0.58)));
}

export function performPrestige(state: GameSaveState): {
  ok: boolean;
  gainedJelly: number;
  state: GameSaveState;
} {
  const gainedJelly = getPendingRoyalJelly(state);
  if (gainedJelly <= 0) {
    return { ok: false, gainedJelly: 0, state };
  }
  const fresh = createInitialSaveState(
    state.royalJelly + gainedJelly,
    state.prestigeCount + 1,
  );
  return {
    ok: true,
    gainedJelly,
    state: {
      ...fresh,
      muted: state.muted,
      stats: {
        ...fresh.stats,
        totalPollen: state.stats.totalPollen,
        totalHoney: state.stats.totalHoney,
        mergesDone: state.stats.mergesDone,
        synergiesTriggered: state.stats.synergiesTriggered,
        distanceRun: state.stats.distanceRun,
      },
    },
  };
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
    netRangeBonus: net * 2 + (net >= 25 ? 20 : 0),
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
  };
}

export function computeComboMultiplier(hits: number, maxCap = 5): number {
  if (hits <= 0) return 1;
  const raw = 1 + hits * 0.25;
  return Math.min(maxCap, Math.round(raw * 100) / 100);
}

export function getBeePowerMultiplier(bee: OwnedBee): number {
  const lvlMult = 1 + (bee.level - 1) * 0.28;
  const milestoneMult =
    (bee.level >= 10 ? 1.5 : 1) *
    (bee.level >= 25 ? 1.75 : 1) *
    (bee.level >= 50 ? 2.2 : 1);
  const tierMult = Math.pow(2.35, Math.max(0, (bee.tier ?? 1) - 1));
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
    Math.pow(1.36, Math.max(0, totalCount - 1)) *
    Math.pow(1.16, samePenaltyCount);
  return Math.round(species.baseCost * multiplier);
}

export function getBeeLevelUpCost(bee: OwnedBee): number {
  const species = BEE_SPECIES[bee.speciesId];
  const tierFactor = Math.pow(1.45, Math.max(0, (bee.tier ?? 1) - 1));
  return Math.round(
    (species.baseCost * 0.5 + 18) * tierFactor * Math.pow(1.42, bee.level - 1),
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
  const prestigeMult = getPrestigeMultiplier(state);
  const activeSynergies = getActiveSynergies(state.bees);
  const goldenAlchemyBonus = activeSynergies.some((s) => s.id === 'golden_alchemy')
    ? 1.2
    : 1.0;
  const honeyMarkActive = buffs ? buffs.honeyMarkUntil > nowSec : false;
  const buffMult = honeyMarkActive ? 1.5 : 1.0;
  return mods.alchemyMult * prestigeMult * goldenAlchemyBonus * buffMult;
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

export function buyOrEquipNet(
  state: GameSaveState,
  netId: string,
): { ok: boolean; state: GameSaveState } {
  const net = NET_GEARS.find((n) => n.id === netId);
  if (!net) return { ok: false, state };
  if (state.unlockedNets.includes(netId)) {
    return { ok: true, state: { ...state, netId } };
  }
  if (state.honey < net.cost) return { ok: false, state };
  return {
    ok: true,
    state: {
      ...state,
      honey: state.honey - net.cost,
      netId,
      unlockedNets: [...state.unlockedNets, netId],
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

  const gearAffordable = NET_GEARS.filter(
    (net) => !state.unlockedNets.includes(net.id) && state.honey >= net.cost,
  ).length;

  const queenReady = getPendingRoyalJelly(state) >= 1 ? 1 : 0;

  return {
    swarm: eggAffordable + mergeReady + (beeLevelAffordable > 0 ? 1 : 0),
    upgrades: skillAffordable,
    gear: gearAffordable,
    queen: queenReady,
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

    return {
      ...base,
      ...parsed,
      royalJelly:
        typeof parsed.royalJelly === 'number' && Number.isFinite(parsed.royalJelly)
          ? Math.max(0, parsed.royalJelly)
          : 0,
      prestigeCount:
        typeof parsed.prestigeCount === 'number' && Number.isFinite(parsed.prestigeCount)
          ? Math.max(0, parsed.prestigeCount)
          : 0,
      skills: migratedSkills,
      stats: {
        ...base.stats,
        ...(parsed.stats ?? {}),
        runHoney: parsed.stats?.runHoney ?? parsed.stats?.totalHoney ?? 0,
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
      activeFieldId:
        parsed.activeFieldId === 'mixed' ||
        parsed.activeFieldId === 'white' ||
        parsed.activeFieldId === 'red' ||
        parsed.activeFieldId === 'blue'
          ? parsed.activeFieldId
          : 'mixed',
    };
  } catch {
    return base;
  }
}
