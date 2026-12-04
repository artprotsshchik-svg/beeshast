import {
  FIELD_BY_ID,
  FIELD_NECTAR_MAP,
  MAX_ACTIVE_PLANTERS,
  NECTAR_BY_ID,
  NECTAR_CAP_SEC,
  NECTAR_DECAY_PER_SEC,
  NECTARS,
  PLANTER_BY_ID,
} from '../catalog';
import type {
  FieldId,
  GameSaveState,
  ItemId,
  NectarHudEntry,
  NectarKind,
  NectarLevelsSave,
  OfflineSummary,
  PlanterId,
  PlanterSaveEntry,
} from '../types';
import { advanceBlenderQueue } from './crafting';
import { addInventoryItem, consumeInventoryItem, getItemCount } from './items';
import { clampNowMs, computeOfflineElapsedSeconds } from './realtime';

export interface NectarBonuses {
  whiteBonus: number;
  blueBonus: number;
  redBonus: number;
  convertBonus: number;
  attackBonus: number;
  gatherBonus: number;
  activeCount: number;
}

export function getPlanterOwnedCount(
  state: GameSaveState,
  planterId: PlanterId,
): number {
  const def = PLANTER_BY_ID[planterId];
  if (!def) return 0;
  return getItemCount(state, def.itemId);
}

export function isPlanterPlanted(
  state: GameSaveState,
  planterId: PlanterId,
): boolean {
  return (state.planters ?? []).some((p) => p.planterId === planterId);
}

export function buyPlanter(
  state: GameSaveState,
  planterId: PlanterId,
): { ok: boolean; state: GameSaveState; message: string } {
  const def = PLANTER_BY_ID[planterId];
  if (!def) {
    return { ok: false, state, message: 'Неизвестный плантатор' };
  }

  if (!def.consumable && (getPlanterOwnedCount(state, planterId) > 0 || isPlanterPlanted(state, planterId))) {
    return { ok: false, state, message: 'Этот многоразовый плантатор уже куплен' };
  }

  if (state.honey < def.costHoney) {
    return { ok: false, state, message: 'Недостаточно мёда' };
  }
  const ticketCost = def.costTickets ?? 0;
  if ((state.tickets ?? 0) < ticketCost) {
    return { ok: false, state, message: 'Недостаточно билетов' };
  }

  if (def.ingredients) {
    for (const [ingId, reqAmt] of Object.entries(def.ingredients)) {
      if ((reqAmt ?? 0) > 0 && getItemCount(state, ingId) < (reqAmt ?? 0)) {
        return { ok: false, state, message: 'Не хватает ингредиентов' };
      }
    }
  }

  let next: GameSaveState = {
    ...state,
    honey: state.honey - def.costHoney,
    tickets: (state.tickets ?? 0) - ticketCost,
  };

  if (def.ingredients) {
    for (const [ingId, reqAmt] of Object.entries(def.ingredients)) {
      if ((reqAmt ?? 0) > 0) {
        const consumed = consumeInventoryItem(next, ingId, reqAmt);
        if (!consumed.ok) {
          return { ok: false, state, message: 'Не хватает ингредиентов' };
        }
        next = consumed.state;
      }
    }
  }

  next = addInventoryItem(next, def.itemId, 1);
  next = {
    ...next,
    stats: {
      ...next.stats,
      upgradesBought: next.stats.upgradesBought + 1,
    },
  };

  return { ok: true, state: next, message: `Куплен: ${def.name}` };
}

