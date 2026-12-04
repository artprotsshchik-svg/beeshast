/**
 * Deterministic progression & economy simulator for "Рой и Мёд" (Stage 2, L1–L3).
 * Uses real catalog definitions and pure game logic formulas from src/game/*.
 *
 * Run with: npx tsx scripts/sim.ts
 * Optional flags: --max-min=180 --seed=20260401 --trace
 */
import process from 'node:process';
import {
  BACKPACKS,
  BEE_BASE_SPEED,
  BEE_SPECIES,
  BELTS,
  BOOTS,
  EGGS,
  FIELD_GATES,
  FIELDS,
  GUARDS,
  HASTE_BEE_BONUS_PER_STACK,
  HASTE_PLAYER_SWING_PER_STACK,
  HIVE_PLAZA,
  MASKS,
  MAX_BEE_LEVEL,
  MAX_HIVE_SLOTS,
  PLAYER_BASE_SPEED,
  PLANTER_BY_ID,
  SPRINKLERS,
  TOKEN_META,
  TOOLS,
} from '../src/game/catalog';
import {
  advancePlanters,
  applyBuffStack,
  buyAndHatchEgg,
  buyHiveSlot,
  buyOrEquipBackpack,
  buyOrEquipBelt,
  buyOrEquipBoots,
  buyOrEquipGuard,
  buyOrEquipMask,
  buyOrEquipSprinkler,
  buyOrEquipTool,
  buyPlanter,
  buyTreatsPack,
  claimBadgeReward,
  claimMetaMilestone,
  computeToolSwingPower,
  createInitialActiveBuffs,
  createInitialSaveState,
  decayNectars,
  feedBeeTreats,
  getActiveBuffStacks,
  getBackpackCapacity,
  getBadgeViews,
  getBeeFlowerColorMultiplier,
  getBeePowerMultiplier,
  getColorPollenBuffMultiplier,
  getConversionMultiplier,
  getConvertRatePerSec,
  getCritStats,
  getEggPrice,
  getGatherCoefficient,
  getGiftedBonuses,
  getHiveSlotCost,
  getInstantConversionRatio,
  getMetaMilestoneViews,
  getPlayerStatSummary,
  harvestPlanter,
  isFieldUnlocked,
  isPlanterPlanted,
  plantPlanter,
  syncUnlockedBadges,
} from '../src/game/logic';
import { CHUNK_SIZE, FLOWERS_GRID } from '../src/game/theme';
import type {
  ActiveBuffs,
  BuffId,
  EggId,
  FieldDef,
  GameSaveState,
  PlanterId,
  ToolDef,
} from '../src/game/types';

interface FieldEconomyEstimate {
  field: FieldDef;
  effectiveHps: number;
  rawPollenPerSec: number;
  toolPollenPerSec: number;
  beePollenPerSec: number;
  sprinklerPollenPerSec: number;
  backpackCap: number;
  fillTimeSec: number;
  travelTimeSec: number;
  convertTimeSec: number;
  cycleTimeSec: number;
  cycleHoney: number;
  avgColorBuff: number;
}

interface MilestoneRecord {
  id: string;
  label: string;
  timeSec: number;
  bees: number;
  totalHoney: number;
  hps: number;
  field: string;
  tool: string;
  backpack: string;
}

