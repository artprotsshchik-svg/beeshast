import {
  BEE_SPECIES,
  DIGITAL_BEE_MAX_DRIVES_PER_COLOR,
  DIGITAL_BEE_UNLOCK_REQUIREMENT,
  FIELD_BY_ID,
  FIELDS,
  ROBO_ARENA_FIELDS,
  ROBO_DRIVE_OFFERS,
  ROBO_MAX_ROUNDS,
  ROBO_PASS_COOLDOWN_SEC,
  ROBO_PASS_HONEY_COST,
  ROBO_PASS_TICKET_COST,
  ROBO_REQUIRED_BEES,
  ROBO_REROLL_BASE_COGS,
  ROBO_UPGRADE_BY_ID,
  ROBO_UPGRADES,
} from '../catalog';
import type {
  DriveItemId,
  FieldId,
  GameSaveState,
  OwnedBee,
  RoboChallengeSaveState,
  RoboRunState,
  RoboUpgradeId,
} from '../types';
import { getEffectiveBeeSlot, getFirstEmptyHiveSlot } from './bees';
import { addInventoryItem, consumeInventoryItem, getItemCount } from './items';

export interface RoboRunBonuses {
  pollenBonus: number;
  whitePollenBonus: number;
  bluePollenBonus: number;
  redPollenBonus: number;
  capacityBonus: number;
  convertBonus: number;
  attackBonus: number;
  speedBonus: number;
  critChanceBonus: number;
  cogGainBonus: number;
  extraTimeSec: number;
}

export interface DigitalDriveBonuses {
  hasDigitalBee: boolean;
  pollenBonus: number;
  whitePollenBonus: number;
  bluePollenBonus: number;
  redPollenBonus: number;
  capacityBonus: number;
  convertBonus: number;
  attackBonus: number;
  critChanceBonus: number;
  instantConvertRatio: number;
}

export const EMPTY_ROBO_BONUSES: RoboRunBonuses = {
  pollenBonus: 0,
  whitePollenBonus: 0,
  bluePollenBonus: 0,
  redPollenBonus: 0,
  capacityBonus: 0,
  convertBonus: 0,
  attackBonus: 0,
  speedBonus: 0,
  critChanceBonus: 0,
  cogGainBonus: 0,
  extraTimeSec: 0,
};

export function createInitialRoboChallengeState(): RoboChallengeSaveState {
  return {
    bestRound: 0,
    totalCogsEarned: 0,
    runsCompleted: 0,
    lastFreePassAtMs: 0,
    activeRun: null,
    digitalEnhancements: {
      redDrives: 0,
      blueDrives: 0,
      whiteDrives: 0,
      glitchedDrives: 0,
    },
  };
}

export function getRoboActiveRunBonuses(
  state: GameSaveState | undefined,
): RoboRunBonuses {
  const run = state?.roboChallenge?.activeRun;
  if (!run || !run.active || run.selectedUpgrades.length === 0) {
    return { ...EMPTY_ROBO_BONUSES };
  }
  const sum: RoboRunBonuses = { ...EMPTY_ROBO_BONUSES };
  for (const id of run.selectedUpgrades) {
    const def = ROBO_UPGRADE_BY_ID[id];
    if (!def) continue;
    const b = def.bonuses;
    sum.pollenBonus += b.pollenBonus ?? 0;
    sum.whitePollenBonus += b.whitePollenBonus ?? 0;
    sum.bluePollenBonus += b.bluePollenBonus ?? 0;
    sum.redPollenBonus += b.redPollenBonus ?? 0;
    sum.capacityBonus += b.capacityBonus ?? 0;
    sum.convertBonus += b.convertBonus ?? 0;
    sum.attackBonus += b.attackBonus ?? 0;
    sum.speedBonus += b.speedBonus ?? 0;
    sum.critChanceBonus += b.critChanceBonus ?? 0;
    sum.cogGainBonus += b.cogGainBonus ?? 0;
    sum.extraTimeSec += b.extraTimeSec ?? 0;
  }
  return sum;
}