export function plantPlanter(
  state: GameSaveState,
  planterId: PlanterId,
  fieldId: FieldId,
  nowMs = 0,
  x?: number,
  y?: number,
): { ok: boolean; state: GameSaveState; entry?: PlanterSaveEntry; message: string } {
  const def = PLANTER_BY_ID[planterId];
  const field = FIELD_BY_ID[fieldId];
  if (!def || !field) {
    return { ok: false, state, message: 'Нельзя посадить здесь' };
  }

  if (state.bees.length < field.requiredBees) {
    return { ok: false, state, message: `Поле закрыто (нужно ${field.requiredBees} пчёл)` };
  }

  const planters = state.planters ?? [];
  if (planters.length >= MAX_ACTIVE_PLANTERS) {
    return { ok: false, state, message: `Максимум ${MAX_ACTIVE_PLANTERS} активных плантатора` };
  }

  if (planters.some((p) => p.fieldId === fieldId)) {
    return { ok: false, state, message: 'На этом поле уже растёт плантатор' };
  }

  if (getPlanterOwnedCount(state, planterId) < 1) {
    return { ok: false, state, message: 'Сначала купите плантатор' };
  }

  if (!def.consumable && planters.some((p) => p.planterId === planterId)) {
    return { ok: false, state, message: 'Этот плантатор уже посажен на поле' };
  }

  let next = state;
  if (def.consumable) {
    const consumed = consumeInventoryItem(next, def.itemId, 1);
    if (!consumed.ok) {
      return { ok: false, state, message: 'Плантатор закончился' };
    }
    next = consumed.state;
  }

  const usedSlots = new Set(planters.map((p) => p.slot));
  let slot = 0;
  while (usedSlots.has(slot)) slot++;

  const padX = Math.max(40, field.halfW - 44);
  const padY = Math.max(40, field.halfH - 44);
  const px =
    typeof x === 'number' && Number.isFinite(x)
      ? Math.max(field.cx - padX, Math.min(field.cx + padX, x))
      : field.cx;
  const py =
    typeof y === 'number' && Number.isFinite(y)
      ? Math.max(field.cy - padY, Math.min(field.cy + padY, y))
      : field.cy;

  const entry: PlanterSaveEntry = {
    slot,
    planterId: def.id,
    fieldId,
    plantedAtMs: clampNowMs(nowMs, 0),
    durationSec: def.durationSec,
    progressSec: 0,
    x: Math.round(px),
    y: Math.round(py),
  };

  next = {
    ...next,
    planters: [...planters, entry].sort((a, b) => a.slot - b.slot),
  };

  return {
    ok: true,
    state: next,
    entry,
    message: `${def.name} посажен на «${field.shortName}»`,
  };
}

export function advancePlanters(state: GameSaveState, dtSec: number): GameSaveState {
  if (dtSec <= 0 || !state.planters || state.planters.length === 0) {
    return state;
  }
  let changed = false;
  const nextPlanters = state.planters.map((entry) => {
    if (entry.progressSec >= entry.durationSec) return entry;
    const def = PLANTER_BY_ID[entry.planterId as PlanterId];
    const field = FIELD_BY_ID[entry.fieldId];
    const speedMult =
      def?.bonusColor && field?.dominantColor === def.bonusColor ? 1.25 : 1.0;
    const nextProgress = Math.min(
      entry.durationSec,
      entry.progressSec + dtSec * speedMult,
    );
    if (nextProgress !== entry.progressSec) changed = true;
    return {
      ...entry,
      progressSec: nextProgress,
    };
  });
  return changed ? { ...state, planters: nextPlanters } : state;
}

export function boostPlantersOnField(
  state: GameSaveState,
  fieldId: FieldId,
  bonusSec: number,
): GameSaveState {
  if (bonusSec <= 0 || !state.planters || state.planters.length === 0) {
    return state;
  }
  let changed = false;
  const nextPlanters = state.planters.map((entry) => {
    if (entry.fieldId !== fieldId || entry.progressSec >= entry.durationSec) {
      return entry;
    }
    changed = true;
    return {
      ...entry,
      progressSec: Math.min(entry.durationSec, entry.progressSec + bonusSec),
    };
  });
  return changed ? { ...state, planters: nextPlanters } : state;
}

export function isPlanterReady(entry: PlanterSaveEntry): boolean {
  return entry.progressSec >= entry.durationSec && entry.durationSec > 0;
}

export function getPlanterFieldBonusMult(
  state: GameSaveState | undefined,
  fieldId: FieldId,
): number {
  const entry = state?.planters?.find((p) => p.fieldId === fieldId);
  if (!entry) return 1.0;
  const def = PLANTER_BY_ID[entry.planterId as PlanterId];
  const field = FIELD_BY_ID[fieldId];
  let mult = isPlanterReady(entry) ? 1.18 : 1.1;
  if (def?.bonusColor && field?.dominantColor === def.bonusColor) {
    mult += 0.06;
  }
  return Math.round(mult * 100) / 100;
}

export function reclaimPlanter(
  state: GameSaveState,
  slot: number,
): { ok: boolean; state: GameSaveState; message: string } {
  const planters = state.planters ?? [];
  const entry = planters.find((p) => p.slot === slot);
  if (!entry) {
    return { ok: false, state, message: 'Плантатор не найден' };
  }
  const def = PLANTER_BY_ID[entry.planterId as PlanterId];
  return {
    ok: true,
    state: {
      ...state,
      planters: planters.filter((p) => p.slot !== slot),
    },
    message: def?.consumable
      ? `${def.name} убран с поля`
      : `${def?.name ?? 'Плантатор'} возвращён в инвентарь`,
  };
}

