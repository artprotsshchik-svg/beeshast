import {
  BEE_SPECIES,
  BEEQUIP_BY_ID,
  BEEQUIP_ROLL_POOL,
  BEEQUIP_STAT_LABEL,
  BEEQUIP_WAX_LEVEL_SCALE,
  MAX_BEEQUIP_LEVEL,
  MAX_BEEQUIP_STORAGE,
  UNIFIED_ITEM_DEFS,
  WAX_OFFER_BY_ID,
} from '../catalog';
import type {
  BeequipDef,
  BeequipId,
  BeequipSaveEntry,
  BeequipStatKey,
  BeequipStatRoll,
  GameSaveState,
  OwnedBee,
  WaxItemId,
} from '../types';
import { addInventoryItem, consumeInventoryItem } from './items';

export function getBeequipScale(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_BEEQUIP_LEVEL, Math.floor(level || 1)));
  return 1 + (clamped - 1) * BEEQUIP_WAX_LEVEL_SCALE;
}

export function generateBeequipRolls(
  def: BeequipDef,
  rngSeed = Math.random(),
): BeequipStatRoll[] {
  let seed = Math.max(0.0001, Math.min(0.9999, rngSeed));
  const nextRand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const rollCount = 1 + (Math.floor(rngSeed * 5) % 5); // 1–5 случайных характеристик
  const used = new Set<BeequipStatKey>();
  const rolls: BeequipStatRoll[] = [];
  const pool = [...BEEQUIP_ROLL_POOL];

  for (let i = 0; i < rollCount && used.size < pool.length; i++) {
    let pickIdx = Math.floor(nextRand() * pool.length);
    // Slight affinity toward matching color bonuses
    if (i === 0 && def.requiredColor) {
      const colorKey: BeequipStatKey =
        def.requiredColor === 'red'
          ? 'redPollenBonus'
          : def.requiredColor === 'blue'
            ? 'bluePollenBonus'
            : 'whitePollenBonus';
      const affinityIdx = pool.findIndex((p) => p.key === colorKey);
      if (affinityIdx >= 0 && nextRand() < 0.65) {
        pickIdx = affinityIdx;
      }
    }
    let guard = 0;
    while (used.has(pool[pickIdx].key) && guard < pool.length) {
      pickIdx = (pickIdx + 1) % pool.length;
      guard++;
    }
    const spec = pool[pickIdx];
    used.add(spec.key);
    const val = Math.round((spec.min + nextRand() * (spec.max - spec.min)) * 100) / 100;
    rolls.push({ key: spec.key, value: Math.max(0.01, val) });
  }
  return rolls;
}

export function buyBeequip(
  state: GameSaveState,
  beequipId: BeequipId,
  nowMs = Date.now(),
  rng = Math.random(),
): {
  ok: boolean;
  state: GameSaveState;
  entry?: BeequipSaveEntry;
  reason?: 'invalid' | 'no_honey' | 'storage_full';
} {
  const def = BEEQUIP_BY_ID[beequipId];
  if (!def) return { ok: false, state, reason: 'invalid' };
  const existing = state.beequips ?? [];
  if (existing.length >= MAX_BEEQUIP_STORAGE) {
    return { ok: false, state, reason: 'storage_full' };
  }
  if (state.honey < def.costHoney) return { ok: false, state, reason: 'no_honey' };

  const entry: BeequipSaveEntry = {
    uid: `bq-${Math.floor(nowMs)}-${Math.floor(rng * 100000)}-${existing.length + 1}`,
    beequipId,
    equippedBeeUid: null,
    level: 1,
    rolls: generateBeequipRolls(def, rng),
  };

  return {
    ok: true,
    entry,
    state: {
      ...state,
      honey: state.honey - def.costHoney,
      beequips: [...existing, entry],
      stats: {
        ...state.stats,
        upgradesBought: (state.stats.upgradesBought ?? 0) + 1,
      },
    },
  };
}

export function buyWaxItem(
  state: GameSaveState,
  waxId: WaxItemId,
  amount = 1,
): {
  ok: boolean;
  state: GameSaveState;
  reason?: 'invalid' | 'no_currency';
} {
  const cleanAmt = Math.max(1, Math.floor(amount));
  const offer = WAX_OFFER_BY_ID[waxId];
  if (!offer) return { ok: false, state, reason: 'invalid' };

  const honeyNeed = (offer.honeyCost ?? 0) * cleanAmt;
  const ticketsNeed = (offer.ticketCost ?? 0) * cleanAmt;
  if (state.honey < honeyNeed || (state.tickets ?? 0) < ticketsNeed) {
    return { ok: false, state, reason: 'no_currency' };
  }

  let next: GameSaveState = {
    ...state,
    honey: state.honey - honeyNeed,
    tickets: (state.tickets ?? 0) - ticketsNeed,
  };
  next = addInventoryItem(next, waxId, cleanAmt);
  return { ok: true, state: next };
}

