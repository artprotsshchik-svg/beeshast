import {
  AMULET_KINDS,
  AMULET_META,
  ANT_AMULET_TIERS,
  COG_AMULET_TIERS,
  getMoonAmuletHoneyCost,
  KING_BEETLE_AMULET_TIERS,
  MOON_AMULET_CHARM_COST,
  MOON_AMULET_MAX_SCALE_ROLLS,
  SHELL_AMULET_TIERS,
  STAR_AMULET_TIERS,
  STICK_BUG_AMULET_TIERS,
} from '../catalog';
import type {
  AmuletBonuses,
  AmuletKind,
  AntAmuletTierDef,
  BossAmuletDropOffer,
  BossDef,
  BossKind,
  CogAmuletTierDef,
  EquippedAmuletEntry,
  GameSaveState,
  KingBeetleAmuletTierDef,
  StarAmuletTierDef,
  StickBugAmuletTierDef,
} from '../types';
import { getGiftedBonuses } from './bees';
import { consumeInventoryItem, getItemCount } from './items';

const EMPTY_AMULET_BONUSES: AmuletBonuses = {
  capacityBonus: 0,
  pollenBonus: 0,
  whitePollenBonus: 0,
  bluePollenBonus: 0,
  redPollenBonus: 0,
  convertBonus: 0,
  speedBonus: 0,
  attackBonus: 0,
  defenseBonus: 0,
  critChanceBonus: 0,
  critPowerBonus: 0,
  instantConvertRatio: 0,
};

function clampUnitRng(rng: number): number {
  if (!Number.isFinite(rng)) return 0;
  return Math.max(0, Math.min(0.999999, rng));
}

export function getStarAmuletEligibleTier(
  state: GameSaveState,
): StarAmuletTierDef | null {
  const uniqueGifted = getGiftedBonuses(state.bees).uniqueGiftedSpeciesCount;
  let best: StarAmuletTierDef | null = null;
  for (const tier of STAR_AMULET_TIERS) {
    if (uniqueGifted >= tier.requiredGiftedSpecies) {
      best = tier;
    }
  }
  return best;
}

export function getKingBeetleAmuletEligibleTier(
  state: GameSaveState,
): KingBeetleAmuletTierDef | null {
  const kills = state.stats.bossesByKind?.king_beetle ?? 0;
  let best: KingBeetleAmuletTierDef | null = null;
  for (const tier of KING_BEETLE_AMULET_TIERS) {
    if (kills >= tier.requiredKills) {
      best = tier;
    }
  }
  return best;
}

export function getStickBugAmuletEligibleTier(
  state: GameSaveState,
): StickBugAmuletTierDef | null {
  const bestDmg = state.events?.bestStickBugDamage ?? 0;
  let best: StickBugAmuletTierDef | null = null;
  for (const tier of STICK_BUG_AMULET_TIERS) {
    if (bestDmg >= tier.requiredBestDamage) {
      best = tier;
    }
  }
  return best;
}

export function getCogAmuletEligibleTier(
  state: GameSaveState,
): CogAmuletTierDef | null {
  const bestRound = state.roboChallenge?.bestRound ?? 0;
  let best: CogAmuletTierDef | null = null;
  for (const tier of COG_AMULET_TIERS) {
    if (bestRound >= tier.requiredBestRound) {
      best = tier;
    }
  }
  return best;
}