export function getDigitalDriveBonuses(
  state: GameSaveState | undefined,
): DigitalDriveBonuses {
  const hasDigitalBee = Boolean(state?.bees?.some((b) => b.speciesId === 'digital'));
  const enh = state?.roboChallenge?.digitalEnhancements;
  if (!hasDigitalBee || !enh) {
    return {
      hasDigitalBee,
      pollenBonus: 0,
      whitePollenBonus: 0,
      bluePollenBonus: 0,
      redPollenBonus: 0,
      capacityBonus: 0,
      convertBonus: 0,
      attackBonus: 0,
      critChanceBonus: 0,
      instantConvertRatio: 0,
    };
  }
  const red = Math.max(0, Math.min(DIGITAL_BEE_MAX_DRIVES_PER_COLOR, enh.redDrives ?? 0));
  const blue = Math.max(0, Math.min(DIGITAL_BEE_MAX_DRIVES_PER_COLOR, enh.blueDrives ?? 0));
  const white = Math.max(0, Math.min(DIGITAL_BEE_MAX_DRIVES_PER_COLOR, enh.whiteDrives ?? 0));
  const glitched = Math.max(
    0,
    Math.min(DIGITAL_BEE_MAX_DRIVES_PER_COLOR, enh.glitchedDrives ?? 0),
  );

  return {
    hasDigitalBee: true,
    pollenBonus: glitched * 0.015,
    whitePollenBonus: white * 0.015,
    bluePollenBonus: blue * 0.015,
    redPollenBonus: red * 0.015,
    capacityBonus: blue * 0.015,
    convertBonus: white * 0.02,
    attackBonus: red * 0.02,
    critChanceBonus: glitched * 0.004,
    instantConvertRatio: glitched * 0.003,
  };
}

export function getRoboPassFreeCooldownRemainingSec(
  state: GameSaveState,
  nowMs = Date.now(),
): number {
  const last = state.roboChallenge?.lastFreePassAtMs ?? 0;
  if (last <= 0) return 0;
  const elapsedSec = Math.max(0, (nowMs - last) / 1000);
  return Math.max(0, Math.ceil(ROBO_PASS_COOLDOWN_SEC - elapsedSec));
}

export function claimFreeRoboPass(
  state: GameSaveState,
  nowMs = Date.now(),
): {
  ok: boolean;
  reason?: 'not_enough_bees' | 'cooldown';
  remainingSec?: number;
  state: GameSaveState;
} {
  if (state.bees.length < ROBO_REQUIRED_BEES) {
    return { ok: false, reason: 'not_enough_bees', state };
  }
  const rem = getRoboPassFreeCooldownRemainingSec(state, nowMs);
  if (rem > 0) {
    return { ok: false, reason: 'cooldown', remainingSec: rem, state };
  }
  const withPass = addInventoryItem(state, 'robo_pass', 1);
  const prevRobo = withPass.roboChallenge ?? createInitialRoboChallengeState();
  return {
    ok: true,
    state: {
      ...withPass,
      roboChallenge: {
        ...prevRobo,
        lastFreePassAtMs: nowMs,
      },
    },
  };
}

export function buyRoboPass(
  state: GameSaveState,
  payment: 'honey' | 'tickets',
): {
  ok: boolean;
  reason?: 'no_honey' | 'no_tickets';
  state: GameSaveState;
} {
  if (payment === 'tickets') {
    if (state.tickets < ROBO_PASS_TICKET_COST) {
      return { ok: false, reason: 'no_tickets', state };
    }
    const withPass = addInventoryItem(state, 'robo_pass', 1);
    return {
      ok: true,
      state: {
        ...withPass,
        tickets: withPass.tickets - ROBO_PASS_TICKET_COST,
      },
    };
  }
  if (state.honey < ROBO_PASS_HONEY_COST) {
    return { ok: false, reason: 'no_honey', state };
  }
  const withPass = addInventoryItem(state, 'robo_pass', 1);
  return {
    ok: true,
    state: {
      ...withPass,
      honey: withPass.honey - ROBO_PASS_HONEY_COST,
    },
  };
}

export function computeRoboRoundTargets(
  round: number,
  state: GameSaveState,
  extraTimeSec = 0,
): { targetPollen: number; targetMobs: number; maxRoundSec: number } {
  const cleanRound = Math.max(1, Math.min(ROBO_MAX_ROUNDS, Math.floor(round)));
  const beeScale = 1 + Math.max(0, state.bees.length - ROBO_REQUIRED_BEES) * 0.04;
  const targetPollen = Math.round(
    (420 + cleanRound * 300 + Math.pow(cleanRound, 1.85) * 90) * beeScale,
  );
  const targetMobs = Math.min(8, 2 + Math.floor((cleanRound + 1) / 2));
  const maxRoundSec = 65 + Math.min(35, cleanRound * 2) + Math.max(0, Math.round(extraTimeSec));
  return { targetPollen, targetMobs, maxRoundSec };
}