export function canEquipBeequipOnBee(
  beequipId: string,
  bee: OwnedBee,
): { ok: boolean; reason?: 'invalid' | 'need_level' | 'wrong_color' } {
  const def = BEEQUIP_BY_ID[beequipId as BeequipId];
  if (!def) return { ok: false, reason: 'invalid' };
  if (bee.level < def.minBeeLevel) {
    return { ok: false, reason: 'need_level' };
  }
  if (def.requiredColor) {
    const sp = BEE_SPECIES[bee.speciesId];
    if (!sp) return { ok: false, reason: 'invalid' };
    if (def.requiredColor === 'white') {
      if (sp.color !== 'white' && sp.color !== 'neutral') {
        return { ok: false, reason: 'wrong_color' };
      }
    } else if (sp.color !== def.requiredColor) {
      return { ok: false, reason: 'wrong_color' };
    }
  }
  return { ok: true };
}

export function equipBeequip(
  state: GameSaveState,
  beequipUid: string,
  beeUid: string,
): {
  ok: boolean;
  state: GameSaveState;
  reason?: 'not_found' | 'bee_not_found' | 'need_level' | 'wrong_color';
} {
  const list = state.beequips ?? [];
  const target = list.find((e) => e.uid === beequipUid);
  if (!target) return { ok: false, state, reason: 'not_found' };

  const bee = state.bees.find((b) => b.uid === beeUid);
  if (!bee) return { ok: false, state, reason: 'bee_not_found' };

  const compat = canEquipBeequipOnBee(target.beequipId, bee);
  if (!compat.ok) {
    return {
      ok: false,
      state,
      reason: compat.reason === 'need_level' ? 'need_level' : 'wrong_color',
    };
  }

  const nextList = list.map((e) => {
    if (e.uid === beequipUid) {
      return { ...e, equippedBeeUid: beeUid };
    }
    if (e.equippedBeeUid === beeUid) {
      return { ...e, equippedBeeUid: null };
    }
    return e;
  });

  return {
    ok: true,
    state: {
      ...state,
      beequips: nextList,
    },
  };
}

export function unequipBeequip(
  state: GameSaveState,
  beequipUid: string,
): { ok: boolean; state: GameSaveState } {
  const list = state.beequips ?? [];
  const target = list.find((e) => e.uid === beequipUid);
  if (!target || !target.equippedBeeUid) return { ok: false, state };

  return {
    ok: true,
    state: {
      ...state,
      beequips: list.map((e) =>
        e.uid === beequipUid ? { ...e, equippedBeeUid: null } : e,
      ),
    },
  };
}

export interface WaxApplyResult {
  ok: boolean;
  state: GameSaveState;
  upgraded: boolean;
  reset: boolean;
  oldLevel: number;
  newLevel: number;
  refundedSoftWax: number;
  message: string;
  reason?: 'not_found' | 'no_wax' | 'max_level' | 'already_base';
}

