import {
  CONSUMABLE_ITEMS,
  DEFAULT_HOTBAR_SLOTS,
  EGGS,
  FIELDS,
  HOTBAR_ASSIGNABLE_ITEMS,
  HOTBAR_ITEMS,
  SPECIAL_SHOP_BY_ID,
  UNIFIED_ITEM_DEFS,
} from '../catalog';
import type {
  BuffId,
  ConsumableItemId,
  EggId,
  FieldId,
  GameSaveState,
  HotbarAssignableId,
  ItemId,
} from '../types';

export function createInitialConsumableItems(): Record<ConsumableItemId, number> {
  return {
    strawberry: 2,
    blueberry: 2,
    pineapple: 2,
    sunflower_seed: 1,
    stinger: 1,
  };
}

export function createInitialInventory(): Record<string, number> {
  const items = createInitialConsumableItems();
  return {
    ...items,
    treat: 5,
    star_treat: 0,
    robo_pass: 1,
    ant_pass: 1,
  };
}

export function buildInventoryFromState(params: {
  inventory?: Record<string, unknown>;
  items?: Partial<Record<ConsumableItemId, number>>;
  treats?: number;
  starTreats?: number;
  eggInventory?: Partial<Record<EggId, number>>;
}): Record<string, number> {
  const result: Record<string, number> = {};

  if (params.inventory && typeof params.inventory === 'object') {
    for (const [key, val] of Object.entries(params.inventory)) {
      if (key in UNIFIED_ITEM_DEFS && typeof val === 'number' && Number.isFinite(val) && val > 0) {
        result[key] = Math.floor(val);
      }
    }
  }

  if (params.items) {
    for (const k of CONSUMABLE_ITEMS) {
      const val = params.items[k];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        result[k] = Math.floor(val);
      }
    }
  }

  if (typeof params.treats === 'number' && Number.isFinite(params.treats) && params.treats >= 0) {
    result.treat = Math.floor(params.treats);
  }
  if (
    typeof params.starTreats === 'number' &&
    Number.isFinite(params.starTreats) &&
    params.starTreats >= 0
  ) {
    result.star_treat = Math.floor(params.starTreats);
  }
  if (params.eggInventory) {
    for (const egg of EGGS) {
      const val = params.eggInventory[egg.id];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        result[egg.id] = Math.floor(val);
      }
    }
  }

  return result;
}

export function syncLegacyContainersFromInventory(
  state: GameSaveState,
  nextInventory: Record<string, number>,
): Pick<GameSaveState, 'inventory' | 'items' | 'treats' | 'starTreats' | 'eggInventory'> {
  const cleanInv: Record<string, number> = {};
  for (const [key, val] of Object.entries(nextInventory)) {
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      cleanInv[key] = Math.floor(val);
    }
  }

  const nextItems: Record<ConsumableItemId, number> = {
    strawberry: cleanInv.strawberry ?? 0,
    blueberry: cleanInv.blueberry ?? 0,
    pineapple: cleanInv.pineapple ?? 0,
    sunflower_seed: cleanInv.sunflower_seed ?? 0,
    stinger: cleanInv.stinger ?? 0,
  };

  const nextEggInventory: Partial<Record<EggId, number>> = {};
  for (const egg of EGGS) {
    const count = cleanInv[egg.id] ?? 0;
    if (count > 0) {
      nextEggInventory[egg.id] = count;
    }
  }

  return {
    inventory: cleanInv,
    items: nextItems,
    treats: cleanInv.treat ?? 0,
    starTreats: cleanInv.star_treat ?? 0,
    eggInventory: nextEggInventory,
  };
}

export function getItemCount(state: GameSaveState, itemId: ItemId | string): number {
  if (itemId === 'treat') {
    return Math.max(0, Math.floor(state.treats ?? state.inventory?.treat ?? 0));
  }
  if (itemId === 'star_treat') {
    return Math.max(0, Math.floor(state.starTreats ?? state.inventory?.star_treat ?? 0));
  }
  if ((CONSUMABLE_ITEMS as string[]).includes(itemId)) {
    const legacy = state.items?.[itemId as ConsumableItemId];
    return Math.max(0, Math.floor(legacy ?? state.inventory?.[itemId] ?? 0));
  }
  for (const egg of EGGS) {
    if (egg.id === itemId) {
      const legacy = state.eggInventory?.[egg.id];
      return Math.max(0, Math.floor(legacy ?? state.inventory?.[egg.id] ?? 0));
    }
  }
  return Math.max(0, Math.floor(state.inventory?.[itemId] ?? 0));
}