export function pickRoboTargetField(
  state: GameSaveState,
  rng = Math.random(),
  avoidFieldId?: FieldId,
): FieldId {
  const unlocked = ROBO_ARENA_FIELDS.filter((fid) => {
    const def = FIELD_BY_ID[fid];
    return def && state.bees.length >= def.requiredBees;
  });
  const pool = unlocked.length > 0 ? unlocked : ([FIELDS[0].id] as FieldId[]);
  const nonRepeat = pool.filter((fid) => fid !== avoidFieldId);
  const finalPool = nonRepeat.length > 0 ? nonRepeat : pool;
  const clamped = Math.max(0, Math.min(0.999999, rng));
  return finalPool[Math.floor(clamped * finalPool.length)] ?? 'dandelion';
}

export function pickThreeRoboUpgrades(
  selectedUpgrades: RoboUpgradeId[],
  rng1 = Math.random(),
  rng2 = Math.random(),
  rng3 = Math.random(),
): RoboUpgradeId[] {
  const counts = new Map<RoboUpgradeId, number>();
  for (const id of selectedUpgrades) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const eligible = ROBO_UPGRADES.filter(
    (u) => (counts.get(u.id) ?? 0) < u.maxStacks,
  );
  const pool = [...eligible];
  const picked: RoboUpgradeId[] = [];
  const rngs = [rng1, rng2, rng3];
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const clamped = Math.max(0, Math.min(0.999999, rngs[i] ?? 0.5));
    const idx = Math.floor(clamped * pool.length);
    const chosen = pool.splice(idx, 1)[0];
    if (chosen) picked.push(chosen.id);
  }
  return picked;
}

export function startRoboChallengeRun(
  state: GameSaveState,
  rngField = Math.random(),
): {
  ok: boolean;
  reason?: 'not_enough_bees' | 'already_active' | 'no_pass';
  state: GameSaveState;
} {
  if (state.bees.length < ROBO_REQUIRED_BEES) {
    return { ok: false, reason: 'not_enough_bees', state };
  }
  if (state.roboChallenge?.activeRun?.active) {
    return { ok: false, reason: 'already_active', state };
  }
  if (getItemCount(state, 'robo_pass') < 1) {
    return { ok: false, reason: 'no_pass', state };
  }

  const consumed = consumeInventoryItem(state, 'robo_pass', 1);
  if (!consumed.ok) {
    return { ok: false, reason: 'no_pass', state };
  }

  const fieldId = pickRoboTargetField(consumed.state, rngField);
  const { targetPollen, targetMobs, maxRoundSec } = computeRoboRoundTargets(
    1,
    consumed.state,
    0,
  );
  const prevRobo = consumed.state.roboChallenge ?? createInitialRoboChallengeState();

  const run: RoboRunState = {
    active: true,
    phase: 'round',
    round: 1,
    remainingSec: maxRoundSec,
    maxRoundSec,
    targetFieldId: fieldId,
    targetPollen,
    pollenCollected: 0,
    targetMobs,
    mobsDefeated: 0,
    cogsInRun: 0,
    selectedUpgrades: [],
    offeredUpgrades: [],
    rerollsUsed: 0,
    totalPollenInRun: 0,
    totalMobsInRun: 0,
  };

  return {
    ok: true,
    state: {
      ...consumed.state,
      roboChallenge: {
        ...prevRobo,
        activeRun: run,
      },
    },
  };
}

export function recordRoboRunPollen(
  state: GameSaveState,
  fieldId: FieldId | null,
  pollenAdded: number,
): GameSaveState {
  const run = state.roboChallenge?.activeRun;
  if (
    !run ||
    !run.active ||
    run.phase !== 'round' ||
    !fieldId ||
    run.targetFieldId !== fieldId ||
    pollenAdded <= 0
  ) {
    return state;
  }
  const prevRobo = state.roboChallenge!;
  return {
    ...state,
    roboChallenge: {
      ...prevRobo,
      activeRun: {
        ...run,
        pollenCollected: Math.min(run.targetPollen * 2, run.pollenCollected + pollenAdded),
        totalPollenInRun: run.totalPollenInRun + pollenAdded,
      },
    },
  };
}