export function applyWaxToBeequip(
  state: GameSaveState,
  beequipUid: string,
  waxId: WaxItemId,
  rng = Math.random(),
  bonusRng = Math.random(),
): WaxApplyResult {
  const list = state.beequips ?? [];
  const target = list.find((e) => e.uid === beequipUid);
  if (!target) {
    return {
      ok: false,
      state,
      upgraded: false,
      reset: false,
      oldLevel: 1,
      newLevel: 1,
      refundedSoftWax: 0,
      message: 'Биквип не найден.',
      reason: 'not_found',
    };
  }

  const def = BEEQUIP_BY_ID[target.beequipId as BeequipId];
  const waxName = UNIFIED_ITEM_DEFS[waxId]?.name ?? waxId;
  const oldLevel = Math.max(1, Math.min(MAX_BEEQUIP_LEVEL, target.level));

  if (waxId === 'turpentine') {
    if (oldLevel <= 1) {
      return {
        ok: false,
        state,
        upgraded: false,
        reset: false,
        oldLevel,
        newLevel: oldLevel,
        refundedSoftWax: 0,
        message: 'Биквип уже на базовом Ур. 1.',
        reason: 'already_base',
      };
    }
    const consumed = consumeInventoryItem(state, 'turpentine', 1);
    if (!consumed.ok) {
      return {
        ok: false,
        state,
        upgraded: false,
        reset: false,
        oldLevel,
        newLevel: oldLevel,
        refundedSoftWax: 0,
        message: `Нужен ${waxName}.`,
        reason: 'no_wax',
      };
    }
    const refunded = oldLevel - 1;
    let next = addInventoryItem(consumed.state, 'soft_wax', refunded);
    next = {
      ...next,
      beequips: (next.beequips ?? []).map((e) =>
        e.uid === beequipUid ? { ...e, level: 1 } : e,
      ),
    };
    return {
      ok: true,
      state: next,
      upgraded: false,
      reset: true,
      oldLevel,
      newLevel: 1,
      refundedSoftWax: refunded,
      message: `${def?.name ?? 'Биквип'} очищен до Ур. 1 (+${refunded} Мягк. воска)!`,
    };
  }

  if (oldLevel >= MAX_BEEQUIP_LEVEL && waxId !== 'swirled_wax') {
    return {
      ok: false,
      state,
      upgraded: false,
      reset: false,
      oldLevel,
      newLevel: oldLevel,
      refundedSoftWax: 0,
      message: `${def?.name ?? 'Биквип'} уже максимального Ур. ${MAX_BEEQUIP_LEVEL}!`,
      reason: 'max_level',
    };
  }

  const consumed = consumeInventoryItem(state, waxId, 1);
  if (!consumed.ok) {
    return {
      ok: false,
      state,
      upgraded: false,
      reset: false,
      oldLevel,
      newLevel: oldLevel,
      refundedSoftWax: 0,
      message: `Недостаточно: ${waxName}.`,
      reason: 'no_wax',
    };
  }

  let newLevel = oldLevel;
  let upgraded = false;
  let reset = false;
  let nextRolls = target.rolls;
  let message = '';

  if (waxId === 'soft_wax') {
    newLevel = Math.min(MAX_BEEQUIP_LEVEL, oldLevel + 1);
    upgraded = newLevel > oldLevel;
    message = `${def?.name ?? 'Биквип'}: Мягкий воск → Ур. ${newLevel}!`;
  } else if (waxId === 'hard_wax') {
    if (rng < 0.75) {
      const jump = bonusRng < 0.25 ? 2 : 1;
      newLevel = Math.min(MAX_BEEQUIP_LEVEL, oldLevel + jump);
      upgraded = newLevel > oldLevel;
      message = `${def?.name ?? 'Биквип'}: Твёрдый воск сработал (+${newLevel - oldLevel} → Ур. ${newLevel})!`;
    } else {
      message = `${def?.name ?? 'Биквип'}: Твёрдый воск не сработал (Ур. ${oldLevel}).`;
    }
  } else if (waxId === 'swirled_wax') {
    const jump = bonusRng < 0.4 ? 2 : 1;
    newLevel = Math.min(MAX_BEEQUIP_LEVEL, oldLevel + jump);
    upgraded = newLevel > oldLevel;
    if (def) {
      nextRolls = generateBeequipRolls(def, (rng * 0.67 + bonusRng * 0.33 + 0.13) % 1);
    }
    message = `${def?.name ?? 'Биквип'}: Витой воск перероллил статы → Ур. ${newLevel}!`;
  } else if (waxId === 'caustic_wax') {
    if (rng < 0.5) {
      newLevel = Math.min(MAX_BEEQUIP_LEVEL, oldLevel + 2);
      upgraded = newLevel > oldLevel;
      message = `${def?.name ?? 'Биквип'}: Едкий воск удался! Сразу Ур. ${newLevel}!`;
    } else {
      newLevel = 1;
      reset = true;
      message = `${def?.name ?? 'Биквип'}: Едкий воск сжёг покрытие — сброс до Ур. 1.`;
    }
  }

  const nextState: GameSaveState = {
    ...consumed.state,
    beequips: (consumed.state.beequips ?? []).map((e) =>
      e.uid === beequipUid
        ? { ...e, level: newLevel, ...(nextRolls ? { rolls: nextRolls } : {}) }
        : e,
    ),
  };

  return {
    ok: true,
    state: nextState,
    upgraded,
    reset,
    oldLevel,
    newLevel,
    refundedSoftWax: 0,
    message,
  };
}

