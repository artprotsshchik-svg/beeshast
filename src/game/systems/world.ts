import { DISPENSER_BY_ID, FIELDS } from '../catalog';
import type {
  ConsumableItemId,
  DispenserId,
  FieldDef,
  FieldId,
  FlowerSpecialType,
  GameSaveState,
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
    };
    return {
      ok: true,
      remainingSec: 0,
      rewardText: `×2 пыльцы на поле «${chosen.shortName}» (120с)`,
      boostedFieldId: chosen.id,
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