export function recordRoboRunMobKill(
  state: GameSaveState,
  baseCogReward: number,
): { state: GameSaveState; cogsAwarded: number } {
  const run = state.roboChallenge?.activeRun;
  if (!run || !run.active || run.phase !== 'round') {
    return { state, cogsAwarded: 0 };
  }
  const bonuses = getRoboActiveRunBonuses(state);
  const cogsAwarded = Math.max(
    1,
    Math.round(baseCogReward * (1 + bonuses.cogGainBonus)),
  );
  const prevRobo = state.roboChallenge!;
  return {
    cogsAwarded,
    state: {
      ...state,
      cogs: (state.cogs ?? 0) + cogsAwarded,
      roboChallenge: {
        ...prevRobo,
        totalCogsEarned: prevRobo.totalCogsEarned + cogsAwarded,
        activeRun: {
          ...run,
          mobsDefeated: run.mobsDefeated + 1,
          totalMobsInRun: run.totalMobsInRun + 1,
          cogsInRun: run.cogsInRun + cogsAwarded,
        },
      },
    },
  };
}

export function isRoboRoundObjectiveMet(run: RoboRunState | null | undefined): boolean {
  if (!run || !run.active || run.phase !== 'round') return false;
  return run.pollenCollected >= run.targetPollen && run.mobsDefeated >= run.targetMobs;
}

export function completeCurrentRoboRound(
  state: GameSaveState,
  rng1 = Math.random(),
  rng2 = Math.random(),
  rng3 = Math.random(),
): {
  ok: boolean;
  completedChallenge?: boolean;
  roundCleared?: number;
  cogsAwarded?: number;
  honeyAwarded?: number;
  ticketsAwarded?: number;
  driveReward?: DriveItemId | null;
  state: GameSaveState;
} {
  const run = state.roboChallenge?.activeRun;
  if (!run || !run.active || run.phase !== 'round' || !isRoboRoundObjectiveMet(run)) {
    return { ok: false, state };
  }

  const bonuses = getRoboActiveRunBonuses(state);
  const round = run.round;
  const cogsAwarded = Math.max(
    4,
    Math.round((5 + round * 3) * (1 + bonuses.cogGainBonus)),
  );
  const honeyAwarded = Math.round(800 * round * (1 + round * 0.2));
  const ticketsAwarded = round % 3 === 0 ? 3 + Math.floor(round / 3) : 1;

  let driveReward: DriveItemId | null = null;
  if (round === 3) driveReward = 'white_drive';
  else if (round === 5) driveReward = 'glitched_drive';
  else if (round === 8) driveReward = 'red_drive';
  else if (round === 10) driveReward = 'blue_drive';
  else if (round >= 12 && round % 3 === 0) driveReward = 'glitched_drive';

  let nextState: GameSaveState = state;
  if (driveReward) {
    nextState = addInventoryItem(nextState, driveReward, 1);
  }

  const prevRobo = nextState.roboChallenge ?? createInitialRoboChallengeState();
  const nextBestRound = Math.max(prevRobo.bestRound, round);
  const nextCogsInRun = run.cogsInRun + cogsAwarded;

  if (round >= ROBO_MAX_ROUNDS) {
    return {
      ok: true,
      completedChallenge: true,
      roundCleared: round,
      cogsAwarded,
      honeyAwarded,
      ticketsAwarded,
      driveReward,
      state: {
        ...nextState,
        honey: nextState.honey + honeyAwarded,
        tickets: nextState.tickets + ticketsAwarded,
        cogs: (nextState.cogs ?? 0) + cogsAwarded,
        stats: {
          ...nextState.stats,
          totalHoney: nextState.stats.totalHoney + honeyAwarded,
          runHoney: (nextState.stats.runHoney ?? 0) + honeyAwarded,
        },
        roboChallenge: {
          ...prevRobo,
          bestRound: nextBestRound,
          totalCogsEarned: prevRobo.totalCogsEarned + cogsAwarded,
          runsCompleted: prevRobo.runsCompleted + 1,
          activeRun: null,
        },
      },
    };
  }

  const offered = pickThreeRoboUpgrades(run.selectedUpgrades, rng1, rng2, rng3);

  return {
    ok: true,
    completedChallenge: false,
    roundCleared: round,
    cogsAwarded,
    honeyAwarded,
    ticketsAwarded,
    driveReward,
    state: {
      ...nextState,
      honey: nextState.honey + honeyAwarded,
      tickets: nextState.tickets + ticketsAwarded,
      cogs: (nextState.cogs ?? 0) + cogsAwarded,
      stats: {
        ...nextState.stats,
        totalHoney: nextState.stats.totalHoney + honeyAwarded,
        runHoney: (nextState.stats.runHoney ?? 0) + honeyAwarded,
      },
      roboChallenge: {
        ...prevRobo,
        bestRound: nextBestRound,
        totalCogsEarned: prevRobo.totalCogsEarned + cogsAwarded,
        activeRun: {
          ...run,
          phase: 'upgrade_choice',
          cogsInRun: nextCogsInRun,
          offeredUpgrades: offered,
        },
      },
    },
  };
}

