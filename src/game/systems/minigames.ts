import {
  ANT_CHALLENGE_REQUIRED_BEES,
  ANT_PASS_FREE_COOLDOWN_SEC,
  ANT_PASS_HONEY_COST,
  ANT_PASS_TICKET_COST,
  MEMORY_MATCH_BY_ID,
} from '../catalog';
import type {
  GameSaveState,
  ItemId,
  MemoryMatchCard,
  MemoryMatchRewardDef,
  MemoryMatchTierId,
} from '../types';
import { addDirectHoney } from './economy';
import { addInventoryItem, consumeInventoryItem, getItemCount } from './items';
import { clampNowMs, getRemainingSeconds, isCooldownReady } from './realtime';

export interface AntChallengeRewardSummary {
  score: number;
  rankLabel: string;
  honey: number;
  treats: number;
  tickets: number;
  isNewRecord: boolean;
  items: Array<{ itemId: ItemId; count: number }>;
}

export function getMemoryMatchCooldownRemainingSec(
  state: GameSaveState,
  tierId: MemoryMatchTierId,
  nowMs = Date.now(),
): number {
  const tier = MEMORY_MATCH_BY_ID[tierId];
  const lastAt = state.events?.lastMemoryMatchAtMs?.[tierId];
  return getRemainingSeconds(lastAt, tier.cooldownSec, nowMs);
}

export function canPlayMemoryMatch(
  state: GameSaveState,
  tierId: MemoryMatchTierId,
  nowMs = Date.now(),
): {
  ok: boolean;
  reason?: 'need_bees' | 'cooldown' | 'no_honey';
  remainingSec: number;
} {
  const tier = MEMORY_MATCH_BY_ID[tierId];
  const remainingSec = getMemoryMatchCooldownRemainingSec(state, tierId, nowMs);
  if (state.bees.length < tier.requiredBees) {
    return { ok: false, reason: 'need_bees', remainingSec };
  }
  if (remainingSec > 0) {
    return { ok: false, reason: 'cooldown', remainingSec };
  }
  if (state.honey < tier.honeyCost) {
    return { ok: false, reason: 'no_honey', remainingSec: 0 };
  }
  return { ok: true, remainingSec: 0 };
}

function pickWeightedReward(
  pool: MemoryMatchRewardDef[],
  rngVal: number,
): MemoryMatchRewardDef {
  const safeRng = Math.max(0, Math.min(0.999999, rngVal));
  const totalWeight = pool.reduce((sum, item) => sum + Math.max(1, item.weight), 0);
  let cursor = safeRng * totalWeight;
  for (const item of pool) {
    cursor -= Math.max(1, item.weight);
    if (cursor <= 0) return item;
  }
  return pool[0];
}

export function createMemoryMatchBoard(
  tierId: MemoryMatchTierId,
  rng: () => number = Math.random,
): MemoryMatchCard[] {
  const tier = MEMORY_MATCH_BY_ID[tierId];
  const chosenPairs: MemoryMatchRewardDef[] = [];
  const available = [...tier.rewards];

  for (let i = 0; i < tier.pairsCount; i++) {
    const sourcePool = available.length > 0 ? available : tier.rewards;
    const picked = pickWeightedReward(sourcePool, rng());
    chosenPairs.push(picked);
    const idx = available.indexOf(picked);
    if (idx >= 0) available.splice(idx, 1);
  }

  const deck: Array<{ pairId: string; reward: MemoryMatchRewardDef }> = [];
  chosenPairs.forEach((reward, pairIdx) => {
    const pairId = `${tierId}-${pairIdx}-${reward.itemId}`;
    deck.push({ pairId, reward });
    deck.push({ pairId, reward });
  });

  // Fisher-Yates shuffle
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.max(0, Math.min(0.999999, rng())) * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }

  return deck.map((card, index) => ({
    index,
    pairId: card.pairId,
    reward: card.reward,
  }));
}

