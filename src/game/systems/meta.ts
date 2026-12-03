import {
  AMULET_KINDS,
  BACKPACKS,
  BADGES,
  BEE_SPECIES_LIST,
  BELTS,
  BOOTS,
  FIELDS,
  GUARDS,
  MASKS,
  MASTERY_RANKS,
  META_MILESTONE_BY_ID,
  META_MILESTONES,
  STICKERS,
  TOOLS,
} from '../catalog';
import type {
  CollectionProgressSummary,
  GameSaveState,
  MasteryRankSummary,
  MetaMilestoneId,
  MetaMilestoneView,
} from '../types';
import { addInventoryItem } from './items';

export function makeMetaMilestoneKey(id: MetaMilestoneId): string {
  return `meta:${id}`;
}

function isBadgeTierClaimKey(key: string): boolean {
  return key.includes(':') && !key.startsWith('meta:');
}

function getCoreMilestoneMetric(
  state: GameSaveState | undefined,
  id: Exclude<MetaMilestoneId, 'grand_beekeeper'>,
): number {
  if (!state) return 0;
  switch (id) {
    case 'first_honey':
    case 'honey_baron':
      return Math.floor(state.stats.totalHoney ?? 0);
    case 'bee_collector_10':
      return new Set(state.bees.map((b) => b.speciesId)).size;
    case 'hive_25':
    case 'hive_50':
      return state.bees.length;
    case 'gifted_swarm_8':
      return new Set(state.bees.filter((b) => Boolean(b.gifted)).map((b) => b.speciesId)).size;
    case 'field_explorer_10':
    case 'field_master_17':
      return (state.discoveredFields ?? []).length;
    case 'quest_helper_10':
      return Math.floor(state.stats.questsCompleted ?? 0);
    case 'boss_hunter_5':
      return Math.floor(state.stats.bossesDefeated ?? 0);
    case 'nectar_keeper':
      return Object.values(state.nectars ?? {}).filter((v) => (v ?? 0) > 1).length;
    case 'amulet_forger_4':
      return AMULET_KINDS.filter((k) => Boolean(state.amulets?.[k])).length;
    case 'badge_master_15':
      return (state.achievements?.claimedIds ?? []).filter(isBadgeTierClaimKey).length;
    case 'sticker_curator_5':
      return (state.stickers?.stacked ?? []).length;
    case 'challenger_triad': {
      let done = 0;
      if ((state.roboChallenge?.bestRound ?? 0) >= 3) done += 1;
      if ((state.events?.bestStickBugDamage ?? 0) >= 1500) done += 1;
      if ((state.events?.bestAntScore ?? 0) >= 150) done += 1;
      return done;
    }
  }
}

export function getMetaMilestoneViews(
  state: GameSaveState | undefined,
): MetaMilestoneView[] {
  const claimedSet = new Set(state?.achievements?.claimedIds ?? []);

  const coreViews = META_MILESTONES.filter(
    (m): m is (typeof META_MILESTONES)[number] & { id: Exclude<MetaMilestoneId, 'grand_beekeeper'> } =>
      m.id !== 'grand_beekeeper',
  ).map((def) => {
    const value = getCoreMilestoneMetric(state, def.id);
    const reached = value >= def.target;
    const claimed = claimedSet.has(makeMetaMilestoneKey(def.id));
    return {
      def,
      value,
      reached,
      claimed,
      ratio: Math.max(0, Math.min(1, value / Math.max(1, def.target))),
    };
  });

  const reachedCoreCount = coreViews.filter((v) => v.reached).length;
  const grandDef = META_MILESTONE_BY_ID.grand_beekeeper;
  const grandView: MetaMilestoneView = {
    def: grandDef,
    value: reachedCoreCount,
    reached: reachedCoreCount >= grandDef.target,
    claimed: claimedSet.has(makeMetaMilestoneKey('grand_beekeeper')),
    ratio: Math.max(0, Math.min(1, reachedCoreCount / Math.max(1, grandDef.target))),
  };

  return [...coreViews, grandView];
}

export function getClaimableMetaMilestonesCount(
  state: GameSaveState | undefined,
): number {
  return getMetaMilestoneViews(state).filter((v) => v.reached && !v.claimed).length;
}

export function claimMetaMilestone(
  state: GameSaveState,
  id: MetaMilestoneId,
): {
  ok: boolean;
  reason?: 'invalid' | 'not_reached' | 'already_claimed';
  state: GameSaveState;
  milestone?: (typeof META_MILESTONES)[number];
} {
  const def = META_MILESTONE_BY_ID[id];
  if (!def) return { ok: false, reason: 'invalid', state };

  const view = getMetaMilestoneViews(state).find((v) => v.def.id === id);
  if (!view || !view.reached) {
    return { ok: false, reason: 'not_reached', state };
  }
  if (view.claimed) {
    return { ok: false, reason: 'already_claimed', state };
  }

  const key = makeMetaMilestoneKey(id);
  const unlockedSet = new Set(state.achievements?.unlockedIds ?? []);
  unlockedSet.add(key);
  const claimedSet = new Set(state.achievements?.claimedIds ?? []);
  claimedSet.add(key);

  const bonusHoney = Math.max(0, Math.round(def.rewardHoney ?? 0));
  let next: GameSaveState = {
    ...state,
    honey: state.honey + bonusHoney,
    tickets: (state.tickets ?? 0) + def.rewardTickets,
    achievements: {
      unlockedIds: Array.from(unlockedSet),
      claimedIds: Array.from(claimedSet),
    },
    stats:
      bonusHoney > 0
        ? {
            ...state.stats,
            totalHoney: state.stats.totalHoney + bonusHoney,
            runHoney: (state.stats.runHoney ?? 0) + bonusHoney,
          }
        : state.stats,
  };

  if (def.rewardItem) {
    next = addInventoryItem(next, def.rewardItem.itemId, def.rewardItem.count);
  }

  return {
    ok: true,
    state: next,
    milestone: def,
  };
}