export function getEquippedBeequipForBee(
  state: GameSaveState | undefined,
  beeUid: string,
): BeequipSaveEntry | undefined {
  if (!state?.beequips) return undefined;
  return state.beequips.find((e) => e.equippedBeeUid === beeUid);
}

export function getBeeBeequipMultipliers(
  state: GameSaveState | undefined,
  beeUid: string,
): {
  gatherMult: number;
  convertMult: number;
  attackMult: number;
  speedMult: number;
  abilityMult: number;
} {
  const entry = getEquippedBeequipForBee(state, beeUid);
  if (!entry) {
    return {
      gatherMult: 1,
      convertMult: 1,
      attackMult: 1,
      speedMult: 1,
      abilityMult: 1,
    };
  }
  const def = BEEQUIP_BY_ID[entry.beequipId as BeequipId];
  if (!def) {
    return {
      gatherMult: 1,
      convertMult: 1,
      attackMult: 1,
      speedMult: 1,
      abilityMult: 1,
    };
  }
  const scale = getBeequipScale(entry.level);
  let gatherBonus = def.beeGatherBonus ?? 0;
  let convertBonus = def.beeConvertBonus ?? 0;
  let attackBonus = def.beeAttackBonus ?? 0;
  let speedBonus = def.beeSpeedBonus ?? 0;
  let abilityBonus = def.beeAbilityBonus ?? 0;
  for (const r of entry.rolls ?? []) {
    if (r.key === 'beeGatherBonus') gatherBonus += r.value;
    else if (r.key === 'beeConvertBonus') convertBonus += r.value;
    else if (r.key === 'beeAttackBonus') attackBonus += r.value;
    else if (r.key === 'beeSpeedBonus') speedBonus += r.value;
    else if (r.key === 'beeAbilityBonus') abilityBonus += r.value;
  }
  return {
    gatherMult: 1 + gatherBonus * scale,
    convertMult: 1 + convertBonus * scale,
    attackMult: 1 + attackBonus * scale,
    speedMult: 1 + speedBonus * scale,
    abilityMult: 1 + abilityBonus * scale,
  };
}

export interface BeequipHiveBonuses {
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
  equippedCount: number;
}

export function getBeequipHiveBonuses(
  state: GameSaveState | undefined,
): BeequipHiveBonuses {
  const out: BeequipHiveBonuses = {
    capacityBonus: 0,
    pollenBonus: 0,
    whitePollenBonus: 0,
    bluePollenBonus: 0,
    redPollenBonus: 0,
    convertBonus: 0,
    speedBonus: 0,
    attackBonus: 0,
    defenseBonus: 0,
    critChanceBonus: 0,
    critPowerBonus: 0,
    equippedCount: 0,
  };
  if (!state?.beequips || state.beequips.length === 0) return out;

  const beeUidSet = new Set(state.bees.map((b) => b.uid));
  for (const entry of state.beequips) {
    if (!entry.equippedBeeUid || !beeUidSet.has(entry.equippedBeeUid)) continue;
    const def = BEEQUIP_BY_ID[entry.beequipId as BeequipId];
    if (!def) continue;
    const scale = getBeequipScale(entry.level);
    out.equippedCount += 1;
    out.capacityBonus += (def.capacityBonus ?? 0) * scale;
    out.pollenBonus += (def.pollenBonus ?? 0) * scale;
    out.whitePollenBonus += (def.whitePollenBonus ?? 0) * scale;
    out.bluePollenBonus += (def.bluePollenBonus ?? 0) * scale;
    out.redPollenBonus += (def.redPollenBonus ?? 0) * scale;
    out.convertBonus += (def.convertBonus ?? 0) * scale;
    out.speedBonus += (def.speedBonus ?? 0) * scale;
    out.attackBonus += (def.attackBonus ?? 0) * scale;
    out.defenseBonus += (def.defenseBonus ?? 0) * scale;
    out.critChanceBonus += (def.critChanceBonus ?? 0) * scale;
    out.critPowerBonus += (def.critPowerBonus ?? 0) * scale;

    for (const roll of entry.rolls ?? []) {
      const v = roll.value * scale;
      if (roll.key === 'capacityBonus') out.capacityBonus += v;
      else if (roll.key === 'pollenBonus') out.pollenBonus += v;
      else if (roll.key === 'whitePollenBonus') out.whitePollenBonus += v;
      else if (roll.key === 'bluePollenBonus') out.bluePollenBonus += v;
      else if (roll.key === 'redPollenBonus') out.redPollenBonus += v;
      else if (roll.key === 'convertBonus') out.convertBonus += v;
      else if (roll.key === 'speedBonus') out.speedBonus += v;
      else if (roll.key === 'attackBonus') out.attackBonus += v;
      else if (roll.key === 'defenseBonus') out.defenseBonus += v;
      else if (roll.key === 'critChanceBonus') out.critChanceBonus += v;
      else if (roll.key === 'critPowerBonus') out.critPowerBonus += v;
    }
  }
  return out;
}