export function advanceToNextRoboRound(
  state: GameSaveState,
  rngField = Math.random(),
): GameSaveState {
  const run = state.roboChallenge?.activeRun;
  if (!run || !run.active) return state;
  const nextRound = Math.min(ROBO_MAX_ROUNDS, run.round + 1);
  const bonuses = getRoboActiveRunBonuses(state);
  const targetFieldId = pickRoboTargetField(state, rngField, run.targetFieldId);
  const { targetPollen, targetMobs, maxRoundSec } = computeRoboRoundTargets(
    nextRound,
    state,
    bonuses.extraTimeSec,
  );
  const prevRobo = state.roboChallenge!;
  return {
    ...state,
    roboChallenge: {
      ...prevRobo,
      activeRun: {
        ...run,
        phase: 'round',
        round: nextRound,
        remainingSec: maxRoundSec,
        maxRoundSec,
        targetFieldId,
        targetPollen,
        pollenCollected: 0,
        targetMobs,
        mobsDefeated: 0,
        offeredUpgrades: [],
      },
    },
  };
}

export function buyRoboRunUpgrade(
  state: GameSaveState,
  upgradeId: RoboUpgradeId,
  rngField = Math.random(),
): {
  ok: boolean;
  reason?: 'no_active_choice' | 'not_offered' | 'no_cogs';
  state: GameSaveState;
} {
  const run = state.roboChallenge?.activeRun;
  if (!run || !run.active || run.phase !== 'upgrade_choice') {
    return { ok: false, reason: 'no_active_choice', state };
  }
  if (!run.offeredUpgrades.includes(upgradeId)) {
    return { ok: false, reason: 'not_offered', state };
  }
  const def = ROBO_UPGRADE_BY_ID[upgradeId];
  if (!def) {
    return { ok: false, reason: 'not_offered', state };
  }
  if ((state.cogs ?? 0) < def.cogCost) {
    return { ok: false, reason: 'no_cogs', state };
  }

  const prevRobo = state.roboChallenge!;
  const updatedState: GameSaveState = {
    ...state,
    cogs: (state.cogs ?? 0) - def.cogCost,
    roboChallenge: {
      ...prevRobo,
      activeRun: {
        ...run,
        selectedUpgrades: [...run.selectedUpgrades, upgradeId],
      },
    },
  };

  return {
    ok: true,
    state: advanceToNextRoboRound(updatedState, rngField),
  };
}

export function skipRoboRunUpgradeAndContinue(
  state: GameSaveState,
  rngField = Math.random(),
): { ok: boolean; state: GameSaveState } {
  const run = state.roboChallenge?.activeRun;
  if (!run || !run.active || run.phase !== 'upgrade_choice') {
    return { ok: false, state };
  }
  return {
    ok: true,
    state: advanceToNextRoboRound(state, rngField),
  };
}

export function getRoboRerollCost(run: RoboRunState | null | undefined): number {
  return ROBO_REROLL_BASE_COGS + (run?.rerollsUsed ?? 0) * 2;
}

