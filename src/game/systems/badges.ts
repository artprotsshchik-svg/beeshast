import { BADGE_BY_ID, BADGES } from '../catalog';
import type {
  BadgeDef,
  BadgeId,
  BadgeTierDef,
  GameSaveState,
} from '../types';
import { addInventoryItem } from './items';

export function makeBadgeTierKey(badgeId: BadgeId, tier: number): string {
  return `${badgeId}:${tier}`;
}

export function getBadgeMetricValue(
  state: GameSaveState | undefined,
  badgeId: BadgeId,
): number {
  if (!state) return 0;
  switch (badgeId) {
    case 'pollen':
      return Math.floor(state.stats.totalPollen ?? 0);
    case 'white':
      return Math.floor(state.stats.pollenByColor?.white ?? 0);
    case 'blue':
      return Math.floor(state.stats.pollenByColor?.blue ?? 0);
    case 'red':
      return Math.floor(state.stats.pollenByColor?.red ?? 0);
    case 'honey':
      return Math.floor(state.stats.totalHoney ?? 0);
    case 'quests':
      return Math.floor(state.stats.questsCompleted ?? 0);
    case 'battle':
      return (
        Math.floor(state.stats.mobsDefeated ?? 0) +
        Math.floor(state.stats.bossesDefeated ?? 0) * 5
      );
    case 'hive':
      return (
        state.bees.length + state.bees.filter((b) => Boolean(b.gifted)).length
      );
  }
}

export interface BadgeView {
  badge: BadgeDef;
  value: number;
  unlockedTier: number;
  claimedTier: number;
  activeTierDef: BadgeTierDef | null;
  nextClaimableTier: BadgeTierDef | null;
  nextTargetTier: BadgeTierDef | null;
  claimableCount: number;
}

export function getBadgeViews(state: GameSaveState | undefined): BadgeView[] {
  const claimedSet = new Set(state?.achievements?.claimedIds ?? []);

  return BADGES.map((badge) => {
    const value = getBadgeMetricValue(state, badge.id);
    let unlockedTier = 0;
    let claimedTier = 0;
    let activeTierDef: BadgeTierDef | null = null;
    let nextClaimableTier: BadgeTierDef | null = null;
    let nextTargetTier: BadgeTierDef | null = null;
    let claimableCount = 0;

    for (const tierDef of badge.tiers) {
      const reached = value >= tierDef.target;
      const isClaimed = claimedSet.has(makeBadgeTierKey(badge.id, tierDef.tier));
      if (reached) {
        unlockedTier = tierDef.tier;
      }
      if (isClaimed) {
        claimedTier = tierDef.tier;
        activeTierDef = tierDef;
      } else if (reached) {
        claimableCount += 1;
        if (!nextClaimableTier) {
          nextClaimableTier = tierDef;
        }
      } else if (!nextTargetTier) {
        nextTargetTier = tierDef;
      }
    }

    if (!nextTargetTier) {
      nextTargetTier = badge.tiers[badge.tiers.length - 1];
    }

    return {
      badge,
      value,
      unlockedTier,
      claimedTier,
      activeTierDef,
      nextClaimableTier,
      nextTargetTier,
      claimableCount,
    };
  });
}

export function getClaimableBadgesCount(state: GameSaveState | undefined): number {
  const views = getBadgeViews(state);
  let total = 0;
  for (const v of views) {
    total += v.claimableCount;
  }
  return total;
}

export function syncUnlockedBadges(state: GameSaveState): GameSaveState {
  const prevUnlocked = new Set(state.achievements?.unlockedIds ?? []);
  const prevClaimed = state.achievements?.claimedIds ?? [];
  let changed = false;

  for (const badge of BADGES) {
    const val = getBadgeMetricValue(state, badge.id);
    for (const t of badge.tiers) {
      if (val >= t.target) {
        const key = makeBadgeTierKey(badge.id, t.tier);
        if (!prevUnlocked.has(key)) {
          prevUnlocked.add(key);
          changed = true;
        }
      }
    }
  }

  if (!changed && state.achievements) return state;
  return {
    ...state,
    achievements: {
      unlockedIds: Array.from(prevUnlocked),
      claimedIds: [...prevClaimed],
    },
  };
}

export function claimBadgeReward(
  state: GameSaveState,
  badgeId: BadgeId,
): {
  ok: boolean;
  state: GameSaveState;
  claimedTier?: BadgeTierDef;
  reason?: 'invalid' | 'not_ready';
} {
  const badge = BADGE_BY_ID[badgeId];
  if (!badge) return { ok: false, state, reason: 'invalid' };

  const view = getBadgeViews(state).find((v) => v.badge.id === badgeId);
  const tierDef = view?.nextClaimableTier;
  if (!tierDef) {
    return { ok: false, state, reason: 'not_ready' };
  }

  const key = makeBadgeTierKey(badgeId, tierDef.tier);
  const unlockedSet = new Set(state.achievements?.unlockedIds ?? []);
  unlockedSet.add(key);
  const claimedSet = new Set(state.achievements?.claimedIds ?? []);
  claimedSet.add(key);

  let next: GameSaveState = {
    ...state,
    tickets: (state.tickets ?? 0) + tierDef.rewardTickets,
    achievements: {
      unlockedIds: Array.from(unlockedSet),
      claimedIds: Array.from(claimedSet),
    },
  };

  if (tierDef.rewardItem) {
    next = addInventoryItem(
      next,
      tierDef.rewardItem.itemId,
      tierDef.rewardItem.count,
    );
  }

  next = syncUnlockedBadges(next);

  return {
    ok: true,
    state: next,
    claimedTier: tierDef,
  };
}

export interface BadgeBonuses {
  pollenBonus: number;
  whitePollenBonus: number;
  bluePollenBonus: number;
  redPollenBonus: number;
  convertBonus: number;
  capacityBonus: number;
  attackBonus: number;
  speedBonus: number;
  critChanceBonus: number;
  claimedTiersCount: number;
}

export function getBadgeBonuses(state: GameSaveState | undefined): BadgeBonuses {
  const out: BadgeBonuses = {
    pollenBonus: 0,
    whitePollenBonus: 0,
    bluePollenBonus: 0,
    redPollenBonus: 0,
    convertBonus: 0,
    capacityBonus: 0,
    attackBonus: 0,
    speedBonus: 0,
    critChanceBonus: 0,
    claimedTiersCount: 0,
  };
  if (!state?.achievements?.claimedIds?.length) return out;

  const claimedSet = new Set(state.achievements.claimedIds);
  for (const badge of BADGES) {
    let highest: BadgeTierDef | null = null;
    for (const t of badge.tiers) {
      if (claimedSet.has(makeBadgeTierKey(badge.id, t.tier))) {
        highest = t;
        out.claimedTiersCount += 1;
      }
    }
    if (highest) {
      out.pollenBonus += highest.bonus.pollenBonus ?? 0;
      out.whitePollenBonus += highest.bonus.whitePollenBonus ?? 0;
      out.bluePollenBonus += highest.bonus.bluePollenBonus ?? 0;
      out.redPollenBonus += highest.bonus.redPollenBonus ?? 0;
      out.convertBonus += highest.bonus.convertBonus ?? 0;
      out.capacityBonus += highest.bonus.capacityBonus ?? 0;
      out.attackBonus += highest.bonus.attackBonus ?? 0;
      out.speedBonus += highest.bonus.speedBonus ?? 0;
      out.critChanceBonus += highest.bonus.critChanceBonus ?? 0;
    }
  }
  return out;
}