export function formatBeequipBonusSummary(
  def: BeequipDef,
  level = 1,
  rolls?: BeequipStatRoll[],
): string {
  const scale = getBeequipScale(level);
  const pct = (v?: number) => Math.round((v ?? 0) * scale * 100);
  const parts: string[] = [];
  if (def.beeGatherBonus) parts.push(`+${pct(def.beeGatherBonus)}% сбор пчелы`);
  if (def.beeAttackBonus) parts.push(`+${pct(def.beeAttackBonus)}% урон пчелы`);
  if (def.beeSpeedBonus) parts.push(`+${pct(def.beeSpeedBonus)}% скорость пчелы`);
  if (def.beeConvertBonus) parts.push(`+${pct(def.beeConvertBonus)}% конв. пчелы`);
  if (def.beeAbilityBonus) parts.push(`+${pct(def.beeAbilityBonus)}% жетоны`);
  if (def.capacityBonus) parts.push(`+${pct(def.capacityBonus)}% вместимость`);
  if (def.pollenBonus) parts.push(`+${pct(def.pollenBonus)}% пыльца`);
  if (def.whitePollenBonus) parts.push(`+${pct(def.whitePollenBonus)}% белая`);
  if (def.bluePollenBonus) parts.push(`+${pct(def.bluePollenBonus)}% синяя`);
  if (def.redPollenBonus) parts.push(`+${pct(def.redPollenBonus)}% красная`);
  if (def.convertBonus) parts.push(`+${pct(def.convertBonus)}% конв. улья`);
  if (def.speedBonus) parts.push(`+${pct(def.speedBonus)}% бег`);
  if (def.attackBonus) parts.push(`+${pct(def.attackBonus)}% урон роя`);
  if (def.defenseBonus) parts.push(`+${pct(def.defenseBonus)}% защита`);
  if (def.critChanceBonus) parts.push(`+${pct(def.critChanceBonus)}% крит`);
  if (def.critPowerBonus) parts.push(`+${pct(def.critPowerBonus)}% сила крита`);
  if (rolls && rolls.length > 0) {
    for (const r of rolls) {
      parts.push(`+${Math.round(r.value * scale * 100)}% ${BEEQUIP_STAT_LABEL[r.key] ?? r.key}`);
    }
  }
  return parts.join(' · ');
}

export type BeequipSortBy = 'equipped' | 'level' | 'power' | 'cost';

export function getBeequipPowerScore(entry: BeequipSaveEntry): number {
  const def = BEEQUIP_BY_ID[entry.beequipId as BeequipId];
  const scale = getBeequipScale(entry.level);
  const rollSum = (entry.rolls ?? []).reduce((s, r) => s + r.value, 0);
  const baseSum = def
    ? (def.beeGatherBonus ?? 0) +
      (def.beeAttackBonus ?? 0) +
      (def.pollenBonus ?? 0) +
      (def.capacityBonus ?? 0) +
      (def.convertBonus ?? 0) +
      (def.redPollenBonus ?? 0) +
      (def.bluePollenBonus ?? 0) +
      (def.whitePollenBonus ?? 0)
    : 0;
  return (baseSum + rollSum) * scale;
}

export function sortBeequips(
  entries: BeequipSaveEntry[],
  sortBy: BeequipSortBy,
): BeequipSaveEntry[] {
  return [...entries].sort((a, b) => {
    if (sortBy === 'equipped') {
      const ae = a.equippedBeeUid ? 1 : 0;
      const be = b.equippedBeeUid ? 1 : 0;
      if (be !== ae) return be - ae;
      return b.level - a.level;
    }
    if (sortBy === 'level') {
      if (b.level !== a.level) return b.level - a.level;
      return getBeequipPowerScore(b) - getBeequipPowerScore(a);
    }
    if (sortBy === 'power') {
      return getBeequipPowerScore(b) - getBeequipPowerScore(a);
    }
    const costA = BEEQUIP_BY_ID[a.beequipId as BeequipId]?.costHoney ?? 0;
    const costB = BEEQUIP_BY_ID[b.beequipId as BeequipId]?.costHoney ?? 0;
    return costB - costA;
  });
}