export function forgeOrRerollStarAmulet(
  state: GameSaveState,
  rngBonus = Math.random(),
): {
  ok: boolean;
  reason?: 'not_eligible' | 'no_honey';
  amulet?: EquippedAmuletEntry;
  state: GameSaveState;
} {
  const tier = getStarAmuletEligibleTier(state);
  if (!tier) return { ok: false, reason: 'not_eligible', state };
  if (state.honey < tier.honeyCost) return { ok: false, reason: 'no_honey', state };

  const prev = state.amulets?.star;
  const r = clampUnitRng(rngBonus);
  const extraRoll = tier.tier >= 2 ? Math.round((0.02 + r * 0.05) * 100) / 100 : 0;
  const colorPick = r < 0.33 ? 'whitePollenBonus' : r < 0.66 ? 'bluePollenBonus' : 'redPollenBonus';

  const bonuses: Partial<AmuletBonuses> = {
    ...tier.baseBonuses,
    ...(extraRoll > 0
      ? {
          [colorPick]: Math.round(((tier.baseBonuses[colorPick] ?? 0) + extraRoll) * 100) / 100,
        }
      : {}),
  };

  const entry: EquippedAmuletEntry = {
    kind: 'star',
    tier: tier.tier,
    tierName: tier.name,
    rolls: (prev?.rolls ?? 0) + 1,
    bonuses,
  };

  return {
    ok: true,
    amulet: entry,
    state: {
      ...state,
      honey: state.honey - tier.honeyCost,
      amulets: {
        ...(state.amulets ?? {}),
        star: entry,
      },
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function forgeOrRerollMoonAmulet(
  state: GameSaveState,
  rngColor = Math.random(),
  rngPerk = Math.random(),
): {
  ok: boolean;
  reason?: 'no_charms' | 'no_honey';
  amulet?: EquippedAmuletEntry;
  state: GameSaveState;
} {
  const prev = state.amulets?.moon;
  const prevRolls = prev?.rolls ?? 0;
  const honeyCost = getMoonAmuletHoneyCost(prevRolls);
  if (getItemCount(state, 'moon_charm') < MOON_AMULET_CHARM_COST) {
    return { ok: false, reason: 'no_charms', state };
  }
  if (state.honey < honeyCost) {
    return { ok: false, reason: 'no_honey', state };
  }

  const consumed = consumeInventoryItem(state, 'moon_charm', MOON_AMULET_CHARM_COST);
  if (!consumed.ok) {
    return { ok: false, reason: 'no_charms', state };
  }

  const newRolls = prevRolls + 1;
  const cappedScale = Math.min(MOON_AMULET_MAX_SCALE_ROLLS, newRolls);
  const tier = Math.min(5, 1 + Math.floor((cappedScale - 1) / 2));
  const tierNames = [
    'Лунный амулет I',
    'Лунный амулет II',
    'Лунный амулет III',
    'Лунный амулет IV',
    'Сияющий лунный амулет V',
  ];

  const capacityBonus = Math.round((0.1 + cappedScale * 0.03) * 100) / 100;
  const rCol = clampUnitRng(rngColor);
  const rPerk = clampUnitRng(rngPerk);

  const colorKey =
    rCol < 0.5 ? 'whitePollenBonus' : rCol < 0.75 ? 'bluePollenBonus' : 'redPollenBonus';
  const colorVal = Math.round((0.08 + tier * 0.04) * 100) / 100;

  const bonuses: Partial<AmuletBonuses> = {
    capacityBonus,
    [colorKey]: colorVal,
  };

  if (rPerk < 0.35) {
    bonuses.convertBonus = Math.round((0.1 + tier * 0.05) * 100) / 100;
  } else if (rPerk < 0.7) {
    bonuses.speedBonus = Math.round((0.03 + tier * 0.02) * 100) / 100;
  } else {
    bonuses.instantConvertRatio = Math.round((0.02 + tier * 0.01) * 100) / 100;
  }

  const entry: EquippedAmuletEntry = {
    kind: 'moon',
    tier,
    tierName: tierNames[tier - 1] ?? tierNames[0],
    rolls: newRolls,
    bonuses,
  };

  return {
    ok: true,
    amulet: entry,
    state: {
      ...consumed.state,
      honey: consumed.state.honey - honeyCost,
      amulets: {
        ...(consumed.state.amulets ?? {}),
        moon: entry,
      },
      stats: {
        ...consumed.state.stats,
        upgradesBought: consumed.state.stats.upgradesBought + 1,
      },
    },
  };
}

export function forgeOrRerollKingBeetleAmulet(
  state: GameSaveState,
  rngColor = Math.random(),
): {
  ok: boolean;
  reason?: 'not_eligible' | 'no_honey';
  amulet?: EquippedAmuletEntry;
  state: GameSaveState;
} {
  const tier = getKingBeetleAmuletEligibleTier(state);
  if (!tier) return { ok: false, reason: 'not_eligible', state };
  if (state.honey < tier.honeyCost) return { ok: false, reason: 'no_honey', state };

  const prev = state.amulets?.king_beetle;
  const r = clampUnitRng(rngColor);
  const colorKey = r < 0.34 ? 'whitePollenBonus' : r < 0.67 ? 'bluePollenBonus' : 'redPollenBonus';
  const colorVal = Math.round((0.08 + tier.tier * 0.04) * 100) / 100;

  const entry: EquippedAmuletEntry = {
    kind: 'king_beetle',
    tier: tier.tier,
    tierName: tier.name,
    rolls: (prev?.rolls ?? 0) + 1,
    bonuses: {
      ...tier.baseBonuses,
      [colorKey]: colorVal,
    },
  };

  return {
    ok: true,
    amulet: entry,
    state: {
      ...state,
      honey: state.honey - tier.honeyCost,
      amulets: {
        ...(state.amulets ?? {}),
        king_beetle: entry,
      },
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function forgeOrRerollStickBugAmulet(
  state: GameSaveState,
  rngPerk = Math.random(),
): {
  ok: boolean;
  reason?: 'not_eligible' | 'no_honey';
  amulet?: EquippedAmuletEntry;
  state: GameSaveState;
} {
  const tier = getStickBugAmuletEligibleTier(state);
  if (!tier) return { ok: false, reason: 'not_eligible', state };
  if (state.honey < tier.honeyCost) return { ok: false, reason: 'no_honey', state };

  const prev = state.amulets?.stick_bug;
  const r = clampUnitRng(rngPerk);
  const bonuses: Partial<AmuletBonuses> = { ...tier.baseBonuses };
  if (r < 0.5) {
    bonuses.pollenBonus = Math.round((0.04 + tier.tier * 0.03) * 100) / 100;
  } else {
    bonuses.critPowerBonus = Math.round((0.1 + tier.tier * 0.06) * 100) / 100;
  }

  const entry: EquippedAmuletEntry = {
    kind: 'stick_bug',
    tier: tier.tier,
    tierName: tier.name,
    rolls: (prev?.rolls ?? 0) + 1,
    bonuses,
  };

  return {
    ok: true,
    amulet: entry,
    state: {
      ...state,
      honey: state.honey - tier.honeyCost,
      amulets: {
        ...(state.amulets ?? {}),
        stick_bug: entry,
      },
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function forgeOrRerollCogAmulet(
  state: GameSaveState,
  rngColor = Math.random(),
  rngPerk = Math.random(),
): {
  ok: boolean;
  reason?: 'not_eligible' | 'no_honey' | 'no_cogs';
  amulet?: EquippedAmuletEntry;
  state: GameSaveState;
} {
  const tier = getCogAmuletEligibleTier(state);
  if (!tier) return { ok: false, reason: 'not_eligible', state };
  if (state.honey < tier.honeyCost) return { ok: false, reason: 'no_honey', state };
  if ((state.cogs ?? 0) < tier.cogCost) return { ok: false, reason: 'no_cogs', state };

  const prev = state.amulets?.cog;
  const rCol = clampUnitRng(rngColor);
  const rPerk = clampUnitRng(rngPerk);
  const bonuses: Partial<AmuletBonuses> = { ...tier.baseBonuses };

  const colorKey =
    rCol < 0.34 ? 'whitePollenBonus' : rCol < 0.67 ? 'bluePollenBonus' : 'redPollenBonus';
  const extraColorVal = Math.round((0.03 + tier.tier * 0.02) * 100) / 100;
  bonuses[colorKey] = Math.round(((bonuses[colorKey] ?? 0) + extraColorVal) * 100) / 100;

  if (rPerk < 0.5) {
    bonuses.convertBonus = Math.round(((bonuses.convertBonus ?? 0) + 0.08 + tier.tier * 0.04) * 100) / 100;
  } else {
    bonuses.speedBonus = Math.round(((bonuses.speedBonus ?? 0) + 0.02 + tier.tier * 0.015) * 100) / 100;
  }

  const entry: EquippedAmuletEntry = {
    kind: 'cog',
    tier: tier.tier,
    tierName: tier.name,
    rolls: (prev?.rolls ?? 0) + 1,
    bonuses,
  };

  return {
    ok: true,
    amulet: entry,
    state: {
      ...state,
      honey: state.honey - tier.honeyCost,
      cogs: (state.cogs ?? 0) - tier.cogCost,
      amulets: {
        ...(state.amulets ?? {}),
        cog: entry,
      },
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function getAntAmuletEligibleTier(
  state: GameSaveState,
): AntAmuletTierDef | null {
  const bestScore = state.events?.bestAntScore ?? 0;
  let best: AntAmuletTierDef | null = null;
  for (const tier of ANT_AMULET_TIERS) {
    if (bestScore >= tier.requiredBestScore) {
      best = tier;
    }
  }
  return best;
}

export function forgeOrRerollAntAmulet(
  state: GameSaveState,
  rngColor = Math.random(),
  rngPerk = Math.random(),
): {
  ok: boolean;
  reason?: 'not_eligible' | 'no_honey';
  amulet?: EquippedAmuletEntry;
  state: GameSaveState;
} {
  const tier = getAntAmuletEligibleTier(state);
  if (!tier) return { ok: false, reason: 'not_eligible', state };
  if (state.honey < tier.honeyCost) return { ok: false, reason: 'no_honey', state };

  const prev = state.amulets?.ant;
  const rCol = clampUnitRng(rngColor);
  const rPerk = clampUnitRng(rngPerk);
  const bonuses: Partial<AmuletBonuses> = { ...tier.baseBonuses };

  const colorKey =
    rCol < 0.34 ? 'whitePollenBonus' : rCol < 0.67 ? 'redPollenBonus' : 'bluePollenBonus';
  const extraColorVal = Math.round((0.03 + tier.tier * 0.02) * 100) / 100;
  bonuses[colorKey] = Math.round(((bonuses[colorKey] ?? 0) + extraColorVal) * 100) / 100;

  if (rPerk < 0.5) {
    bonuses.critPowerBonus =
      Math.round(((bonuses.critPowerBonus ?? 0) + 0.05 + tier.tier * 0.03) * 100) / 100;
  } else {
    bonuses.instantConvertRatio =
      Math.round(((bonuses.instantConvertRatio ?? 0) + 0.02 + tier.tier * 0.01) * 100) / 100;
  }

  const entry: EquippedAmuletEntry = {
    kind: 'ant',
    tier: tier.tier,
    tierName: tier.name,
    rolls: (prev?.rolls ?? 0) + 1,
    bonuses,
  };

  return {
    ok: true,
    amulet: entry,
    state: {
      ...state,
      honey: state.honey - tier.honeyCost,
      amulets: {
        ...(state.amulets ?? {}),
        ant: entry,
      },
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function getAmuletBonuses(state: GameSaveState | undefined): AmuletBonuses {
  if (!state?.amulets) return { ...EMPTY_AMULET_BONUSES };
  const sum: AmuletBonuses = { ...EMPTY_AMULET_BONUSES };
  for (const kind of AMULET_KINDS) {
    const entry = state.amulets[kind];
    if (!entry?.bonuses) continue;
    const b = entry.bonuses;
    sum.capacityBonus += b.capacityBonus ?? 0;
    sum.pollenBonus += b.pollenBonus ?? 0;
    sum.whitePollenBonus += b.whitePollenBonus ?? 0;
    sum.bluePollenBonus += b.bluePollenBonus ?? 0;
    sum.redPollenBonus += b.redPollenBonus ?? 0;
    sum.convertBonus += b.convertBonus ?? 0;
    sum.speedBonus += b.speedBonus ?? 0;
    sum.attackBonus += b.attackBonus ?? 0;
    sum.defenseBonus += b.defenseBonus ?? 0;
    sum.critChanceBonus += b.critChanceBonus ?? 0;
    sum.critPowerBonus += b.critPowerBonus ?? 0;
    sum.instantConvertRatio += b.instantConvertRatio ?? 0;
  }
  return sum;
}

export function formatAmuletBonusesSummary(bonuses: Partial<AmuletBonuses>): string {
  const parts: string[] = [];
  if (bonuses.capacityBonus) parts.push(`+${Math.round(bonuses.capacityBonus * 100)}% вмест.`);
  if (bonuses.pollenBonus) parts.push(`+${Math.round(bonuses.pollenBonus * 100)}% всей пыльцы`);
  if (bonuses.whitePollenBonus) parts.push(`+${Math.round(bonuses.whitePollenBonus * 100)}% белой`);
  if (bonuses.bluePollenBonus) parts.push(`+${Math.round(bonuses.bluePollenBonus * 100)}% синей`);
  if (bonuses.redPollenBonus) parts.push(`+${Math.round(bonuses.redPollenBonus * 100)}% красной`);
  if (bonuses.convertBonus) parts.push(`+${Math.round(bonuses.convertBonus * 100)}% конверт.`);
  if (bonuses.attackBonus) parts.push(`+${Math.round(bonuses.attackBonus * 100)}% атаки`);
  if (bonuses.defenseBonus) parts.push(`+${Math.round(bonuses.defenseBonus * 100)}% брони`);
  if (bonuses.speedBonus) parts.push(`+${Math.round(bonuses.speedBonus * 100)}% скорости`);
  if (bonuses.critChanceBonus) parts.push(`+${Math.round(bonuses.critChanceBonus * 100)}% крит`);
  if (bonuses.critPowerBonus) parts.push(`+${Math.round(bonuses.critPowerBonus * 100)}% крит-силы`);
  if (bonuses.instantConvertRatio) {
    parts.push(`+${Math.round(bonuses.instantConvertRatio * 100)}% мгн. мёд`);
  }
  return parts.join(' · ') || 'Нет активных бонусов';
}

const BOSS_SHELL_BASE_TIER: Partial<Record<BossKind, number>> = {
  commando_chick: 1,
  tunnel_golem: 2,
  vicious_bee: 2,
  stump_snail: 3,
  coconut_crab: 4,
  mondo_chick: 5,
};

function roundStat(v: number): number {
  return Math.round(v * 100) / 100;
}

export function rollBossAmuletDrop(
  state: GameSaveState,
  boss: BossDef,
  bossLevel = 1,
  rngColor = Math.random(),
  rngPerk = Math.random(),
  rngDrop = Math.random(),
): BossAmuletDropOffer | null {
  const safeLevel = Math.max(1, Math.floor(bossLevel));
  const rCol = clampUnitRng(rngColor);
  const rPerk = clampUnitRng(rngPerk);
  const rDrop = clampUnitRng(rngDrop);

  if (boss.kind === 'king_beetle') {
    const kills = state.stats.bossesByKind?.king_beetle ?? 1;
    let tierDef = KING_BEETLE_AMULET_TIERS[0];
    const targetTier = Math.max(
      kills >= 10 ? 4 : kills >= 6 ? 3 : kills >= 3 ? 2 : 1,
      Math.min(4, Math.ceil(safeLevel / 3)),
    );
    for (const def of KING_BEETLE_AMULET_TIERS) {
      if (def.tier <= targetTier) tierDef = def;
    }

    const colorKey =
      rCol < 0.34 ? 'whitePollenBonus' : rCol < 0.67 ? 'bluePollenBonus' : 'redPollenBonus';
    const colorVal = roundStat(0.08 + tierDef.tier * 0.04 + rPerk * 0.04);
    const levelDefBonus = Math.min(0.05, (safeLevel - 1) * 0.01);
    const bonuses: Partial<AmuletBonuses> = {
      ...tierDef.baseBonuses,
      defenseBonus: roundStat((tierDef.baseBonuses.defenseBonus ?? 0.05) + levelDefBonus),
      [colorKey]: colorVal,
    };
    if (rPerk >= 0.5) {
      bonuses.attackBonus = roundStat((bonuses.attackBonus ?? 0) + 0.04 + safeLevel * 0.01);
    } else {
      bonuses.convertBonus = roundStat((bonuses.convertBonus ?? 0) + 0.05 + safeLevel * 0.01);
    }

    const previous = state.amulets?.king_beetle ?? null;
    const candidate: EquippedAmuletEntry = {
      kind: 'king_beetle',
      tier: tierDef.tier,
      tierName: tierDef.name,
      rolls: (previous?.rolls ?? 0) + 1,
      bonuses,
    };

    return {
      bossKind: boss.kind,
      bossName: boss.name,
      bossLevel: safeLevel,
      kind: 'king_beetle',
      candidate,
      previous,
      salvageHoney: Math.max(250, Math.round(boss.rewardHoney * 0.65 * (1 + (safeLevel - 1) * 0.12))),
      color: tierDef.color,
    };
  }

  const baseRank = BOSS_SHELL_BASE_TIER[boss.kind];
  if (!baseRank) return null;
  if (boss.kind === 'vicious_bee' && rDrop >= 0.45) {
    return null;
  }

  const tierIdx = Math.max(
    1,
    Math.min(5, baseRank + Math.floor((safeLevel - 1) / 4)),
  );
  const tierDef = SHELL_AMULET_TIERS[tierIdx - 1] ?? SHELL_AMULET_TIERS[0];
  const colorKey =
    rCol < 0.34 ? 'whitePollenBonus' : rCol < 0.67 ? 'bluePollenBonus' : 'redPollenBonus';
  const colorVal = roundStat(0.06 + tierDef.tier * 0.04);
  const armorRoll = roundStat(
    (tierDef.baseBonuses.defenseBonus ?? 0.05) +
      Math.min(0.04, (safeLevel - 1) * 0.008) +
      (rPerk > 0.65 ? 0.02 : 0),
  );

  const bonuses: Partial<AmuletBonuses> = {
    ...tierDef.baseBonuses,
    defenseBonus: armorRoll,
    [colorKey]: colorVal,
  };
  if (rPerk < 0.34) {
    bonuses.speedBonus = roundStat(0.03 + tierDef.tier * 0.015);
  } else if (rPerk < 0.68) {
    bonuses.critChanceBonus = roundStat(0.02 + tierDef.tier * 0.01);
  } else {
    bonuses.pollenBonus = roundStat((bonuses.pollenBonus ?? 0) + 0.04 + tierDef.tier * 0.01);
  }

  const previous = state.amulets?.shell ?? null;
  const candidate: EquippedAmuletEntry = {
    kind: 'shell',
    tier: tierDef.tier,
    tierName: tierDef.name,
    rolls: (previous?.rolls ?? 0) + 1,
    bonuses,
  };

  return {
    bossKind: boss.kind,
    bossName: boss.name,
    bossLevel: safeLevel,
    kind: 'shell',
    candidate,
    previous,
    salvageHoney: Math.max(300, Math.round(boss.rewardHoney * 0.6 * (1 + (safeLevel - 1) * 0.12))),
    color: tierDef.color,
  };
}

export function resolveBossAmuletDrop(
  state: GameSaveState,
  offer: BossAmuletDropOffer,
  decision: 'equip' | 'keep_old',
): {
  equipped: boolean;
  salvageHoney: number;
  state: GameSaveState;
} {
  if (decision === 'equip') {
    return {
      equipped: true,
      salvageHoney: 0,
      state: {
        ...state,
        amulets: {
          ...(state.amulets ?? {}),
          [offer.kind]: offer.candidate,
        },
        stats: {
          ...state.stats,
          upgradesBought: state.stats.upgradesBought + 1,
        },
      },
    };
  }

  const honeyGain = Math.max(0, Math.round(offer.salvageHoney));
  return {
    equipped: false,
    salvageHoney: honeyGain,
    state: {
      ...state,
      honey: state.honey + honeyGain,
      stats: {
        ...state.stats,
        totalHoney: state.stats.totalHoney + honeyGain,
        runHoney: (state.stats.runHoney ?? 0) + honeyGain,
      },
    },
  };
}

export function getEquippedAmuletsCount(state: GameSaveState | undefined): number {
  if (!state?.amulets) return 0;
  return AMULET_KINDS.filter((k) => Boolean(state.amulets?.[k])).length;
}

export function getAmuletTitle(kind: AmuletKind): string {
  return AMULET_META[kind].name;
}