export interface HarvestPlanterResult {
  ok: boolean;
  state: GameSaveState;
  nectarKind?: NectarKind;
  nectarGainedSec: number;
  honeyGained: number;
  treatsGained: number;
  ticketsGained: number;
  itemsGained: Partial<Record<ItemId, number>>;
  message: string;
}

export function harvestPlanter(
  state: GameSaveState,
  slot: number,
  rng = 0,
): HarvestPlanterResult {
  const planters = state.planters ?? [];
  const entry = planters.find((p) => p.slot === slot);
  if (!entry) {
    return {
      ok: false,
      state,
      nectarGainedSec: 0,
      honeyGained: 0,
      treatsGained: 0,
      ticketsGained: 0,
      itemsGained: {},
      message: 'Плантатор не найден',
    };
  }
  if (!isPlanterReady(entry)) {
    return {
      ok: false,
      state,
      nectarGainedSec: 0,
      honeyGained: 0,
      treatsGained: 0,
      ticketsGained: 0,
      itemsGained: {},
      message: 'Плантатор ещё не вырос',
    };
  }

  const def = PLANTER_BY_ID[entry.planterId as PlanterId];
  const field = FIELD_BY_ID[entry.fieldId];
  const nectarKind: NectarKind = FIELD_NECTAR_MAP[entry.fieldId] ?? 'satisfying';

  const nectarMult = def?.nectarMult ?? 1.0;
  const lootMult = def?.lootMult ?? 1.0;
  const nectarGainedSec = Math.round((900 + entry.durationSec * 4) * nectarMult);
  const honeyGained = Math.round((field?.pollenMult ?? 1) * 220 * lootMult);
  const treatsGained = Math.max(2, Math.round(3 * lootMult));
  let ticketsGained = 0;

  const itemsGained: Partial<Record<ItemId, number>> = {};
  const addDrop = (itemId: ItemId, count: number) => {
    itemsGained[itemId] = (itemsGained[itemId] ?? 0) + count;
  };

  // Field-matching fruit/seed drop
  const berryCount = Math.max(1, Math.round(2 * lootMult));
  if (field?.dominantColor === 'red') addDrop('strawberry', berryCount);
  else if (field?.dominantColor === 'blue') addDrop('blueberry', berryCount);
  else if (field?.dominantColor === 'white') addDrop('pineapple', berryCount);
  else addDrop('sunflower_seed', berryCount);

  // Planter-specific materials
  if (def?.id === 'ticket') {
    addDrop('moon_charm', 1);
    if (rng < 0.35) {
      addDrop('glitter', 1);
    } else {
      ticketsGained += 2;
    }
  } else if (def?.id === 'candy') {
    addDrop('gumdrops', Math.max(2, Math.round(3 * lootMult)));
    if (rng < 0.4) addDrop('glue', 1);
  } else if (def?.id === 'blue_clay') {
    addDrop('blue_extract', 1);
    if (rng < 0.45) addDrop('enzymes', 1);
  } else if (def?.id === 'red_clay') {
    addDrop('red_extract', 1);
    if (rng < 0.45) addDrop('oil', 1);
  } else if (rng < 0.45) {
    addDrop('soft_wax', 1);
  } else {
    addDrop('sunflower_seed', 2);
  }

  if (lootMult >= 1.4 && rng >= 0.65) {
    addDrop('field_dice', 1);
  }
  if (def?.bonusColor && field?.dominantColor === def.bonusColor && rng < 0.5) {
    addDrop('bitterberry', 1);
  }

  const prevNectars = state.nectars ?? {};
  const nextNectarSec = Math.min(
    NECTAR_CAP_SEC,
    (prevNectars[nectarKind] ?? 0) + nectarGainedSec,
  );

  let next: GameSaveState = {
    ...state,
    honey: state.honey + honeyGained,
    tickets: (state.tickets ?? 0) + ticketsGained,
    planters: planters.filter((p) => p.slot !== slot),
    nectars: {
      ...prevNectars,
      [nectarKind]: nextNectarSec,
    },
    stats: {
      ...state.stats,
      totalHoney: state.stats.totalHoney + honeyGained,
      runHoney: (state.stats.runHoney ?? 0) + honeyGained,
    },
  };

  next = addInventoryItem(next, 'treat', treatsGained);
  for (const [id, count] of Object.entries(itemsGained)) {
    if ((count ?? 0) > 0) {
      next = addInventoryItem(next, id, count);
    }
  }

  const nDef = NECTAR_BY_ID[nectarKind];
  return {
    ok: true,
    state: next,
    nectarKind,
    nectarGainedSec,
    honeyGained,
    treatsGained,
    ticketsGained,
    itemsGained,
    message: `Собран ${def?.name ?? 'плантатор'}: +${Math.round(nectarGainedSec / 60)} мин ${nDef.shortName}`,
  };
}