interface SimStepMetrics {
  tSec: number;
  action: string;
  cost: number;
  bees: number;
  hps: number;
  field: string;
  convertShare: number;
  travelShare: number;
  toolShare: number;
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function estimateToolAreaPx2(tool: ToolDef): number {
  const r = tool.range;
  const arcRad = (tool.arcDeg * Math.PI) / 180;
  if (tool.id === 'rake') {
    return 4 * 26 * (r * 0.88) + 0.5 * Math.PI * 26 * 26;
  }
  if (tool.id === 'clippers') {
    return (60 + r * 0.22) * r * 0.9;
  }
  if (tool.id === 'honey_dipper') {
    return Math.PI * (r * 0.56) ** 2;
  }
  if (tool.shape === 'magnet_circle' || tool.shape === 'pulse_ring' || tool.arcDeg >= 360) {
    return Math.PI * r * r * 0.84;
  }
  if (tool.id === 'gummyballer') {
    return 0.5 * r * r * arcRad + Math.PI * (r * 0.45) ** 2 * 0.4;
  }
  if (tool.shape === 'scythe_arc') {
    return 0.5 * (r * r - (r * 0.34) ** 2) * arcRad;
  }
  if (tool.shape === 'petal_wave') {
    return 0.5 * r * r * arcRad * 0.86;
  }
  return 0.5 * r * r * arcRad;
}

function buildSteadyStateBuffs(state: GameSaveState): ActiveBuffs {
  let buffs = createInitialActiveBuffs();
  const nowSec = 1000;
  const gifted = getGiftedBonuses(state.bees);
  const tokenPickupEfficiency = 0.78;

  const rateByBuff: Partial<Record<BuffId, number>> = {};
  for (const b of state.bees) {
    const sp = BEE_SPECIES[b.speciesId];
    const cd = sp.abilityCooldown / (b.gifted ? 1.15 : 1);
    const pool = sp.tokenPool;
    for (const tok of pool) {
      if (tok in TOKEN_META && TOKEN_META[tok].durationSec > 0) {
        const buffId = tok as BuffId;
        rateByBuff[buffId] = (rateByBuff[buffId] ?? 0) + (1 / cd) / pool.length;
      }
    }
  }

  for (const [rawId, rate] of Object.entries(rateByBuff) as Array<[BuffId, number]>) {
    const meta = TOKEN_META[rawId as keyof typeof TOKEN_META];
    if (!meta || meta.durationSec <= 0) continue;
    const expectedStacks = Math.min(
      meta.maxStacks,
      Math.floor(rate * meta.durationSec * tokenPickupEfficiency + 0.35),
    );
    const stacksToApply = rawId === 'inspire' ? (expectedStacks > 0 ? 1 : 0) : expectedStacks;
    for (let i = 0; i < stacksToApply; i++) {
      buffs = applyBuffStack(buffs, rawId, nowSec + i * 0.01);
    }
  }

  // Keep slight royal/gifted haste stability at 0 if no haste producers
  if (gifted.uniqueGiftedSpeciesCount >= 12 && getActiveBuffStacks(buffs, 'inspire', nowSec) === 0) {
    buffs = applyBuffStack(buffs, 'inspire', nowSec);
  }
  return buffs;
}

export function estimateFieldEconomy(
  state: GameSaveState,
  field: FieldDef,
  steadyBuffs?: ActiveBuffs,
): FieldEconomyEstimate {
  const nowSec = 1000;
  const buffs = steadyBuffs ?? buildSteadyStateBuffs(state);
  const coeff = getGatherCoefficient(state);
  const tool = TOOLS.find((t) => t.id === state.toolId) ?? TOOLS[0];
  const sprinkler = state.sprinklerId
    ? SPRINKLERS.find((sp) => sp.id === state.sprinklerId) ?? null
    : null;
  const gifted = getGiftedBonuses(state.bees);
  const summary = getPlayerStatSummary(state, buffs, nowSec, field.id);
  const { critChance, critMultiplier } = getCritStats(buffs, state.bees, nowSec, state);
  const avgCritMult = 1 + critChance * (critMultiplier - 1);

  const hasteStacks = getActiveBuffStacks(buffs, 'haste', nowSec);
  const hasteSwingMult = 1 + hasteStacks * HASTE_PLAYER_SWING_PER_STACK;
  const hasteBeeMult = 1 + hasteStacks * HASTE_BEE_BONUS_PER_STACK;
  const royalSwarmMult = 1 + gifted.swarmGatherSpeedBonus;

  const avgColorBuff =
    field.colorWeights.white * summary.whiteMult +
    field.colorWeights.blue * summary.blueMult +
    field.colorWeights.red * summary.redMult;

  const avgLayers = field.requiredBees === 0 ? 2 : field.requiredBees <= 10 ? 3 : 4;
  const avgFlowerMaxPollen = Math.max(4, Math.round(9 * coeff * field.pollenMult * 1.49));
  const cellArea = (CHUNK_SIZE / FLOWERS_GRID) ** 2; // 1296 px²
  const availabilityFactor = sprinkler ? Math.min(0.95, 0.78 + sprinkler.regrowBoost * 0.06) : 0.78;
  const coveredFlowers = Math.max(1, (estimateToolAreaPx2(tool) / cellArea) * availabilityFactor);

  const swingPower = computeToolSwingPower(tool.power, coeff, field.pollenMult);
  let toolPassiveMult = 1.0;
  let toolDirectHoneyRatio = 0;
  if (tool.id === 'pulsar') toolPassiveMult = 1.12;
  else if (tool.id === 'electro_magnet') toolPassiveMult = 1.16;
  else if (tool.id === 'honey_dipper') toolDirectHoneyRatio = 0.12;
  else if (tool.id === 'bubble_wand') toolPassiveMult = 1 + 0.16 * field.colorWeights.blue;
  else if (tool.id === 'scythe') toolPassiveMult = 1 + 0.16 * field.colorWeights.red;
  else if (tool.id === 'porcelain_dipper') toolPassiveMult = 1.2;
  else if (tool.id === 'petal_wand') {
    toolPassiveMult = 1.14;
    toolDirectHoneyRatio = 0.08;
  } else if (tool.id === 'tide_popper') {
    toolPassiveMult = 1 + 0.3 * field.colorWeights.blue;
  } else if (tool.id === 'dark_scythe') {
    toolPassiveMult = 1 + 0.4 * field.colorWeights.red;
  } else if (tool.id === 'gummyballer') {
    toolPassiveMult = 1 + 0.22 * field.colorWeights.white;
    toolDirectHoneyRatio = 0.1;
  }

  const broken = Math.min(avgLayers, Math.max(1, tool.layerBreak ?? 1));
  const toolLayerCap = avgFlowerMaxPollen * (broken / avgLayers);
  const perFlowerYield = Math.min(
    toolLayerCap,
    swingPower * avgColorBuff * toolPassiveMult * avgCritMult,
  );
  const swingPeriod = Math.max(0.12, tool.cooldown / hasteSwingMult);
  const toolRawPerSec = (coveredFlowers * perFlowerYield) / swingPeriod;

  let beeRawPerSec = 0;
  let beeDirectHoneyPerSec = 0;
  const beeSingleLayerCap = avgFlowerMaxPollen / avgLayers;
  const beeTwoLayerCap = avgFlowerMaxPollen * Math.min(1, 2 / avgLayers);

  for (const owned of state.bees) {
    const sp = BEE_SPECIES[owned.speciesId];
    const beePower = getBeePowerMultiplier(owned, state);
    const beeSpeed = BEE_BASE_SPEED * sp.gatherSpeed * hasteBeeMult * royalSwarmMult;
    const harvestDur = 1.15 / (sp.gatherSpeed * hasteBeeMult * royalSwarmMult);
    const cycleSec = 115 / Math.max(80, beeSpeed) + harvestDur;

    const colorMatch =
      field.colorWeights.white * getBeeFlowerColorMultiplier(sp.color, 'white') +
      field.colorWeights.blue * getBeeFlowerColorMultiplier(sp.color, 'blue') +
      field.colorWeights.red * getBeeFlowerColorMultiplier(sp.color, 'red');

    if (sp.id === 'bomber' || sp.id === 'rascal') {
      const diveSec = 115 / Math.max(80, beeSpeed) + 0.32;
      const splashWant =
        sp.gatherAmount *
        0.68 *
        beePower *
        coeff *
        field.pollenMult *
        field.bomberMult *
        (1 + gifted.bombPollenBonus) *
        colorMatch *
        avgColorBuff;
      const splashTaken = 3.2 * Math.min(beeTwoLayerCap, splashWant);
      beeRawPerSec += splashTaken / diveSec;
    } else {
      const want =
        0.72 *
        sp.gatherAmount *
        beePower *
        coeff *
        field.pollenMult *
        colorMatch *
        avgColorBuff *
        avgCritMult;
      let taken = Math.min(beeSingleLayerCap, want);
      if (sp.id === 'shocked') {
        taken += (Math.min(beeTwoLayerCap, want * (0.75 + gifted.shockedChainBonus)) * 3) / 3;
      }
      beeRawPerSec += taken / cycleSec;
      if (sp.id === 'honey') {
        beeDirectHoneyPerSec += (taken * 0.2 * field.honeyMult) / cycleSec;
      }
    }

    // Bomb token contribution
    if (sp.tokenPool.includes('bomb')) {
      const tokenCd = sp.abilityCooldown / (owned.gifted ? 1.15 : 1);
      const bombBurst =
        3.5 *
        Math.min(
          beeTwoLayerCap,
          16 * beePower * coeff * field.pollenMult * field.bomberMult * (1 + gifted.bombPollenBonus) * avgColorBuff,
        );
      beeRawPerSec += (bombBurst * 0.8) / (tokenCd * sp.tokenPool.length);
    }
  }

  const sprinklerPollenPerSec = sprinkler
    ? sprinkler.powerPerSec * sprinkler.maxPlaced * avgColorBuff * field.pollenMult * 0.35
    : 0;

  const rawPollenPerSec = toolRawPerSec + beeRawPerSec + sprinklerPollenPerSec;
  const instantRatio =
    field.colorWeights.white * getInstantConversionRatio(state, 'white', buffs, nowSec, field.id) +
    field.colorWeights.blue * getInstantConversionRatio(state, 'blue', buffs, nowSec, field.id) +
    field.colorWeights.red * getInstantConversionRatio(state, 'red', buffs, nowSec, field.id);

  const convMult = getConversionMultiplier(state, buffs, nowSec);
  const backpackFillRate = Math.max(0.5, rawPollenPerSec * (1 - instantRatio));
  const backpackCap = getBackpackCapacity(state, buffs, nowSec);
  const fillTimeSec = backpackCap / backpackFillRate;

  const fieldDist = Math.hypot(field.cx - HIVE_PLAZA.padX, field.cy - HIVE_PLAZA.padY);
  const playerSpeed = PLAYER_BASE_SPEED * summary.speedMult;
  const travelTimeSec = (2 * fieldDist) / Math.max(60, playerSpeed);

  const convertRate = getConvertRatePerSec(state, buffs, nowSec);
  const convertTimeSec = backpackCap / Math.max(1, convertRate);

  const cycleTimeSec = fillTimeSec + travelTimeSec + convertTimeSec;
  const directHoneyPerSec =
    toolRawPerSec * toolDirectHoneyRatio * field.honeyMult +
    beeDirectHoneyPerSec +
    rawPollenPerSec * instantRatio * convMult;
  const cycleHoney = backpackCap * convMult + directHoneyPerSec * fillTimeSec;
  const effectiveHps = cycleHoney / cycleTimeSec;

  return {
    field,
    effectiveHps,
    rawPollenPerSec,
    toolPollenPerSec: toolRawPerSec,
    beePollenPerSec: beeRawPerSec,
    sprinklerPollenPerSec,
    backpackCap,
    fillTimeSec,
    travelTimeSec,
    convertTimeSec,
    cycleTimeSec,
    cycleHoney,
    avgColorBuff,
  };
}

function getBestFieldEconomy(state: GameSaveState): FieldEconomyEstimate {
  const unlocked = FIELDS.filter((f) => isFieldUnlocked(state, f));
  const buffs = buildSteadyStateBuffs(state);
  let best = estimateFieldEconomy(state, unlocked[0], buffs);
  for (let i = 1; i < unlocked.length; i++) {
    const est = estimateFieldEconomy(state, unlocked[i], buffs);
    if (est.effectiveHps > best.effectiveHps) {
      best = est;
    }
  }
  return best;
}

interface CandidateAction {
  id: string;
  label: string;
  cost: number;
  apply: (state: GameSaveState) => GameSaveState;
  gatePriority?: boolean;
}

function buildCandidates(state: GameSaveState, rng: () => number): CandidateAction[] {
  const list: CandidateAction[] = [];

  // 1. Next Backpack (or any unowned higher capacity backpack)
  const curBpCap = BACKPACKS.find((b) => b.id === state.backpackId)?.capacity ?? 0;
  for (const bp of BACKPACKS) {
    if (!state.unlockedBackpacks.includes(bp.id) && bp.capacity > curBpCap) {
      list.push({
        id: `bp:${bp.id}`,
        label: `Рюкзак: ${bp.name}`,
        cost: bp.cost,
        apply: (s) => buyOrEquipBackpack(s, bp.id).state,
      });
      break;
    }
  }

  // 2. Next Tools (evaluate up to 3 cheapest unowned higher-power tools to handle red/blue branches)
  const curToolPower = TOOLS.find((t) => t.id === state.toolId)?.power ?? 0;
  const nextTools = TOOLS.filter(
    (t) => !state.unlockedTools.includes(t.id) && t.power > curToolPower,
  ).slice(0, 3);
  for (const tool of nextTools) {
    list.push({
      id: `tool:${tool.id}`,
      label: `Инструмент: ${tool.name}`,
      cost: tool.cost,
      apply: (s) => buyOrEquipTool(s, tool.id).state,
    });
  }

  // 3. Next Sprinkler
  const curSpIdx = state.sprinklerId
    ? SPRINKLERS.findIndex((sp) => sp.id === state.sprinklerId)
    : -1;
  const nextSp = SPRINKLERS[curSpIdx + 1];
  if (nextSp && !state.unlockedSprinklers.includes(nextSp.id)) {
    list.push({
      id: `sprinkler:${nextSp.id}`,
      label: `Спринклер: ${nextSp.name}`,
      cost: nextSp.cost,
      apply: (s) => buyOrEquipSprinkler(s, nextSp.id).state,
    });
  }

  // 4. Equipment: Masks, Boots, Belts, Guards (check cheapest unowned stronger option in each slot)
  for (const mask of MASKS) {
    if (!state.unlockedMasks.includes(mask.id)) {
      list.push({
        id: `mask:${mask.id}`,
        label: `Маска: ${mask.name}`,
        cost: mask.cost,
        apply: (s) => buyOrEquipMask(s, mask.id).state,
      });
    }
  }
  for (const boots of BOOTS) {
    if (!state.unlockedBoots.includes(boots.id)) {
      list.push({
        id: `boots:${boots.id}`,
        label: `Ботинки: ${boots.name}`,
        cost: boots.cost,
        apply: (s) => buyOrEquipBoots(s, boots.id).state,
      });
      break;
    }
  }
  for (const belt of BELTS) {
    if (!state.unlockedBelts.includes(belt.id)) {
      list.push({
        id: `belt:${belt.id}`,
        label: `Пояс: ${belt.name}`,
        cost: belt.cost,
        apply: (s) => buyOrEquipBelt(s, belt.id).state,
      });
      break;
    }
  }
  for (const guard of GUARDS) {
    if (!(state.unlockedGuards ?? []).includes(guard.id)) {
      list.push({
        id: `guard:${guard.id}`,
        label: `Наплечник: ${guard.name}`,
        cost: guard.cost,
        apply: (s) => buyOrEquipGuard(s, guard.id).state,
      });
    }
  }

  // 5. Hive Slot + Egg (add bee!)
  if (state.bees.length < MAX_HIVE_SLOTS) {
    const needSlot = state.bees.length >= state.hiveSlots;
    const slotCost = needSlot ? getHiveSlotCost(state.hiveSlots) : 0;
    const eggChoices: EggId[] = ['basic_egg', 'silver_egg', 'gold_egg'];
    for (const eggId of eggChoices) {
      const eggCost = getEggPrice(state, eggId);
      const totalCost = slotCost + eggCost;
      const nextGate = FIELD_GATES.find((g) => g > state.bees.length);
      const isNearGate = nextGate !== undefined && nextGate - state.bees.length <= 5;
      const r1 = rng();
      const r2 = rng();
      const r3 = rng();
      list.push({
        id: `bee:${eggId}`,
        label: `Пчела #${state.bees.length + 1} (${eggId === 'basic_egg' ? 'обычн.' : eggId === 'silver_egg' ? 'серебр.' : 'золот.'})`,
        cost: totalCost,
        gatePriority: isNearGate,
        apply: (s) => {
          let cur = s;
          if (cur.bees.length >= cur.hiveSlots) {
            cur = buyHiveSlot(cur).state;
          }
          return buyAndHatchEgg(cur, eggId, undefined, r1, r2, r3, 1000).state;
        },
      });
    }
  }

  // 6. Upgrade lowest-level bee with treats (50 / 250 / 4x250 packs from catalog)
  const lowestBee = state.bees.reduce(
    (min, b) => (b.level < min.level ? b : min),
    state.bees[0],
  );
  if (lowestBee && lowestBee.level < MAX_BEE_LEVEL) {
    const treatAmount = state.bees.length >= 30 ? 1000 : state.bees.length >= 12 ? 250 : 50;
    const treatCost = treatAmount * 10;
    list.push({
      id: `treat:${lowestBee.uid}`,
      label: `Угостить пчелу (ур. ${lowestBee.level})`,
      cost: treatCost,
      apply: (s) => {
        const bought = buyTreatsPack(s, treatAmount, treatCost);
        if (!bought.ok) return s;
        return feedBeeTreats(bought.state, lowestBee.uid, treatAmount).state;
      },
    });
  }

  // 7. Reusable plastic planter for steady nectar
  if (
    state.bees.length >= 4 &&
    !isPlanterPlanted(state, 'plastic') &&
    (state.inventory.planter_plastic ?? 0) === 0
  ) {
    const def = PLANTER_BY_ID.plastic;
    list.push({
      id: 'planter:plastic',
      label: `Плантатор: ${def.name}`,
      cost: def.costHoney,
      apply: (s) => {
        const b = buyPlanter(s, 'plastic');
        if (!b.ok) return s;
        return plantPlanter(b.state, 'plastic', 'blue_flower', 1000).state;
      },
    });
  }

  return list;
}

export interface SimulationResult {
  seed: number;
  totalSimSec: number;
  finalState: GameSaveState;
  finalEstimate: FieldEconomyEstimate;
  milestones: MilestoneRecord[];
  steps: SimStepMetrics[];
  maxWaitSec: number;
  maxWaitAction: string;
}

export function runEconomySimulation(options?: {
  seed?: number;
  maxSimSec?: number;
}): SimulationResult {
  const seed = options?.seed ?? 20260401;
  const maxSimSec = options?.maxSimSec ?? 180 * 60; // 3 hours default horizon
  const rng = createMulberry32(seed);

  let state = createInitialSaveState(1_000_000);
  let tSec = 0;
  let simMs = 1_000_000;

  const milestones: MilestoneRecord[] = [];
  const seenMilestones = new Set<string>();
  const steps: SimStepMetrics[] = [];
  let maxWaitSec = 0;
  let maxWaitAction = '';

  const recordMilestone = (id: string, label: string, est: FieldEconomyEstimate) => {
    if (seenMilestones.has(id)) return;
    seenMilestones.add(id);
    milestones.push({
      id,
      label,
      timeSec: tSec,
      bees: state.bees.length,
      totalHoney: Math.round(state.stats.totalHoney),
      hps: Math.round(est.effectiveHps * 10) / 10,
      field: est.field.shortName,
      tool: TOOLS.find((t) => t.id === state.toolId)?.name ?? state.toolId,
      backpack: BACKPACKS.find((b) => b.id === state.backpackId)?.name ?? state.backpackId,
    });
  };

  const checkMilestones = (est: FieldEconomyEstimate) => {
    for (const gate of FIELD_GATES) {
      if (state.bees.length >= gate) {
        recordMilestone(`bees_${gate}`, `${gate} пчёл (ворота)`, est);
      }
    }
    if (state.bees.length >= 50) recordMilestone('bees_50', '50 пчёл', est);

    for (const bpId of [
      'jar',
      'backpack',
      'canister',
      'mega_jug',
      'compressor',
      'elite_barrel',
      'port_o_hive',
      'porcelain_port_o_hive',
      'coconut_canister',
    ] as const) {
      if (state.unlockedBackpacks.includes(bpId)) {
        const name = BACKPACKS.find((b) => b.id === bpId)?.name ?? bpId;
        recordMilestone(`bp_${bpId}`, `Рюкзак: ${name}`, est);
      }
    }

    for (const toolId of [
      'rake',
      'clippers',
      'pulsar',
      'honey_dipper',
      'porcelain_dipper',
      'petal_wand',
      'tide_popper',
      'dark_scythe',
      'gummyballer',
    ] as const) {
      if (state.unlockedTools.includes(toolId)) {
        const name = TOOLS.find((t) => t.id === toolId)?.name ?? toolId;
        recordMilestone(`tool_${toolId}`, `Инстр.: ${name}`, est);
      }
    }

    for (const maskId of ['honey_mask', 'gummy_mask', 'demon_mask', 'diamond_mask'] as const) {
      if (state.unlockedMasks.includes(maskId)) {
        const name = MASKS.find((m) => m.id === maskId)?.name ?? maskId;
        recordMilestone(`mask_${maskId}`, `Маска: ${name}`, est);
      }
    }
  };

  const autoClaimProgress = () => {
    state = syncUnlockedBadges(state);
    for (const view of getBadgeViews(state)) {
      let guard = 0;
      while (view.claimableCount > guard && guard < 10) {
        const res = claimBadgeReward(state, view.badge.id);
        if (!res.ok) break;
        state = res.state;
        guard++;
      }
    }
    for (const ms of getMetaMilestoneViews(state)) {
      if (ms.reached && !ms.claimed) {
        state = claimMetaMilestone(state, ms.def.id).state;
      }
    }
  };

  let curEst = getBestFieldEconomy(state);
  checkMilestones(curEst);

  for (let iter = 0; iter < 1000 && tSec < maxSimSec; iter++) {
    curEst = getBestFieldEconomy(state);
    const curHps = Math.max(1, curEst.effectiveHps);

    // Choose optimal next purchase by adjusted payback + wait time
    const candidates = buildCandidates(state, rng);
    if (candidates.length === 0) break;

    let bestCandidate: CandidateAction | null = null;
    let bestScore = Infinity;

    for (const cand of candidates) {
      const waitSec = Math.max(0, cand.cost - state.honey) / curHps;
      // Ignore items requiring > 45 minutes of waiting at current HPS
      if (waitSec > 2700 && candidates.length > 1) continue;

      const simState = cand.apply({ ...state, honey: Math.max(state.honey, cand.cost) });
      const nextEst = getBestFieldEconomy(simState);
      const deltaHps = Math.max(0.05, nextEst.effectiveHps - curEst.effectiveHps);

      // Gate unlock bonus: reaching next bee gate multiplies available field pollenMult
      const gateWeight = cand.gatePriority ? 0.65 : 1.0;
      const paybackSec = cand.cost / deltaHps;
      const score = (waitSec * 1.15 + paybackSec * 0.55) * gateWeight;

      if (score < bestScore) {
        bestScore = score;
        bestCandidate = cand;
      }
    }

    if (!bestCandidate) {
      // Fallback: pick cheapest affordable/waitable upgrade
      candidates.sort((a, b) => a.cost - b.cost);
      bestCandidate = candidates[0];
    }

    const addStatsPollen = (amount: number, field: FieldDef) => ({
      white: (state.stats.pollenByColor?.white ?? 0) + amount * field.colorWeights.white,
      blue: (state.stats.pollenByColor?.blue ?? 0) + amount * field.colorWeights.blue,
      red: (state.stats.pollenByColor?.red ?? 0) + amount * field.colorWeights.red,
    });

    const waitSec = Math.max(0, bestCandidate.cost - state.honey) / curHps;
    if (tSec + waitSec > maxSimSec) {
      const rem = maxSimSec - tSec;
      const gained = Math.round(rem * curHps);
      const pollenEarned = Math.round(rem * curEst.rawPollenPerSec);
      state = {
        ...state,
        honey: state.honey + gained,
        stats: {
          ...state.stats,
          totalHoney: state.stats.totalHoney + gained,
          convertedHoney: (state.stats.convertedHoney ?? 0) + gained,
          totalPollen: state.stats.totalPollen + pollenEarned,
          pollenByColor: addStatsPollen(pollenEarned, curEst.field),
        },
      };
      tSec = maxSimSec;
      break;
    }

    if (waitSec > maxWaitSec) {
      maxWaitSec = waitSec;
      maxWaitAction = bestCandidate.label;
    }

    // Advance simulation time to afford bestCandidate
    if (waitSec > 0) {
      const honeyEarned = bestCandidate.cost - state.honey;
      const pollenEarned = Math.round(waitSec * curEst.rawPollenPerSec);
      state = {
        ...state,
        honey: state.honey + honeyEarned,
        stats: {
          ...state.stats,
          totalHoney: state.stats.totalHoney + honeyEarned,
          convertedHoney: (state.stats.convertedHoney ?? 0) + honeyEarned,
          totalPollen: state.stats.totalPollen + pollenEarned,
          pollenByColor: addStatsPollen(pollenEarned, curEst.field),
        },
      };
      state = decayNectars(state, waitSec);
      state = advancePlanters(state, waitSec);
      for (const p of state.planters ?? []) {
        if (p.progressSec >= p.durationSec) {
          const harv = harvestPlanter(state, p.slot, rng());
          if (harv.ok) {
            state = plantPlanter(harv.state, p.planterId as PlanterId, curEst.field.id, simMs).state;
          }
        }
      }
      tSec += waitSec;
      simMs += Math.round(waitSec * 1000);
    }

    // Execute upgrade
    state = bestCandidate.apply(state);
    autoClaimProgress();
    const afterEst = getBestFieldEconomy(state);
    checkMilestones(afterEst);

    steps.push({
      tSec,
      action: bestCandidate.label,
      cost: bestCandidate.cost,
      bees: state.bees.length,
      hps: afterEst.effectiveHps,
      field: afterEst.field.shortName,
      convertShare: afterEst.convertTimeSec / afterEst.cycleTimeSec,
      travelShare: afterEst.travelTimeSec / afterEst.cycleTimeSec,
      toolShare: afterEst.toolPollenPerSec / Math.max(1, afterEst.rawPollenPerSec),
    });

    // Stop early once 35 bees AND top-tier backpack & tool are reached
    if (
      state.bees.length >= 35 &&
      state.unlockedBackpacks.includes('coconut_canister') &&
      state.unlockedTools.includes('gummyballer')
    ) {
      break;
    }
  }

  return {
    seed,
    totalSimSec: tSec,
    finalState: state,
    finalEstimate: getBestFieldEconomy(state),
    milestones,
    steps,
    maxWaitSec,
    maxWaitAction,
  };
}

function fmtTime(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = Math.round(sec % 60);
  return `${mins}м ${String(rem).padStart(2, '0')}с`;
}

function fmtNum(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return `${Math.round(n)}`;
}

// Run when executed directly via CLI
const isCli =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv.some((arg) => arg.endsWith('sim.ts'));

if (isCli) {
  let seed = 20260401;
  let maxMin = 180;
  let trace = false;
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith('--seed=')) seed = Number(arg.slice(7)) || seed;
    if (arg.startsWith('--max-min=')) maxMin = Number(arg.slice(10)) || maxMin;
    if (arg === '--trace') trace = true;
  }

  const res = runEconomySimulation({ seed, maxSimSec: maxMin * 60 });
  console.log(`\n=== Симуляция экономики «Рой и Мёд» (seed=${res.seed}, горизонт=${maxMin} мин) ===`);
  console.log(
    `Итог за ${fmtTime(res.totalSimSec)}: ${res.finalState.bees.length} пчёл, ${fmtNum(res.finalEstimate.effectiveHps)} мёда/с, поле «${res.finalEstimate.field.shortName}»`,
  );
  console.log(
    `Макс. ожидание между покупками: ${fmtTime(res.maxWaitSec)} (${res.maxWaitAction || '—'})`,
  );
  console.log('\n--- Вехи прогрессии ---');
  console.log(
    'Время      | Веха                       | Пчёл | Мёд/с     | Поле          | Инструмент / Рюкзак',
  );
  console.log(
    '-----------+----------------------------+------+-----------+---------------+----------------------------------------',
  );
  for (const m of res.milestones) {
    console.log(
      `${fmtTime(m.timeSec).padEnd(10)} | ${m.label.padEnd(26)} | ${String(m.bees).padStart(4)} | ${fmtNum(m.hps).padStart(9)} | ${m.field.padEnd(13)} | ${m.tool} / ${m.backpack}`,
    );
  }

  if (res.steps.length > 0) {
    const avgConv =
      res.steps.reduce((sum, s) => sum + s.convertShare, 0) / res.steps.length;
    const avgTravel =
      res.steps.reduce((sum, s) => sum + s.travelShare, 0) / res.steps.length;
    const avgTool =
      res.steps.reduce((sum, s) => sum + s.toolShare, 0) / res.steps.length;
    console.log('\n--- Диагностика цикла ---');
    console.log(
      `Средняя доля времени в цикле: конвертация ${(avgConv * 100).toFixed(1)}%, дорога ${(avgTravel * 100).toFixed(1)}%, сбор ${(100 - (avgConv + avgTravel) * 100).toFixed(1)}%`,
    );
    console.log(`Средняя доля инструмента в сборе пыльцы: ${(avgTool * 100).toFixed(1)}% (рой ${(100 - avgTool * 100).toFixed(1)}%)`);
  }

  if (trace) {
    console.log('\n--- Первые 40 покупок ---');
    for (const s of res.steps.slice(0, 40)) {
      console.log(
        `${fmtTime(s.tSec).padEnd(9)} | ${s.action.padEnd(32)} | цена ${fmtNum(s.cost).padStart(8)} | ${fmtNum(s.hps).padStart(8)}/с`,
      );
    }
  }
}
