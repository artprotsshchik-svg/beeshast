import {
  FIELD_BY_ID,
  FIELDS,
  MOUNTAIN_ZONE_TIERS,
} from '../catalog';
import type {
  FieldDef,
  FieldId,
  FlowerSpecialType,
  GameSaveState,
  MountainZoneTierDef,
  PollenColor,
} from '../types';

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