export function getMasteryRankSummary(
  state: GameSaveState | undefined,
): MasteryRankSummary {
  const views = getMetaMilestoneViews(state);
  const claimedSet = new Set(state?.achievements?.claimedIds ?? []);

  let points = 0;
  let claimedMilestones = 0;
  let claimableMilestones = 0;

  for (const v of views) {
    if (v.claimed) {
      points += v.def.masteryPoints;
      claimedMilestones += 1;
    } else if (v.reached) {
      claimableMilestones += 1;
    }
  }

  const claimedBadgeTiers = Array.from(claimedSet).filter(isBadgeTierClaimKey).length;
  const stackedStickers = (state?.stickers?.stacked ?? []).length;
  const uniqueSpecies = new Set((state?.bees ?? []).map((b) => b.speciesId)).size;
  const uniqueGifted = new Set(
    (state?.bees ?? []).filter((b) => Boolean(b.gifted)).map((b) => b.speciesId),
  ).size;
  const discoveredFields = (state?.discoveredFields ?? []).length;

  points += claimedBadgeTiers * 3;
  points += stackedStickers * 4;
  points += uniqueSpecies * 2;
  points += uniqueGifted * 2;
  points += discoveredFields * 2;

  let currentRank = MASTERY_RANKS[0];
  let nextRank: (typeof MASTERY_RANKS)[number] | null = MASTERY_RANKS[1] ?? null;

  for (let i = 0; i < MASTERY_RANKS.length; i++) {
    if (points >= MASTERY_RANKS[i].requiredPoints) {
      currentRank = MASTERY_RANKS[i];
      nextRank = MASTERY_RANKS[i + 1] ?? null;
    }
  }

  const progressRatio = nextRank
    ? Math.max(
        0,
        Math.min(
          1,
          (points - currentRank.requiredPoints) /
            Math.max(1, nextRank.requiredPoints - currentRank.requiredPoints),
        ),
      )
    : 1;

  return {
    points,
    rank: currentRank,
    nextRank,
    progressRatio,
    bonuses: currentRank.bonuses,
    claimedMilestones,
    totalMilestones: META_MILESTONES.length,
    claimableMilestones,
  };
}

export function getCollectionProgress(
  state: GameSaveState | undefined,
): CollectionProgressSummary {
  const uniqueBeesOwned = new Set((state?.bees ?? []).map((b) => b.speciesId)).size;
  const totalBeesSpecies = BEE_SPECIES_LIST.length;
  const uniqueGiftedOwned = new Set(
    (state?.bees ?? []).filter((b) => Boolean(b.gifted)).map((b) => b.speciesId),
  ).size;

  const unlockedFieldsCount = (state?.discoveredFields ?? []).length;
  const totalFieldsCount = FIELDS.length;

  const unlockedGearCount =
    (state?.unlockedTools?.length ?? 0) +
    (state?.unlockedBackpacks?.length ?? 0) +
    (state?.unlockedMasks?.length ?? 0) +
    (state?.unlockedBoots?.length ?? 0) +
    (state?.unlockedBelts?.length ?? 0) +
    (state?.unlockedGuards?.length ?? 0);
  const totalGearCount =
    TOOLS.length +
    BACKPACKS.length +
    MASKS.length +
    BOOTS.length +
    BELTS.length +
    GUARDS.length;

  const amuletsOwned = AMULET_KINDS.filter((k) => Boolean(state?.amulets?.[k])).length;
  const totalAmulets = AMULET_KINDS.length;

  const claimedSet = new Set(state?.achievements?.claimedIds ?? []);
  const claimedBadgeTiers = Array.from(claimedSet).filter(isBadgeTierClaimKey).length;
  const totalBadgeTiers = BADGES.reduce((sum, b) => sum + b.tiers.length, 0);

  const stackedStickers = (state?.stickers?.stacked ?? []).length;
  const totalStickers = STICKERS.length;

  const ratios = [
    uniqueBeesOwned / Math.max(1, totalBeesSpecies),
    unlockedFieldsCount / Math.max(1, totalFieldsCount),
    unlockedGearCount / Math.max(1, totalGearCount),
    amuletsOwned / Math.max(1, totalAmulets),
    claimedBadgeTiers / Math.max(1, totalBadgeTiers),
    stackedStickers / Math.max(1, totalStickers),
  ];
  const avgRatio = ratios.reduce((sum, r) => sum + Math.min(1, r), 0) / ratios.length;

  return {
    uniqueBeesOwned,
    totalBeesSpecies,
    uniqueGiftedOwned,
    unlockedFieldsCount,
    totalFieldsCount,
    unlockedGearCount,
    totalGearCount,
    amuletsOwned,
    totalAmulets,
    claimedBadgeTiers,
    totalBadgeTiers,
    stackedStickers,
    totalStickers,
    overallPercent: Math.round(avgRatio * 100),
  };
}