export function rerollRoboRunUpgrades(
  state: GameSaveState,
  rng1 = Math.random(),
  rng2 = Math.random(),
  rng3 = Math.random(),
): {
  ok: boolean;
  reason?: 'no_active_choice' | 'no_cogs';
  state: GameSaveState;
} {
  const run = state.roboChallenge?.activeRun;
  if (!run || !run.active || run.phase !== 'upgrade_choice') {
    return { ok: false, reason: 'no_active_choice', state };
  }
  const cost = getRoboRerollCost(run);
  if ((state.cogs ?? 0) < cost) {
    return { ok: false, reason: 'no_cogs', state };
  }
  const nextOffered = pickThreeRoboUpgrades(run.selectedUpgrades, rng1, rng2, rng3);
  const prevRobo = state.roboChallenge!;
  return {
    ok: true,
    state: {
      ...state,
      cogs: (state.cogs ?? 0) - cost,
      roboChallenge: {
        ...prevRobo,
        activeRun: {
          ...run,
          rerollsUsed: run.rerollsUsed + 1,
          offeredUpgrades: nextOffered,
        },
      },
    },
  };
}

export function finishRoboChallengeRun(
  state: GameSaveState,
): {
  ok: boolean;
  roundReached: number;
  cogsInRun: number;
  state: GameSaveState;
} {
  const run = state.roboChallenge?.activeRun;
  if (!run || !run.active) {
    return { ok: false, roundReached: 0, cogsInRun: 0, state };
  }
  const prevRobo = state.roboChallenge!;
  const roundReached = run.phase === 'upgrade_choice' ? run.round : Math.max(0, run.round - 1);
  return {
    ok: true,
    roundReached,
    cogsInRun: run.cogsInRun,
    state: {
      ...state,
      roboChallenge: {
        ...prevRobo,
        bestRound: Math.max(prevRobo.bestRound, roundReached),
        runsCompleted: prevRobo.runsCompleted + 1,
        activeRun: null,
      },
    },
  };
}

export function buyRoboDriveOffer(
  state: GameSaveState,
  itemId: DriveItemId,
): {
  ok: boolean;
  reason?: 'unknown_offer' | 'round_locked' | 'no_cogs';
  state: GameSaveState;
} {
  const offer = ROBO_DRIVE_OFFERS.find((o) => o.itemId === itemId);
  if (!offer) return { ok: false, reason: 'unknown_offer', state };
  const bestRound = state.roboChallenge?.bestRound ?? 0;
  if (bestRound < offer.minBestRound) {
    return { ok: false, reason: 'round_locked', state };
  }
  if ((state.cogs ?? 0) < offer.cogCost) {
    return { ok: false, reason: 'no_cogs', state };
  }
  const withDrive = addInventoryItem(state, itemId, 1);
  return {
    ok: true,
    state: {
      ...withDrive,
      cogs: (withDrive.cogs ?? 0) - offer.cogCost,
      stats: {
        ...withDrive.stats,
        upgradesBought: withDrive.stats.upgradesBought + 1,
      },
    },
  };
}

