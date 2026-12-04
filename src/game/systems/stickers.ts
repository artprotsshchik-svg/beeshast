import { getStickerTicketPrice, STICKER_BY_ID, STICKERS } from '../catalog';
import type {
  GameSaveState,
  StickerDef,
  StickerId,
  StickerSaveState,
} from '../types';

export interface StickerStackBonuses {
  stackedCount: number;
  totalOwnedCount: number;
  pollenBonus: number;
  whitePollenBonus: number;
  bluePollenBonus: number;
  redPollenBonus: number;
  capacityBonus: number;
  convertBonus: number;
  attackBonus: number;
  speedBonus: number;
  critChanceBonus: number;
  instantConvertRatio: number;
}

export const EMPTY_STICKER_BONUSES: StickerStackBonuses = {
  stackedCount: 0,
  totalOwnedCount: 0,
  pollenBonus: 0,
  whitePollenBonus: 0,
  bluePollenBonus: 0,
  redPollenBonus: 0,
  capacityBonus: 0,
  convertBonus: 0,
  attackBonus: 0,
  speedBonus: 0,
  critChanceBonus: 0,
  instantConvertRatio: 0,
};

export function createInitialStickerState(): StickerSaveState {
  return {
    owned: {},
    stacked: [],
    totalDiscovered: 0,
  };
}

export function getStickerCount(
  state: GameSaveState | undefined,
  stickerId: StickerId,
): number {
  return Math.max(0, Math.floor(state?.stickers?.owned?.[stickerId] ?? 0));
}

export function isStickerStacked(
  state: GameSaveState | undefined,
  stickerId: StickerId,
): boolean {
  return Boolean(state?.stickers?.stacked?.includes(stickerId));
}

export function addSticker(
  state: GameSaveState,
  stickerId: StickerId,
  count = 1,
): GameSaveState {
  if (!(stickerId in STICKER_BY_ID) || count <= 0) return state;
  const cleanCount = Math.floor(count);
  const prev = state.stickers ?? createInitialStickerState();
  const prevCount = Math.max(0, Math.floor(prev.owned[stickerId] ?? 0));
  return {
    ...state,
    stickers: {
      owned: {
        ...prev.owned,
        [stickerId]: prevCount + cleanCount,
      },
      stacked: [...prev.stacked],
      totalDiscovered: Math.max(0, prev.totalDiscovered) + cleanCount,
    },
  };
}

export function stackSticker(
  state: GameSaveState,
  stickerId: StickerId,
): {
  ok: boolean;
  reason?: 'unknown_sticker' | 'already_stacked' | 'no_sticker';
  sticker?: StickerDef;
  state: GameSaveState;
} {
  const def = STICKER_BY_ID[stickerId];
  if (!def) {
    return { ok: false, reason: 'unknown_sticker', state };
  }
  const prev = state.stickers ?? createInitialStickerState();
  if (prev.stacked.includes(stickerId)) {
    return { ok: false, reason: 'already_stacked', state };
  }
  const ownedCount = Math.max(0, Math.floor(prev.owned[stickerId] ?? 0));
  if (ownedCount < 1) {
    return { ok: false, reason: 'no_sticker', state };
  }

  const nextOwned = { ...prev.owned };
  if (ownedCount - 1 <= 0) {
    delete nextOwned[stickerId];
  } else {
    nextOwned[stickerId] = ownedCount - 1;
  }

  return {
    ok: true,
    sticker: def,
    state: {
      ...state,
      honey: state.honey + def.stackRewardHoney,
      tickets: state.tickets + def.stackRewardTickets,
      stickers: {
        owned: nextOwned,
        stacked: [...prev.stacked, stickerId],
        totalDiscovered: prev.totalDiscovered,
      },
      stats: {
        ...state.stats,
        totalHoney: state.stats.totalHoney + def.stackRewardHoney,
        runHoney: (state.stats.runHoney ?? 0) + def.stackRewardHoney,
      },
    },
  };
}

