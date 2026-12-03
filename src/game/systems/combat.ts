import { FIELDS } from '../catalog';
import type { BossDef, FieldDef, FieldId, GameSaveState, ItemId } from '../types';
import { addDirectHoney } from './economy';
import { addInventoryItem } from './items';
import { recordQuestProgress } from './quests';
import { getUnlockedFields } from './world';

export function getScaledBossMaxHp(baseHp: number, level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.round(baseHp * Math.pow(1.45, safeLevel - 1));
}

export function getBossPhase(hp: number, maxHp: number): 1 | 2 {
  if (maxHp <= 0) return 1;
  return hp <= maxHp * 0.5 ? 2 : 1;
}

export function computeBossStrikeDamage(
  baseDamage: number,
  phase: 1 | 2,
  phase2Mult = 1.3,
): number {
  const mult = phase === 2 ? Math.max(1, phase2Mult) : 1;
  return Math.max(1, Math.round(baseDamage * mult));
}

export interface ComputedBossRewards {
  honey: number;
  treats: number;
  tickets: number;
  itemId?: ItemId;
  itemCount: number;
}

export function computeBossRewards(def: BossDef, level: number): ComputedBossRewards {
  const safeLevel = Math.max(1, Math.floor(level));
  const scale = Math.pow(1.35, safeLevel - 1);
  const ticketScale = def.rewardTicketScale ?? 1.5;
  return {
    honey: Math.round(def.rewardHoney * scale),
    treats: Math.round(def.rewardTreats * scale),
    tickets: def.rewardTickets + Math.floor((safeLevel - 1) * ticketScale),
    itemId: def.rewardItem,
    itemCount: def.rewardItem
      ? Math.max(1, Math.round((def.rewardItemCount ?? 1) * (1 + (safeLevel - 1) * 0.2)))
      : 0,
  };
}

export function pickRogueField(
  state: GameSaveState,
  preferredIds: FieldId[],
  rng = 0,
): FieldDef {
  const unlocked = getUnlockedFields(state);
  const pool = unlocked.filter((f) => preferredIds.includes(f.id));
  const candidates = pool.length > 0 ? pool : unlocked.length > 0 ? unlocked : [FIELDS[0]];
  const clamped = Math.max(0, Math.min(0.999999, Number.isFinite(rng) ? rng : 0));
  const idx = Math.floor(clamped * candidates.length);
  return candidates[idx] ?? FIELDS[0];
}

export function applyBossDefeatRewards(
  state: GameSaveState,
  def: BossDef,
  level: number,
  nowMs?: number,
): { state: GameSaveState; rewards: ComputedBossRewards } {
  const rewards = computeBossRewards(def, level);
  let next = addDirectHoney(state, rewards.honey);
  next = addInventoryItem(next, 'treat', rewards.treats);
  if (rewards.itemId && rewards.itemCount > 0) {
    next = addInventoryItem(next, rewards.itemId, rewards.itemCount);
  }

  const nextEvents = { ...(next.events ?? {}) };
  if (typeof nowMs === 'number' && Number.isFinite(nowMs) && nowMs >= 0) {
    if (def.kind === 'vicious_bee') {
      nextEvents.lastViciousAtMs = Math.floor(nowMs);
    } else if (def.kind === 'windy_bee') {
      nextEvents.lastWindyAtMs = Math.floor(nowMs);
    }
  }

  next = {
    ...next,
    tickets: next.tickets + rewards.tickets,
    events: nextEvents,
    stats: {
      ...next.stats,
      bearBossDefeats: (next.stats.bearBossDefeats ?? 0) + 1,
      bossesDefeated: (next.stats.bossesDefeated ?? 0) + 1,
      bossesByKind: {
        ...(next.stats.bossesByKind ?? {}),
        [def.kind]: ((next.stats.bossesByKind ?? {})[def.kind] ?? 0) + 1,
      },
    },
  };

  return {
    state: recordQuestProgress(next, { bossKind: def.kind }),
    rewards,
  };
}
