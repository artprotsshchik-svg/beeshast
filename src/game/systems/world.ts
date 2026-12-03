import {
  CANNON_BY_ID,
  CANNONS,
  DISPENSER_BY_ID,
  FIELD_BY_ID,
  FIELDS,
  MOUNTAIN_ZONE_TIERS,
} from '../catalog';
import type {
  CannonDef,
  CannonId,
  ConsumableItemId,
  DispenserId,
  FieldDef,
  FieldId,
  FlowerSpecialType,
  GameSaveState,
  MountainZoneTierDef,
  PollenColor,
} from '../types';
import { formatNum } from './format';
import { addInventoryItem } from './items';
import { clampNowMs, getRemainingSeconds } from './realtime';

export function getField(fieldId: FieldId): FieldDef {
  return FIELDS.find((f) => f.id === fieldId) ?? FIELDS[0];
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
  const remainingSec = getRemainingSeconds(lastMs, def.cooldownSec, nowMs);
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
  const safeNowMs = clampNowMs(nowMs, 0);
  const status = getDispenserStatus(state, dispenserId, safeNowMs);
  if (!status.ready) {
    return {
      ok: false,
      remainingSec: status.remainingSec,
      rewardText: '',
      state,
    };
  }

  let next: GameSaveState = {
    ...state,
    dispenserLastClaim: {
      ...state.dispenserLastClaim,
      [dispenserId]: safeNowMs,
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
    next = addInventoryItem(next, 'treat', treatsAdd);
    next = addInventoryItem(next, berry, 2);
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
      fieldBoosterExtraFieldId: null,
      fieldBoosterMult: 2,
    };
    return {
      ok: true,
      remainingSec: 0,
      rewardText: `×2 пыльцы на поле «${chosen.shortName}» (120с)`,
      boostedFieldId: chosen.id,
      state: next,
    };
  }

  if (dispenserId === 'red_field_booster') {
    const redIds: FieldId[] = ['mushroom', 'strawberry', 'rose', 'pepper'];
    const unlockedRed = getUnlockedFields(state).filter((f) => redIds.includes(f.id));
    const pool = unlockedRed.length > 0 ? unlockedRed : [FIELDS.find((f) => f.id === 'mushroom') ?? FIELDS[0]];
    const chosen = pool[Math.floor(rng * pool.length) % pool.length] ?? pool[0];
    next = {
      ...next,
      fieldBoosterFieldId: chosen.id,
      fieldBoosterExtraFieldId: null,
      fieldBoosterMult: 2,
    };
    return {
      ok: true,
      remainingSec: 0,
      rewardText: `×2 пыльцы на красном поле «${chosen.shortName}» (120с)`,
      boostedFieldId: chosen.id,
      state: next,
    };
  }

  if (dispenserId === 'blue_field_booster') {
    const blueIds: FieldId[] = ['blue_flower', 'bamboo', 'stump', 'pine_tree'];
    const unlockedBlue = getUnlockedFields(state).filter((f) => blueIds.includes(f.id));
    const pool = unlockedBlue.length > 0 ? unlockedBlue : [FIELDS.find((f) => f.id === 'blue_flower') ?? FIELDS[0]];
    const chosen = pool[Math.floor(rng * pool.length) % pool.length] ?? pool[0];
    next = {
      ...next,
      fieldBoosterFieldId: chosen.id,
      fieldBoosterExtraFieldId: null,
      fieldBoosterMult: 2,
    };
    return {
      ok: true,
      remainingSec: 0,
      rewardText: `×2 пыльцы на синем поле «${chosen.shortName}» (120с)`,
      boostedFieldId: chosen.id,
      state: next,
    };
  }

  if (dispenserId === 'mountain_field_booster') {
    const mtnIds: FieldId[] = ['cactus', 'pumpkin', 'coconut', 'mountain_top'];
    const unlocked = getUnlockedFields(state);
    const unlockedMtn = unlocked.filter((f) => mtnIds.includes(f.id));
    const pool = unlockedMtn.length > 0 ? unlockedMtn : [unlocked[unlocked.length - 1] ?? FIELDS[0]];
    const chosen = pool[Math.floor(rng * pool.length) % pool.length] ?? pool[0];
    next = {
      ...next,
      fieldBoosterFieldId: chosen.id,
      fieldBoosterExtraFieldId: null,
      fieldBoosterMult: 2,
    };
    return {
      ok: true,
      remainingSec: 0,
      rewardText: `×2 пыльцы на горном поле «${chosen.shortName}» (120с)`,
      boostedFieldId: chosen.id,
      state: next,
    };
  }

  if (dispenserId === 'glue_dispenser') {
    const glueAdd = 1 + Math.floor(state.bees.length / 15);
    const gumAdd = 3 + Math.floor(state.bees.length / 3);
    next = addInventoryItem(next, 'glue', glueAdd);
    next = addInventoryItem(next, 'gumdrops', gumAdd);
    return {
      ok: true,
      remainingSec: 0,
      rewardText: `+${glueAdd} Клея и +${gumAdd} Жвачных конфет!`,
      state: next,
    };
  }

  if (dispenserId === 'royal_jelly_dispenser') {
    const rjAdd = 1 + Math.floor(state.bees.length / 18);
    const honeyAdd = Math.round(120 + state.bees.length * 45);
    next = addInventoryItem(next, 'royal_jelly', rjAdd);
    next = {
      ...next,
      honey: next.honey + honeyAdd,
      stats: {
        ...next.stats,
        totalHoney: next.stats.totalHoney + honeyAdd,
        runHoney: (next.stats.runHoney ?? 0) + honeyAdd,
      },
    };
    return {
      ok: true,
      remainingSec: 0,
      rewardText: `+${rjAdd} Королевского желе и +${formatNum(honeyAdd)} мёда!`,
      state: next,
    };
  }

  if (dispenserId === 'strawberry_dispenser') {
    const berryAdd = 4 + Math.floor(state.bees.length / 3);
    const bonusExtract = state.bees.length >= 10 || rng < 0.35;
    next = addInventoryItem(next, 'strawberry', berryAdd);
    if (bonusExtract) {
      next = addInventoryItem(next, 'red_extract', 1);
    }
    return {
      ok: true,
      remainingSec: 0,
      rewardText: bonusExtract
        ? `+${berryAdd} Клубники и +1 Красный экстракт!`
        : `+${berryAdd} Клубники!`,
      state: next,
    };
  }

  if (dispenserId === 'blueberry_dispenser') {
    const berryAdd = 4 + Math.floor(state.bees.length / 3);
    const bonusExtract = state.bees.length >= 10 || rng < 0.35;
    next = addInventoryItem(next, 'blueberry', berryAdd);
    if (bonusExtract) {
      next = addInventoryItem(next, 'blue_extract', 1);
    }
    return {
      ok: true,
      remainingSec: 0,
      rewardText: bonusExtract
        ? `+${berryAdd} Черники и +1 Синий экстракт!`
        : `+${berryAdd} Черники!`,
      state: next,
    };
  }

  if (dispenserId === 'coconut_dispenser') {
    const honeyAdd = Math.round(500 + state.bees.length * 140 + state.stats.totalHoney * 0.02);
    next = addInventoryItem(next, 'tropical_drink', 1);
    next = {
      ...next,
      honey: next.honey + honeyAdd,
      stats: {
        ...next.stats,
        totalHoney: next.stats.totalHoney + honeyAdd,
        runHoney: (next.stats.runHoney ?? 0) + honeyAdd,
      },
    };
    return {
      ok: true,
      remainingSec: 0,
      rewardText: `+1 Тропический напиток и +${formatNum(honeyAdd)} мёда!`,
      state: next,
    };
  }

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

export function getNearestCannon(wx: number, wy: number): CannonDef | null {
  let best: CannonDef | null = null;
  let bestDist = Infinity;
  for (const cannon of CANNONS) {
    const dist = Math.hypot(wx - cannon.x, wy - cannon.y);
    if (dist <= cannon.interactRadius && dist < bestDist) {
      bestDist = dist;
      best = cannon;
    }
  }
  return best;
}

export function canUseCannon(
  state: GameSaveState,
  cannonId: CannonId,
): {
  ok: boolean;
  reason?: 'unknown' | 'need_bees';
  requiredBees: number;
  cannon?: CannonDef;
} {
  const cannon = CANNON_BY_ID[cannonId];
  if (!cannon) {
    return { ok: false, reason: 'unknown', requiredBees: 0 };
  }
  const targetField = FIELD_BY_ID[cannon.targetFieldId];
  const reqBees = Math.max(cannon.requiredBees, targetField?.requiredBees ?? 0);
  if (!isFieldGateOpen(state, reqBees)) {
    return {
      ok: false,
      reason: 'need_bees',
      requiredBees: reqBees,
      cannon,
    };
  }
  return {
    ok: true,
    requiredBees: reqBees,
    cannon,
  };
}

export function canTeleportToField(
  state: GameSaveState,
  fieldId: FieldId,
): {
  ok: boolean;
  reason?: 'unknown' | 'need_bees';
  requiredBees: number;
  field?: FieldDef;
} {
  const field = FIELD_BY_ID[fieldId];
  if (!field) {
    return { ok: false, reason: 'unknown', requiredBees: 0 };
  }
  if (!isFieldGateOpen(state, field.requiredBees)) {
    return {
      ok: false,
      reason: 'need_bees',
      requiredBees: field.requiredBees,
      field,
    };
  }
  return {
    ok: true,
    requiredBees: field.requiredBees,
    field,
  };
}

export function getMountainZoneSummary(state: GameSaveState): Array<{
  tier: MountainZoneTierDef;
  unlocked: boolean;
  fields: Array<{
    field: FieldDef;
    unlocked: boolean;
    discovered: boolean;
  }>;
}> {
  return MOUNTAIN_ZONE_TIERS.map((tier) => {
    const tierUnlocked = isFieldGateOpen(state, tier.tierBees);
    const fields = tier.fieldIds
      .map((fid) => FIELD_BY_ID[fid])
      .filter((f): f is FieldDef => Boolean(f))
      .map((field) => ({
        field,
        unlocked: isFieldGateOpen(state, field.requiredBees),
        discovered: state.discoveredFields.includes(field.id),
      }));
    return {
      tier,
      unlocked: tierUnlocked,
      fields,
    };
  });
}
