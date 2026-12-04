import { BACKPACKS, FIELDS, TOOLS } from '../catalog';
import type { BossDef, BossKind, FieldDef, FieldId, GameSaveState, ItemId, MobDef } from '../types';
import { addDirectHoney } from './economy';
import { addInventoryItem } from './items';
import { getUnlockedFields } from './world';

export function getProgressPower(state: GameSaveState): number {
  const beeCountFactor = Math.max(0, state.bees.length - 1) * 0.55;
  const totalLevels = state.bees.reduce((sum, b) => sum + Math.max(1, b.level), 0);
  const avgBeeLevel = state.bees.length > 0 ? totalLevels / state.bees.length : 1;
  const beeLevelFactor = Math.max(0, avgBeeLevel - 1) * 0.9;

  const toolIdx = Math.max(
    0,
    TOOLS.findIndex((t) => t.id === state.toolId),
  );
  const packIdx = Math.max(
    0,
    BACKPACKS.findIndex((b) => b.id === state.backpackId),
  );
  const equipBonusCount =
    (state.maskId ? 1 : 0) +
    (state.bootsId ? 1 : 0) +
    (state.beltId ? 1 : 0) +
    (state.guardId ? 1 : 0);
  const gearFactor = toolIdx * 0.45 + packIdx * 0.35 + equipBonusCount * 0.45;
  const bossKillsFactor = Math.min(8, (state.stats.bossesDefeated ?? 0) * 0.25);

  return Math.round((beeCountFactor + beeLevelFactor + gearFactor + bossKillsFactor) * 100) / 100;
}

export function getMobLevel(state: GameSaveState, baseDifficulty = 1): number {
  const power = getProgressPower(state);
  const base = Math.max(1, Math.floor(baseDifficulty));
  return Math.max(1, Math.min(20, Math.floor(base + power * 0.42)));
}

export function getBossDynamicLevel(
  state: GameSaveState,
  kind: BossKind,
  baseDifficulty = 1,
): number {
  const kills = Math.max(0, state.stats.bossesByKind?.[kind] ?? 0);
  const killBased = 1 + kills;
  const progressBased = Math.floor(Math.max(1, baseDifficulty) + getProgressPower(state) * 0.35);
  return Math.max(1, Math.min(25, Math.max(killBased, progressBased)));
}

export function getScaledMobStats(
  def: MobDef,
  level: number,
): { maxHp: number; damage: number; rewardHoney: number; rewardTreats: number } {
  const safeLevel = Math.max(1, Math.floor(level));
  if (safeLevel === 1) {
    return {
      maxHp: def.maxHp,
      damage: def.damage,
      rewardHoney: def.rewardHoney,
      rewardTreats: def.rewardTreats,
    };
  }
  const extra = safeLevel - 1;
  return {
    maxHp: Math.round(def.maxHp * (1 + extra * 0.28)),
    damage: Math.round(def.damage * (1 + extra * 0.14)),
    rewardHoney: Math.round(def.rewardHoney * (1 + extra * 0.32)),
    rewardTreats: def.rewardTreats + Math.floor(extra * 0.6),
  };
}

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

export function computeLeadAimTarget(
  casterX: number,
  casterY: number,
  targetX: number,
  targetY: number,
  targetVx: number,
  targetVy: number,
  leadSec: number,
  maxLeadDist = 145,
): { x: number; y: number } {
  const safeLead = Math.max(0, Number.isFinite(leadSec) ? leadSec : 0);
  const rawLeadX = (Number.isFinite(targetVx) ? targetVx : 0) * safeLead;
  const rawLeadY = (Number.isFinite(targetVy) ? targetVy : 0) * safeLead;
  const leadMag = Math.hypot(rawLeadX, rawLeadY);
  const clampMult = leadMag > maxLeadDist && leadMag > 0.001 ? maxLeadDist / leadMag : 1;
  const x = targetX + rawLeadX * clampMult;
  const y = targetY + rawLeadY * clampMult;
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return { x: casterX, y: casterY };
  }
  return { x, y };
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
    state: next,
    rewards,
  };
}