export function startMemoryMatchSession(
  state: GameSaveState,
  tierId: MemoryMatchTierId,
  nowMs = Date.now(),
  rng: () => number = Math.random,
): {
  ok: boolean;
  reason?: 'need_bees' | 'cooldown' | 'no_honey';
  state: GameSaveState;
  cards: MemoryMatchCard[];
} {
  const check = canPlayMemoryMatch(state, tierId, nowMs);
  if (!check.ok) {
    return { ok: false, reason: check.reason, state, cards: [] };
  }
  const tier = MEMORY_MATCH_BY_ID[tierId];
  const stamp = clampNowMs(nowMs, state.lastSavedAtMs ?? 0);
  const cards = createMemoryMatchBoard(tierId, rng);
  return {
    ok: true,
    cards,
    state: {
      ...state,
      honey: state.honey - tier.honeyCost,
      events: {
        ...(state.events ?? {}),
        lastMemoryMatchAtMs: {
          ...(state.events?.lastMemoryMatchAtMs ?? {}),
          [tierId]: stamp,
        },
      },
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function applyMemoryMatchCompletion(
  state: GameSaveState,
  matchedRewards: MemoryMatchRewardDef[],
): GameSaveState {
  let next = state;
  for (const reward of matchedRewards) {
    if (reward.itemId === 'tickets') {
      next = {
        ...next,
        tickets: next.tickets + Math.max(1, Math.floor(reward.amount)),
      };
    } else if (reward.itemId === 'honey') {
      next = addDirectHoney(next, reward.amount);
    } else if (reward.itemId === 'treats') {
      next = addInventoryItem(next, 'treat', reward.amount);
    } else {
      next = addInventoryItem(next, reward.itemId, reward.amount);
    }
  }
  return next;
}

export function getAntPassFreeCooldownRemainingSec(
  state: GameSaveState,
  nowMs = Date.now(),
): number {
  return getRemainingSeconds(
    state.events?.lastFreeAntPassAtMs,
    ANT_PASS_FREE_COOLDOWN_SEC,
    nowMs,
  );
}

export function claimFreeAntPass(
  state: GameSaveState,
  nowMs = Date.now(),
): { ok: boolean; remainingSec: number; state: GameSaveState } {
  const remainingSec = getAntPassFreeCooldownRemainingSec(state, nowMs);
  if (
    !isCooldownReady(
      state.events?.lastFreeAntPassAtMs,
      ANT_PASS_FREE_COOLDOWN_SEC,
      nowMs,
    )
  ) {
    return { ok: false, remainingSec, state };
  }
  const stamp = clampNowMs(nowMs, state.lastSavedAtMs ?? 0);
  const withPass = addInventoryItem(state, 'ant_pass', 1);
  return {
    ok: true,
    remainingSec: 0,
    state: {
      ...withPass,
      events: {
        ...(withPass.events ?? {}),
        lastFreeAntPassAtMs: stamp,
      },
    },
  };
}

export function buyAntPass(
  state: GameSaveState,
  payment: 'honey' | 'tickets',
): { ok: boolean; reason?: 'no_honey' | 'no_tickets'; state: GameSaveState } {
  if (payment === 'tickets') {
    if (state.tickets < ANT_PASS_TICKET_COST) {
      return { ok: false, reason: 'no_tickets', state };
    }
    const withPass = addInventoryItem(state, 'ant_pass', 1);
    return {
      ok: true,
      state: {
        ...withPass,
        tickets: withPass.tickets - ANT_PASS_TICKET_COST,
      },
    };
  }
  if (state.honey < ANT_PASS_HONEY_COST) {
    return { ok: false, reason: 'no_honey', state };
  }
  const withPass = addInventoryItem(state, 'ant_pass', 1);
  return {
    ok: true,
    state: {
      ...withPass,
      honey: withPass.honey - ANT_PASS_HONEY_COST,
    },
  };
}

export function canStartAntChallenge(
  state: GameSaveState,
): { ok: boolean; reason?: 'need_bees' | 'no_pass' } {
  if (state.bees.length < ANT_CHALLENGE_REQUIRED_BEES) {
    return { ok: false, reason: 'need_bees' };
  }
  if (getItemCount(state, 'ant_pass') < 1) {
    return { ok: false, reason: 'no_pass' };
  }
  return { ok: true };
}

export function startAntChallengeSave(
  state: GameSaveState,
  nowMs = Date.now(),
): {
  ok: boolean;
  reason?: 'need_bees' | 'no_pass';
  state: GameSaveState;
} {
  const check = canStartAntChallenge(state);
  if (!check.ok) {
    return { ok: false, reason: check.reason, state };
  }
  const consumed = consumeInventoryItem(state, 'ant_pass', 1);
  if (!consumed.ok) {
    return { ok: false, reason: 'no_pass', state };
  }
  const stamp = clampNowMs(nowMs, state.lastSavedAtMs ?? 0);
  return {
    ok: true,
    state: {
      ...consumed.state,
      events: {
        ...(consumed.state.events ?? {}),
        lastAntChallengeAtMs: stamp,
      },
    },
  };
}

export function getAntRankLabel(score: number): string {
  if (score >= 1200) return 'Высший ранг муравьёв';
  if (score >= 700) return 'Алмазный ранг';
  if (score >= 350) return 'Золотой ранг';
  if (score >= 150) return 'Серебряный ранг';
  if (score >= 50) return 'Бронзовый ранг';
  return 'Новичок арены';
}

export function computeAntChallengeRewards(
  rawScore: number,
  bestPrev: number,
  beeCount: number,
  rng = Math.random(),
): AntChallengeRewardSummary {
  const score = Math.max(0, Math.round(rawScore));
  const isNewRecord = score > bestPrev;
  const scale = 1 + Math.max(0, beeCount - 5) * 0.06;
  const honey = Math.max(200, Math.round((350 + score * 4.5) * scale));
  const treats = Math.max(4, Math.round(5 + score / 45));
  const tickets = score >= 700 ? 10 : score >= 350 ? 6 : score >= 150 ? 3 : score >= 50 ? 2 : 1;

  const items: Array<{ itemId: ItemId; count: number }> = [
    { itemId: 'gumdrops', count: score >= 150 ? 4 : 2 },
  ];
  if (score >= 60) {
    items.push({ itemId: rng < 0.5 ? 'oil' : 'enzymes', count: score >= 300 ? 2 : 1 });
  }
  if (score >= 150) {
    items.push({ itemId: 'bitterberry', count: score >= 500 ? 3 : 1 });
  }
  if (score >= 350) {
    items.push({ itemId: rng < 0.5 ? 'smooth_dice' : 'soft_wax', count: 1 });
  }
  if (score >= 700) {
    items.push({ itemId: rng < 0.35 ? 'star_jelly' : 'gold_egg', count: 1 });
  }

  return {
    score,
    rankLabel: getAntRankLabel(score),
    honey,
    treats,
    tickets,
    isNewRecord,
    items,
  };
}

export function applyAntChallengeRewards(
  state: GameSaveState,
  score: number,
  nowMs = Date.now(),
  rng = Math.random(),
): { state: GameSaveState; summary: AntChallengeRewardSummary } {
  const prevBest = state.events?.bestAntScore ?? 0;
  const summary = computeAntChallengeRewards(score, prevBest, state.bees.length, rng);
  let next = addDirectHoney(state, summary.honey);
  next = addInventoryItem(next, 'treat', summary.treats);
  for (const drop of summary.items) {
    next = addInventoryItem(next, drop.itemId, drop.count);
  }
  const stamp = clampNowMs(nowMs, next.lastSavedAtMs ?? 0);
  next = {
    ...next,
    tickets: next.tickets + summary.tickets,
    events: {
      ...(next.events ?? {}),
      lastAntChallengeAtMs: stamp,
      bestAntScore: Math.max(prevBest, summary.score),
    },
  };
  return { state: next, summary };
}