export function unlockOrPlaceDigitalBee(
  state: GameSaveState,
  options?: { replaceUid?: string; nowMs?: number },
): {
  ok: boolean;
  bought: boolean;
  reason?: 'already_in_hive' | 'round_locked' | 'no_cogs' | 'no_glitched_drive' | 'hive_full';
  bee?: OwnedBee;
  state: GameSaveState;
} {
  if (state.bees.some((b) => b.speciesId === 'digital')) {
    return { ok: false, bought: false, reason: 'already_in_hive', state };
  }
  const replaceUid = options?.replaceUid;
  const validReplace = Boolean(replaceUid) && state.bees.some((b) => b.uid === replaceUid);
  if (!validReplace && state.bees.length >= state.hiveSlots) {
    return { ok: false, bought: false, reason: 'hive_full', state };
  }

  const alreadyPurchased = (state.purchasedEventBees ?? []).includes('digital');
  let nextState = state;
  let boughtNow = false;

  if (!alreadyPurchased) {
    const bestRound = state.roboChallenge?.bestRound ?? 0;
    if (bestRound < DIGITAL_BEE_UNLOCK_REQUIREMENT.minBestRound) {
      return { ok: false, bought: false, reason: 'round_locked', state };
    }
    if ((state.cogs ?? 0) < DIGITAL_BEE_UNLOCK_REQUIREMENT.cogCost) {
      return { ok: false, bought: false, reason: 'no_cogs', state };
    }
    if (getItemCount(state, 'glitched_drive') < DIGITAL_BEE_UNLOCK_REQUIREMENT.glitchedDriveCost) {
      return { ok: false, bought: false, reason: 'no_glitched_drive', state };
    }
    const consumed = consumeInventoryItem(
      state,
      'glitched_drive',
      DIGITAL_BEE_UNLOCK_REQUIREMENT.glitchedDriveCost,
    );
    if (!consumed.ok) {
      return { ok: false, bought: false, reason: 'no_glitched_drive', state };
    }
    nextState = {
      ...consumed.state,
      cogs: (consumed.state.cogs ?? 0) - DIGITAL_BEE_UNLOCK_REQUIREMENT.cogCost,
    };
    boughtNow = true;
  }

  const nowMs = options?.nowMs ?? Date.now();
  const replacedIdx = validReplace
    ? nextState.bees.findIndex((b) => b.uid === replaceUid)
    : -1;
  const targetSlot =
    replacedIdx >= 0
      ? getEffectiveBeeSlot(nextState.bees[replacedIdx], replacedIdx)
      : (getFirstEmptyHiveSlot(nextState.bees, nextState.hiveSlots) ?? nextState.bees.length);
  const newBee: OwnedBee = {
    uid: `bee-ev-${nowMs}-${nextState.bees.length + 1}-digital`,
    speciesId: 'digital',
    level: 1,
    xp: 0,
    hiveSlot: targetSlot,
  };
  const nextBees = validReplace
    ? nextState.bees.map((b) => (b.uid === replaceUid ? newBee : b))
    : [...nextState.bees, newBee];
  const prevPurchased = nextState.purchasedEventBees ?? [];
  const nextPurchased = prevPurchased.includes('digital')
    ? prevPurchased
    : [...prevPurchased, 'digital' as const];

  return {
    ok: true,
    bought: boughtNow,
    bee: newBee,
    state: {
      ...nextState,
      bees: nextBees,
      purchasedEventBees: nextPurchased,
      stats: {
        ...nextState.stats,
        upgradesBought: nextState.stats.upgradesBought + (boughtNow ? 1 : 0),
      },
    },
  };
}

export function enhanceDigitalBeeWithDrive(
  state: GameSaveState,
  driveId: DriveItemId,
): {
  ok: boolean;
  reason?: 'no_digital_bee' | 'no_drive' | 'maxed';
  state: GameSaveState;
} {
  if (!state.bees.some((b) => b.speciesId === 'digital')) {
    return { ok: false, reason: 'no_digital_bee', state };
  }
  const prevRobo = state.roboChallenge ?? createInitialRoboChallengeState();
  const enh = prevRobo.digitalEnhancements ?? {
    redDrives: 0,
    blueDrives: 0,
    whiteDrives: 0,
    glitchedDrives: 0,
  };
  const keyMap = {
    red_drive: 'redDrives',
    blue_drive: 'blueDrives',
    white_drive: 'whiteDrives',
    glitched_drive: 'glitchedDrives',
  } as const;
  const fieldKey = keyMap[driveId];
  if ((enh[fieldKey] ?? 0) >= DIGITAL_BEE_MAX_DRIVES_PER_COLOR) {
    return { ok: false, reason: 'maxed', state };
  }
  if (getItemCount(state, driveId) < 1) {
    return { ok: false, reason: 'no_drive', state };
  }
  const consumed = consumeInventoryItem(state, driveId, 1);
  if (!consumed.ok) {
    return { ok: false, reason: 'no_drive', state };
  }
  const nextRobo = consumed.state.roboChallenge ?? createInitialRoboChallengeState();
  return {
    ok: true,
    state: {
      ...consumed.state,
      roboChallenge: {
        ...nextRobo,
        digitalEnhancements: {
          ...enh,
          [fieldKey]: (enh[fieldKey] ?? 0) + 1,
        },
      },
      stats: {
        ...consumed.state.stats,
        upgradesBought: consumed.state.stats.upgradesBought + 1,
      },
    },
  };
}

export function getDigitalBeeLabel(): string {
  return BEE_SPECIES.digital.name;
}