export function buyStickerWithTickets(
  state: GameSaveState,
  stickerId: StickerId,
): {
  ok: boolean;
  reason?: 'unknown_sticker' | 'not_enough_tickets';
  sticker?: StickerDef;
  ticketCost: number;
  state: GameSaveState;
  message: string;
} {
  const def = STICKER_BY_ID[stickerId];
  if (!def) {
    return {
      ok: false,
      reason: 'unknown_sticker',
      ticketCost: 0,
      state,
      message: 'Неизвестный стикер',
    };
  }
  const ticketCost = getStickerTicketPrice(def);
  if ((state.tickets ?? 0) < ticketCost) {
    return {
      ok: false,
      reason: 'not_enough_tickets',
      sticker: def,
      ticketCost,
      state,
      message: `Нужно ${ticketCost} билетов`,
    };
  }
  let next: GameSaveState = {
    ...state,
    tickets: (state.tickets ?? 0) - ticketCost,
  };
  next = addSticker(next, stickerId, 1);
  next = {
    ...next,
    stats: {
      ...next.stats,
      upgradesBought: next.stats.upgradesBought + 1,
    },
  };
  return {
    ok: true,
    sticker: def,
    ticketCost,
    state: next,
    message: `Куплен стикер «${def.name}» (-${ticketCost} бил.)`,
  };
}

export function getStickerStackBonuses(
  state: GameSaveState | undefined,
): StickerStackBonuses {
  const stickerState = state?.stickers;
  if (!stickerState) return { ...EMPTY_STICKER_BONUSES };

  const stacked = stickerState.stacked ?? [];
  let totalOwnedCount = 0;
  for (const val of Object.values(stickerState.owned ?? {})) {
    if (typeof val === 'number' && val > 0) {
      totalOwnedCount += Math.floor(val);
    }
  }

  const bonuses: StickerStackBonuses = {
    stackedCount: stacked.length,
    totalOwnedCount,
    // +0.7% всей пыльцы за каждый уникальный стикер в стопке
    pollenBonus: stacked.length * 0.007,
    whitePollenBonus: 0,
    bluePollenBonus: 0,
    redPollenBonus: 0,
    capacityBonus: 0,
    convertBonus: 0,
    attackBonus: 0,
    speedBonus: 0,
    critChanceBonus: 0,
    instantConvertRatio: 0,
  };

  for (const id of stacked) {
    const def = STICKER_BY_ID[id];
    if (!def) continue;
    const b = def.stackBonus;
    bonuses.pollenBonus += b.pollenBonus ?? 0;
    bonuses.whitePollenBonus += b.whitePollenBonus ?? 0;
    bonuses.bluePollenBonus += b.bluePollenBonus ?? 0;
    bonuses.redPollenBonus += b.redPollenBonus ?? 0;
    bonuses.capacityBonus += b.capacityBonus ?? 0;
    bonuses.convertBonus += b.convertBonus ?? 0;
    bonuses.attackBonus += b.attackBonus ?? 0;
    bonuses.speedBonus += b.speedBonus ?? 0;
    bonuses.critChanceBonus += b.critChanceBonus ?? 0;
    bonuses.instantConvertRatio += b.instantConvertRatio ?? 0;
  }

  return bonuses;
}

export function rollStickerDrop(
  source: 'field' | 'sprout' | 'boss' | 'robo',
  rngChance = Math.random(),
  rngPick = Math.random(),
): StickerDef | null {
  const dropChance =
    source === 'boss'
      ? 0.45
      : source === 'robo'
        ? 0.35
        : source === 'sprout'
          ? 0.25
          : 0.012;
  if (rngChance >= dropChance) return null;

  let pool: StickerDef[];
  if (source === 'robo') {
    pool = STICKERS.filter(
      (s) =>
        s.id === 'cog_gear' ||
        s.id === 'robot_bee' ||
        s.id === 'glitch_cube' ||
        s.id === 'traffic_light' ||
        s.id === 'cobalt_star',
    );
  } else if (source === 'boss') {
    pool = STICKERS.filter((s) => s.rarity !== 'common');
  } else if (source === 'sprout') {
    pool = STICKERS.filter((s) => s.rarity === 'common' || s.rarity === 'rare' || s.rarity === 'epic');
  } else {
    pool = STICKERS.filter((s) => s.rarity === 'common' || s.rarity === 'rare');
  }

  const chosenPool = pool.length > 0 ? pool : STICKERS;
  const clamped = Math.max(0, Math.min(0.999999, rngPick));
  return chosenPool[Math.floor(clamped * chosenPool.length)] ?? STICKERS[0];
}