export function addInventoryItem(
  state: GameSaveState,
  itemId: ItemId | string,
  amount = 1,
): GameSaveState {
  const add = Math.floor(amount);
  if (add <= 0) return state;
  const baseInv = buildInventoryFromState(state);
  const nextInv = {
    ...baseInv,
    [itemId]: getItemCount(state, itemId) + add,
  };
  return {
    ...state,
    ...syncLegacyContainersFromInventory(state, nextInv),
  };
}

export function consumeInventoryItem(
  state: GameSaveState,
  itemId: ItemId | string,
  amount = 1,
): { ok: boolean; state: GameSaveState } {
  const req = Math.floor(amount);
  if (req <= 0) return { ok: false, state };
  const current = getItemCount(state, itemId);
  if (current < req) return { ok: false, state };

  const baseInv = buildInventoryFromState(state);
  const nextInv = { ...baseInv };
  const remaining = current - req;
  if (remaining <= 0) {
    delete nextInv[itemId];
  } else {
    nextInv[itemId] = remaining;
  }

  return {
    ok: true,
    state: {
      ...state,
      ...syncLegacyContainersFromInventory(state, nextInv),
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
  const cleanAmt = Math.max(1, Math.floor(amount));
  const totalCost = unitCost * cleanAmt;
  if (state.tickets < totalCost || amount <= 0) {
    return { ok: false, state };
  }
  const nextWithItem = addInventoryItem(state, itemId, cleanAmt);
  return {
    ok: true,
    state: {
      ...nextWithItem,
      tickets: state.tickets - totalCost,
    },
  };
}

export function buySpecialShopItem(
  state: GameSaveState,
  itemId: ItemId,
  amount = 1,
): { ok: boolean; state: GameSaveState } {
  const def = SPECIAL_SHOP_BY_ID[itemId];
  const cleanAmt = Math.floor(amount);
  if (!def || cleanAmt <= 0) {
    return { ok: false, state };
  }
  const honeyCost = (def.honeyCost ?? 0) * cleanAmt;
  const ticketCost = (def.ticketCost ?? 0) * cleanAmt;
  if (state.honey < honeyCost || state.tickets < ticketCost) {
    return { ok: false, state };
  }
  const withItem = addInventoryItem(state, itemId, cleanAmt);
  return {
    ok: true,
    state: {
      ...withItem,
      honey: withItem.honey - honeyCost,
      tickets: withItem.tickets - ticketCost,
      stats: {
        ...withItem.stats,
        upgradesBought: withItem.stats.upgradesBought + 1,
      },
    },
  };
}

export function consumeHotbarItem(
  state: GameSaveState,
  itemId: ConsumableItemId,
): { ok: boolean; buffId: BuffId; healHp: number; state: GameSaveState } {
  const buffMap: Record<ConsumableItemId, BuffId> = {
    strawberry: 'berry_red',
    blueberry: 'berry_blue',
    pineapple: 'berry_white',
    sunflower_seed: 'seed_boost',
    stinger: 'stinger_attack',
  };
  const buffId = buffMap[itemId];
  const consumed = consumeInventoryItem(state, itemId, 1);
  if (!consumed.ok) {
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
    state: consumed.state,
  };
}

export const USABLE_BOOST_ITEMS: ItemId[] = [
  'micro_converter',
  'oil',
  'enzymes',
  'red_extract',
  'blue_extract',
  'glue',
  'tropical_drink',
  'gumdrops',
  'glitter',
  'field_dice',
  'smooth_dice',
  'loaded_dice',
  'cloud_vial',
  'super_smoothie',
  'red_drive',
  'blue_drive',
  'white_drive',
  'glitched_drive',
];

export interface BoostUseResult {
  ok: boolean;
  state: GameSaveState;
  buffId?: BuffId;
  boostedFieldId?: FieldId;
  extraBoostedFieldId?: FieldId | null;
  boosterMult?: number;
  convertedHoney?: number;
  refreshFlowers?: boolean;
  message: string;
}

export function useBoostItem(
  state: GameSaveState,
  itemId: ItemId,
  options?: {
    activeFieldId?: FieldId;
    conversionMult?: number;
    rng?: number;
  },
): BoostUseResult {
  const def = UNIFIED_ITEM_DEFS[itemId];
  if (!def) {
    return { ok: false, state, message: 'Неизвестный предмет' };
  }

  if (getItemCount(state, itemId) < 1) {
    return { ok: false, state, message: `Нет предмета: ${def.name}` };
  }

  if (itemId === 'micro_converter') {
    if (state.pollen <= 0) {
      return { ok: false, state, message: 'Рюкзак пуст — конвертировать нечего' };
    }
    const consumed = consumeInventoryItem(state, itemId, 1);
    if (!consumed.ok) return { ok: false, state, message: 'Нет микро-конвертера' };
    const mult = Math.max(1, options?.conversionMult ?? 1);
    const honeyGained = Math.max(1, Math.round(consumed.state.pollen * mult));
    const nextState: GameSaveState = {
      ...consumed.state,
      pollen: 0,
      honey: consumed.state.honey + honeyGained,
      stats: {
        ...consumed.state.stats,
        totalHoney: consumed.state.stats.totalHoney + honeyGained,
        runHoney: (consumed.state.stats.runHoney ?? 0) + honeyGained,
        convertedHoney: (consumed.state.stats.convertedHoney ?? 0) + honeyGained,
      },
    };
    return {
      ok: true,
      state: nextState,
      convertedHoney: honeyGained,
      message: `Микро-конвертер: +${honeyGained} мёда!`,
    };
  }

  const directBuffMap: Partial<Record<ItemId, BuffId>> = {
    oil: 'oil_boost',
    enzymes: 'enzymes_boost',
    red_extract: 'red_extract_boost',
    blue_extract: 'blue_extract_boost',
    glue: 'glue_boost',
    tropical_drink: 'tropical_boost',
    gumdrops: 'gumdrops_boost',
    cloud_vial: 'cloud_boost',
    super_smoothie: 'super_smoothie_boost',
    red_drive: 'red_drive_boost',
    blue_drive: 'blue_drive_boost',
    white_drive: 'white_drive_boost',
    glitched_drive: 'glitched_drive_boost',
  };

  const directBuff = directBuffMap[itemId];
  if (directBuff) {
    const consumed = consumeInventoryItem(state, itemId, 1);
    if (!consumed.ok) return { ok: false, state, message: `Нет предмета: ${def.name}` };
    return {
      ok: true,
      state: consumed.state,
      buffId: directBuff,
      refreshFlowers: itemId === 'cloud_vial',
      message:
        itemId === 'cloud_vial'
          ? 'Дождевое облако обновило цветы вокруг!'
          : `Активировано: ${def.name}!`,
    };
  }

  if (itemId === 'glitter') {
    const fieldId = options?.activeFieldId ?? state.fieldId;
    const field = FIELDS.find((f) => f.id === fieldId) ?? FIELDS[0];
    if (state.bees.length < field.requiredBees) {
      return { ok: false, state, message: 'Текущее поле закрыто' };
    }
    const consumed = consumeInventoryItem(state, itemId, 1);
    if (!consumed.ok) return { ok: false, state, message: 'Нет блёсток' };
    return {
      ok: true,
      state: {
        ...consumed.state,
        fieldBoosterFieldId: field.id,
        fieldBoosterExtraFieldId: null,
        fieldBoosterMult: 2,
      },
      buffId: 'field_boost',
      boostedFieldId: field.id,
      extraBoostedFieldId: null,
      boosterMult: 2,
      message: `Блёстки: ×2 пыльцы на «${field.shortName}»!`,
    };
  }

  if (itemId === 'field_dice') {
    const unlocked = FIELDS.filter((f) => state.bees.length >= f.requiredBees);
    const pool = unlocked.length > 0 ? unlocked : [FIELDS[0]];
    const rngVal = Math.max(0, Math.min(0.999999, options?.rng ?? Math.random()));
    const picked = pool[Math.floor(rngVal * pool.length)] ?? FIELDS[0];
    const consumed = consumeInventoryItem(state, itemId, 1);
    if (!consumed.ok) return { ok: false, state, message: 'Нет полевого кубика' };
    return {
      ok: true,
      state: {
        ...consumed.state,
        fieldBoosterFieldId: picked.id,
        fieldBoosterExtraFieldId: null,
        fieldBoosterMult: 2,
      },
      buffId: 'field_boost',
      boostedFieldId: picked.id,
      extraBoostedFieldId: null,
      boosterMult: 2,
      message: `Полевой кубик: ×2 пыльцы на «${picked.shortName}»!`,
    };
  }

  if (itemId === 'smooth_dice') {
    const unlocked = FIELDS.filter((f) => state.bees.length >= f.requiredBees);
    const pool = unlocked.length > 0 ? unlocked : [FIELDS[0]];
    const rngVal = Math.max(0, Math.min(0.999999, options?.rng ?? Math.random()));
    const firstIdx = Math.floor(rngVal * pool.length);
    const first = pool[firstIdx] ?? FIELDS[0];
    const rest = pool.filter((f) => f.id !== first.id);
    const secondRng = (rngVal * 1.6180339 + 0.37) % 1;
    const second =
      rest.length > 0 ? rest[Math.floor(secondRng * rest.length)] ?? rest[0] : null;
    const consumed = consumeInventoryItem(state, itemId, 1);
    if (!consumed.ok) return { ok: false, state, message: 'Нет гладкого кубика' };
    return {
      ok: true,
      state: {
        ...consumed.state,
        fieldBoosterFieldId: first.id,
        fieldBoosterExtraFieldId: second?.id ?? null,
        fieldBoosterMult: 2.5,
      },
      buffId: 'field_boost',
      boostedFieldId: first.id,
      extraBoostedFieldId: second?.id ?? null,
      boosterMult: 2.5,
      message: second
        ? `Гладкий кубик: ×2.5 на «${first.shortName}» и «${second.shortName}»!`
        : `Гладкий кубик: ×2.5 на «${first.shortName}»!`,
    };
  }

  if (itemId === 'loaded_dice') {
    const unlocked = FIELDS.filter((f) => state.bees.length >= f.requiredBees);
    const pool = unlocked.length > 0 ? unlocked : [FIELDS[0]];
    const activeField =
      options?.activeFieldId &&
      pool.find((f) => f.id === options.activeFieldId);
    const topUnlocked = pool[pool.length - 1] ?? FIELDS[0];
    const rngVal = Math.max(0, Math.min(0.999999, options?.rng ?? Math.random()));
    const picked =
      activeField && rngVal < 0.75
        ? activeField
        : topUnlocked;
    const consumed = consumeInventoryItem(state, itemId, 1);
    if (!consumed.ok) return { ok: false, state, message: 'Нет заряженного кубика' };
    return {
      ok: true,
      state: {
        ...consumed.state,
        fieldBoosterFieldId: picked.id,
        fieldBoosterExtraFieldId: null,
        fieldBoosterMult: 3,
      },
      buffId: 'field_boost',
      boostedFieldId: picked.id,
      extraBoostedFieldId: null,
      boosterMult: 3,
      message: `Заряженный кубик: ×3.0 пыльцы на «${picked.shortName}»!`,
    };
  }

  return { ok: false, state, message: 'Этот предмет нельзя активировать напрямую' };
}

const VALID_HOTBAR_SET = new Set<string>(HOTBAR_ASSIGNABLE_ITEMS);

export function getHotbarSlots(state: GameSaveState): HotbarAssignableId[] {
  const raw = state.hotbarSlots;
  if (!Array.isArray(raw) || raw.length === 0) {
    return [...DEFAULT_HOTBAR_SLOTS];
  }
  const result: HotbarAssignableId[] = [...DEFAULT_HOTBAR_SLOTS];
  for (let i = 0; i < 10; i++) {
    const candidate = raw[i];
    if (typeof candidate === 'string' && VALID_HOTBAR_SET.has(candidate)) {
      result[i] = candidate as HotbarAssignableId;
    }
  }
  return result;
}

export function assignHotbarSlot(
  state: GameSaveState,
  slotIndex: number,
  itemId: HotbarAssignableId,
): { ok: boolean; state: GameSaveState } {
  if (
    !Number.isInteger(slotIndex) ||
    slotIndex < 0 ||
    slotIndex >= 10 ||
    !VALID_HOTBAR_SET.has(itemId)
  ) {
    return { ok: false, state };
  }
  const slots = getHotbarSlots(state);
  const existingIdx = slots.indexOf(itemId);
  if (existingIdx === slotIndex) {
    return { ok: false, state };
  }
  if (existingIdx >= 0) {
    slots[existingIdx] = slots[slotIndex];
  }
  slots[slotIndex] = itemId;
  return {
    ok: true,
    state: {
      ...state,
      hotbarSlots: slots,
    },
  };
}

export function swapHotbarSlots(
  state: GameSaveState,
  slotA: number,
  slotB: number,
): { ok: boolean; state: GameSaveState } {
  if (
    !Number.isInteger(slotA) ||
    !Number.isInteger(slotB) ||
    slotA < 0 ||
    slotA >= 10 ||
    slotB < 0 ||
    slotB >= 10 ||
    slotA === slotB
  ) {
    return { ok: false, state };
  }
  const slots = getHotbarSlots(state);
  const tmp = slots[slotA];
  slots[slotA] = slots[slotB];
  slots[slotB] = tmp;
  return {
    ok: true,
    state: {
      ...state,
      hotbarSlots: slots,
    },
  };
}