export function decayNectars(state: GameSaveState, dtSec: number): GameSaveState {
  if (dtSec <= 0 || !state.nectars) return state;
  let changed = false;
  const nextNectars: NectarLevelsSave = {};
  for (const [k, rawVal] of Object.entries(state.nectars)) {
    const val = rawVal ?? 0;
    if (val <= 0) continue;
    const decayed = Math.max(0, val - dtSec * NECTAR_DECAY_PER_SEC);
    if (decayed !== val) changed = true;
    if (decayed > 0.01) {
      nextNectars[k as NectarKind] = decayed;
    }
  }
  return changed ? { ...state, nectars: nextNectars } : state;
}

export function getNectarBonuses(state: GameSaveState | undefined): NectarBonuses {
  const nectars = state?.nectars;
  if (!nectars) {
    return {
      whiteBonus: 0,
      blueBonus: 0,
      redBonus: 0,
      convertBonus: 0,
      attackBonus: 0,
      gatherBonus: 0,
      activeCount: 0,
    };
  }
  const ratioOf = (k: NectarKind) =>
    Math.max(0, Math.min(1, (nectars[k] ?? 0) / NECTAR_CAP_SEC));

  const rComf = ratioOf('comforting');
  const rRefr = ratioOf('refreshing');
  const rSat = ratioOf('satisfying');
  const rMot = ratioOf('motivating');
  const rInv = ratioOf('invigorating');

  const activeCount = [rComf, rRefr, rSat, rMot, rInv].filter((r) => r > 0).length;

  return {
    whiteBonus: rSat * 0.3 + rMot * 0.15,
    blueBonus: rComf * 0.25 + rRefr * 0.2 + rMot * 0.2,
    redBonus: rRefr * 0.2 + rInv * 0.3,
    convertBonus: rComf * 0.2 + rRefr * 0.1 + rSat * 0.15,
    attackBonus: rInv * 0.25,
    gatherBonus: rMot * 0.15,
    activeCount,
  };
}

export function getNectarHudEntries(state: GameSaveState): NectarHudEntry[] {
  const nectars = state.nectars ?? {};
  const list: NectarHudEntry[] = [];
  for (const def of NECTARS) {
    const sec = Math.max(0, nectars[def.id] ?? 0);
    if (sec > 0.5) {
      list.push({
        id: def.id,
        name: def.name,
        shortName: def.shortName,
        seconds: sec,
        ratio: Math.min(1, sec / NECTAR_CAP_SEC),
        color: def.color,
      });
    }
  }
  list.sort((a, b) => b.seconds - a.seconds);
  return list;
}

export function applyOfflineProgress(
  state: GameSaveState,
  nowMs: number,
): GameSaveState {
  const elapsed = computeOfflineElapsedSeconds(
    state.lastSavedAtMs,
    nowMs,
    NECTAR_CAP_SEC,
  );
  if (elapsed <= 0) {
    return state;
  }
  let next = advancePlanters(state, elapsed);
  next = advanceBlenderQueue(next, elapsed);
  next = decayNectars(next, elapsed);
  return {
    ...next,
    lastSavedAtMs: clampNowMs(nowMs, state.lastSavedAtMs ?? 0),
  };
}

export function computeOfflineSummary(
  prevState: GameSaveState,
  nextState: GameSaveState,
  nowMs: number,
): OfflineSummary | null {
  const elapsedSec = computeOfflineElapsedSeconds(
    prevState.lastSavedAtMs,
    nowMs,
    NECTAR_CAP_SEC,
  );
  if (elapsedSec < 60) return null;
  const readyPlantersCount = (nextState.planters ?? []).filter((p) =>
    isPlanterReady(p),
  ).length;
  const prevBlenderReady = Boolean(
    prevState.blenderQueue &&
      prevState.blenderQueue.progressSec >= prevState.blenderQueue.durationSec,
  );
  const nextBlenderReady = Boolean(
    nextState.blenderQueue &&
      nextState.blenderQueue.progressSec >= nextState.blenderQueue.durationSec,
  );
  return {
    elapsedSec: Math.round(elapsedSec),
    readyPlantersCount,
    blenderCompleted: !prevBlenderReady && nextBlenderReady,
  };
}
