import test from 'node:test';
import assert from 'node:assert/strict';
import { hash2D } from './random';
import {
  BASE_CONVERT_RATE,
  BASE_GATHER_COEFF,
  BEE_BASE_ATTACK_COOLDOWN,
  BEE_BASE_SPEED,
  BEE_CONVERT_BASE,
  BEE_CONVERT_PER_LEVEL,
  BEE_CONVERT_SPEED_MULT,
  BEE_CONVERT_SWARM_BONUS_PER_BEE,
  BLENDER_STATION_POS,
  HIVE_PLAZA,
  HIVE_SLOT_BASE_COST,
  HIVE_SLOT_COST_SCALE,
  PLAYER_BASE_SPEED,
  PLAYER_SWING_YIELD_MULT,
  TOOL_COEFF_PER_POWER,
  WIND_SHRINE_POS,
} from './catalog';
import { ROAD_SEGMENTS } from './render/world';
import { runEconomySimulation } from '../../scripts/sim';
import type { GameSaveState } from './types';
import {
  addColoredPollenBatch,
  addInventoryItem,
  addPollen,
  addSticker,
  advanceBlenderQueue,
  advancePlanters,
  applyAntChallengeRewards,
  applyBuffStack,
  applyBossDefeatRewards,
  applyMemoryMatchCompletion,
  applyOfflineProgress,
  applySproutRewards,
  applyStickBugRewards,
  applyWaxToBeequip,
  assignHotbarSlot,
  autoTransformBeeWithJelly,
  boostPlantersOnField,
  buyAndHatchEgg,
  buyAntPass,
  buyBeequip,
  buyConsumableWithTickets,
  buyHiveSlot,
  buyOrEquipBackpack,
  buyOrEquipBelt,
  buyOrEquipBoots,
  buyOrEquipGuard,
  buyOrEquipMask,
  buyOrEquipSprinkler,
  buyOrEquipTool,
  buyPlanter,
  buyRoboDriveOffer,
  buyRoboPass,
  buyRoboRunUpgrade,
  buySpecialShopItem,
  buyStarTreat,
  buyStickerWithTickets,
  buyTreatsPack,
  buyWaxItem,
  canCraftRecipe,
  canEquipBeequipOnBee,
  canPlayMemoryMatch,
  canStartAntChallenge,
  canStartGumdropRain,
  canStartHoneystorm,
  canStartMeteorShower,
  canStartStickBug,
  canTeleportToField,
  claimBadgeReward,
  claimFreeAntPass,
  claimFreeRoboPass,
  clampNowMs,
  collectBlenderCraft,
  completeCurrentRoboRound,
  computeBossRewards,
  computeBossStrikeDamage,
  computeGumdropDropReward,
  computeLeadAimTarget,
  computeMeteorDropReward,
  computeToolSwingPower,
  computeOfflineElapsedSeconds,
  computeOfflineSummary,
  computeSproutPollenTarget,
  computeSproutRewards,
  computeStickBugMaxHp,
  claimMetaMilestone,
  consumeHotbarItem,
  consumeInventoryItem,
  convertPollenAmount,
  craftBlenderRecipe,
  craftRecipe,
  createInitialActiveBuffs,
  createInitialSaveState,
  createMemoryMatchBoard,
  decayNectars,
  deserializeSaveState,
  discoverField,
  enhanceDigitalBeeWithDrive,
  equipBeequip,
  feedBeeTreats,
  feedBitterberryToBee,
  feedNeonberryToBee,
  finishRoboChallengeRun,
  forgeOrRerollAntAmulet,
  forgeOrRerollCogAmulet,
  getActiveBuffStacks,
  getActiveEquipmentSets,
  getActiveSynergies,
  getAmuletBonuses,
  getAntAmuletEligibleTier,
  getAntPassFreeCooldownRemainingSec,
  getAntRankLabel,
  getBackpackCapacity,
  getBadgeBonuses,
  getBadgeViews,
  getBeeBeequipMultipliers,
  getBeeFlowerColorMultiplier,
  getBeeMutationSummary,
  getBeePowerMultiplier,
  getBeeXpForNextLevel,
  getBeequipHiveBonuses,
  getBlenderSpeedMultiplier,
  getBlenderSpeedupTicketCost,
  getBossDynamicLevel,
  getBossPhase,
  getBuffHudEntries,
  getClaimableBadgesCount,
  getCogAmuletEligibleTier,
  getColorPollenBuffMultiplier,
  getConversionMultiplier,
  getConvertRatePerSec,
  getCritStats,
  getCurrentSprinkler,
  getDigitalDriveBonuses,
  getEggPrice,
  getElapsedSeconds,
  getEquipmentBonuses,
  getField,
  getFieldAt,
  getGatherCoefficient,
  getGiftedBonuses,
  getHiveSlotCost,
  getHoneystormCooldownRemainingSec,
  getHotbarSlots,
  getItemCount,
  getMasteryRankSummary,
  getMetaMilestoneViews,
  getMobLevel,
  getMountainZoneSummary,
  getNectarBonuses,
  getNectarHudEntries,
  getPlanterFieldBonusMult,
  getPlanterOwnedCount,
  getPlayerStatSummary,
  getPollenMultiplierBreakdown,
  getProgressPower,
  getRemainingSeconds,
  getRoboActiveRunBonuses,
  getRoboPassFreeCooldownRemainingSec,
  getScaledBossMaxHp,
  getScaledMobStats,
  getScheduledEventsStatus,
  getStickBugCooldownRemainingSec,
  getStickerCount,
  getStickerStackBonuses,
  getSwarmAttackMultiplier,
  getTabBadgeCounts,
  getTotalDefenseAndHpBonuses,
  giveBeeStarTreat,
  harvestPlanter,
  hasMythicOrGreaterEventAccess,
  hatchInventoryEgg,
  importSaveStateFromText,
  isBackpackFull,
  getCollectionProgress,
  getClaimableMetaMilestonesCount,
  isBlenderReady,
  isCooldownReady,
  isFieldGateOpen,
  isFieldUnlocked,
  isPlanterPlanted,
  isPlanterReady,
  isPointInToolZone,
  isRoboRoundObjectiveMet,
  isStickerStacked,
  markAllUnlockedFieldsSeen,
  moveBeeToHiveSlot,
  pickFlowerPollenColor,
  pickRogueField,
  pickSproutField,
  plantPlanter,
  reclaimPlanter,
  recordRoboRunMobKill,
  recordRoboRunPollen,
  rerollRoboRunUpgrades,
  resolveBossAmuletDrop,
  rollBeeFromEgg,
  rollBossAmuletDrop,
  rollSproutTier,
  rollStickerDrop,
  SAVE_VERSION,
  sampleFlowerSpecialType,
  serializeSaveState,
  skipRoboRunUpgradeAndContinue,
  sortBeequips,
  speedUpBlenderWithTickets,
  stackSticker,
  startAntChallengeSave,
  startBlenderCraft,
  startGumdropRainSave,
  startHoneystormSave,
  startMemoryMatchSession,
  startMeteorShowerSave,
  startRoboChallengeRun,
  startStickBugSave,
  swapHiveBees,
  swapHotbarSlots,
  syncUnlockedBadges,
  transformBeeWithJelly,
  unequipBeequip,
  unlockOrPlaceDigitalBee,
  USABLE_BOOST_ITEMS,
  useBoostItem,
} from './logic';
import {
  AMULET_KINDS,
  ANT_AMULET_TIERS,
  ANT_CHALLENGE_REQUIRED_BEES,
  ANT_MOB_VARIANTS,
  ANT_PASS_FREE_COOLDOWN_SEC,
  ANT_PASS_TICKET_COST,
  BACKPACKS,
  BADGE_TIER_NAMES,
  BADGES,
  BEE_MUTATION_META,
  BEE_SPECIES,
  BEE_SPECIES_LIST,
  BEEQUIPS,
  BELTS,
  BLENDER_RECIPES,
  BOOTS,
  BOSS_BY_ID,
  BOSSES,
  BUFF_META,
  COG_AMULET_TIERS,
  CRIT_CHANCE_CAP,
  DEFAULT_HOTBAR_SLOTS,
  DIGITAL_BEE_UNLOCK_REQUIREMENT,
  EGGS,
  EQUIPMENT_SETS,
  FIELD_BY_ID,
  FIELD_GATES,
  FIELD_MOB_SPAWNS,
  FIELD_NECTAR_MAP,
  FIELDS,
  GUARDS,
  GUMDROP_RAIN_COOLDOWN_SEC,
  GUMDROP_RAIN_REQUIRED_BEES,
  HASTE_BEE_BONUS_PER_STACK,
  HASTE_PLAYER_SPEED_PER_STACK,
  HASTE_PLAYER_SWING_PER_STACK,
  HONEYSTORM_COOLDOWN_SEC,
  HONEYSTORM_REQUIRED_BEES,
  INITIAL_HIVE_SLOTS,
  INSPIRE_DURATION_SEC,
  INSPIRE_MAX_DURATION_SEC,
  INSPIRE_POLLEN_MULT,
  MASKS,
  MASTERY_RANKS,
  MAX_ACTIVE_PLANTERS,
  MAX_BEE_LEVEL,
  MAX_BEEQUIP_LEVEL,
  MAX_BEEQUIP_STORAGE,
  MAX_HIVE_SLOTS,
  MEMORY_MATCH_TIERS,
  META_MILESTONES,
  METEOR_SHOWER_COOLDOWN_SEC,
  METEOR_SHOWER_REQUIRED_BEES,
  MOBS,
  MOUNTAIN_ZONE_TIERS,
  NECTAR_CAP_SEC,
  NECTARS,
  PLANTER_BY_ID,
  PLANTERS,
  POLLEN_BUFF_OVERALL_CAP,
  POLLEN_BUFF_SOFT_CAP,
  POLLEN_COLOR_CATEGORY_CAP,
  POLLEN_MARKS_CATEGORY_CAP,
  REGULAR_BEE_SPECIES_LIST,
  ROBO_DRIVE_OFFERS,
  ROBO_MOBS,
  ROBO_PASS_COOLDOWN_SEC,
  ROBO_PASS_TICKET_COST,
  ROBO_REQUIRED_BEES,
  ROBO_UPGRADES,
  SPECIAL_SHOP_ITEMS,
  SPROUT_TIERS,
  SPRINKLERS,
  STAR_TREAT_COST_TICKETS,
  STICK_BUG_COOLDOWN_SEC,
  STICK_BUG_REQUIRED_BEES,
  STICKERS,
  STICKER_BY_ID,
  getStickerTicketPrice,
  TOKEN_META,
  TOOLS,
  WAX_SHOP_OFFERS,
  WORLD_HALF_SIZE,
} from './catalog';

test('backpack capacity starts at 200 (Сумка) and stops gathering when full', () => {
  const s = createInitialSaveState();
  assert.equal(getBackpackCapacity(s), 200);
  assert.equal(isBackpackFull(s), false);

  const r1 = addPollen(s, 140, 'white');
  assert.equal(r1.added, 140);
  assert.equal(r1.state.pollen, 140);
  assert.equal(r1.state.stats.pollenByColor.white, 140);
  assert.equal(r1.isFull, false);

  const r2 = addPollen(r1.state, 100, 'blue');
  assert.equal(r2.added, 60);
  assert.equal(r2.overflow, 40);
  assert.equal(r2.state.pollen, 200);
  assert.equal(r2.state.stats.pollenByColor.blue, 60);
  assert.equal(r2.isFull, true);
  assert.equal(isBackpackFull(r2.state), true);

  const r3 = addPollen(r2.state, 50, 'red');
  assert.equal(r3.added, 0);
  assert.equal(r3.state.pollen, 200);
});

test('colored pollen batch tracks white/blue/red accurately and clamps proportionally at capacity', () => {
  let s = createInitialSaveState();
  s = { ...s, pollen: 150 };

  const res = addColoredPollenBatch(s, { white: 40, blue: 40, red: 20 });
  assert.equal(Math.round(res.added), 50);
  assert.equal(Math.round(res.addedByColor.white), 20);
  assert.equal(Math.round(res.addedByColor.blue), 20);
  assert.equal(Math.round(res.addedByColor.red), 10);
  assert.equal(res.isFull, true);
});

test('buying and equipping backpacks scales capacity x3-5 per tier', () => {
  let s = createInitialSaveState();
  s = { ...s, honey: 200_000_000 };

  for (let i = 1; i < BACKPACKS.length; i++) {
    const prevCap = BACKPACKS[i - 1].capacity;
    const cur = BACKPACKS[i];
    assert.ok(
      cur.capacity / prevCap >= 3.5 && cur.capacity / prevCap <= 4.5,
      `${cur.id} ratio should be x3.5..4.5`,
    );
    const res = buyOrEquipBackpack(s, cur.id);
    assert.equal(res.ok, true);
    assert.equal(res.bought, true);
    s = res.state;
    assert.equal(getBackpackCapacity(s), cur.capacity);
  }

  const equipJar = buyOrEquipBackpack(s, 'jar');
  assert.equal(equipJar.ok, true);
  assert.equal(equipJar.bought, false);
  assert.equal(getBackpackCapacity(equipJar.state), 750);
});

test('tools buy, equip, scale gather coefficient, and match directional shapes', () => {
  const s = { ...createInitialSaveState(), honey: 5000 };
  const rakeRes = buyOrEquipTool(s, 'rake');
  assert.equal(rakeRes.ok, true);
  assert.equal(rakeRes.bought, true);
  assert.ok(getGatherCoefficient(rakeRes.state) > getGatherCoefficient(s));

  const scoop = TOOLS[0];
  assert.equal(isPointInToolZone(0, 0, 0, scoop, 60, 0), true);
  assert.equal(isPointInToolZone(0, 0, 0, scoop, -60, 0), false);

  const magnet = TOOLS.find((t) => t.id === 'magnet')!;
  assert.equal(isPointInToolZone(0, 0, 0, magnet, -90, 0), true);
  assert.equal(isPointInToolZone(0, 0, 0, magnet, 0, 100), true);
});

test('hive conversion rate and pollen->honey conversion scale with bees and honey mark stacks', () => {
  let s = createInitialSaveState();
  s = {
    ...s,
    pollen: 120,
    honey: 5000,
    bees: [
      ...s.bees,
      { uid: 'b-honey', speciesId: 'honey', level: 1 },
    ],
  };

  let buffs = createInitialActiveBuffs();
  buffs = applyBuffStack(buffs, 'honey_mark', 10);
  buffs = applyBuffStack(buffs, 'honey_mark', 11);
  assert.equal(getActiveBuffStacks(buffs, 'honey_mark', 12), 2);
  assert.ok(getConvertRatePerSec(s, buffs, 12) > getConvertRatePerSec(s));

  const conv = convertPollenAmount(s, 50, buffs, 12);
  assert.equal(conv.pollenUsed, 50);
  assert.ok(conv.honeyGained >= 75);
  assert.equal(conv.state.pollen, 70);
});

test('catalog includes 18 regular bee species across 5 rarities plus event bees with color match bonus', () => {
  assert.equal(REGULAR_BEE_SPECIES_LIST.length, 18);
  const rarities = new Set(REGULAR_BEE_SPECIES_LIST.map((b) => b.rarity));
  assert.deepEqual(
    [...rarities].sort(),
    ['common', 'epic', 'legendary', 'mythic', 'rare'],
  );
  assert.ok(BEE_SPECIES_LIST.some((b) => b.rarity === 'event'));

  for (const requiredId of [
    'basic',
    'bomber',
    'brave',
    'bumble',
    'cool',
    'hasty',
    'looker',
    'rad',
    'rascal',
    'stubborn',
    'bubble',
  ] as const) {
    assert.ok(requiredId in BEE_SPECIES, `missing species ${requiredId}`);
  }

  assert.equal(getBeeFlowerColorMultiplier(BEE_SPECIES.rad.color, 'red'), 1.5);
  assert.equal(getBeeFlowerColorMultiplier(BEE_SPECIES.rad.color, 'blue'), 1.0);
  assert.equal(getBeeFlowerColorMultiplier(BEE_SPECIES.cool.color, 'blue'), 1.5);
  assert.equal(getBeeFlowerColorMultiplier(BEE_SPECIES.stubborn.color, 'white'), 1.5);
  assert.equal(getBeeFlowerColorMultiplier(BEE_SPECIES.basic.color, 'red'), 1.0);
});

test('5 egg types roll rarities by probability, scale price, and respect 10..60 hive slots', () => {
  assert.equal(EGGS.length, 5);
  assert.equal(rollBeeFromEgg('mythic_egg', 0.5, 0.2, 0.99).species.rarity, 'mythic');
  assert.equal(rollBeeFromEgg('diamond_egg', 0.5, 0.1, 0.99).species.rarity, 'legendary');
  assert.equal(rollBeeFromEgg('silver_egg', 0.1, 0.1, 0.99).species.rarity, 'rare');
  assert.equal(rollBeeFromEgg('basic_egg', 0.1, 0.1, 0.001).gifted, true);

  let s = { ...createInitialSaveState(), honey: 1_000_000 };
  assert.equal(s.hiveSlots, INITIAL_HIVE_SLOTS);
  assert.equal(INITIAL_HIVE_SLOTS, 10);
  const p1 = getEggPrice(s, 'basic_egg');

  // Fill remaining 9 starter slots (total 10 bees)
  for (let i = 0; i < INITIAL_HIVE_SLOTS - 1; i++) {
    const res = buyAndHatchEgg(s, 'basic_egg', undefined, 0.2, 0.0, 0.99);
    assert.equal(res.ok, true);
    assert.ok(res.hatchResult);
    s = res.state;
  }
  assert.equal(s.bees.length, 10);
  assert.ok(getEggPrice(s, 'basic_egg') > p1);

  // 11th bee blocked until buying a hive slot
  const blocked = buyAndHatchEgg(s, 'basic_egg');
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'hive_full');

  // Buy a hive slot and hatch 11th bee
  const slotCost = getHiveSlotCost(s.hiveSlots);
  assert.ok(slotCost > 0);
  const slotRes = buyHiveSlot(s);
  assert.equal(slotRes.ok, true);
  assert.equal(slotRes.state.hiveSlots, 11);
  s = slotRes.state;

  const res11 = buyAndHatchEgg(s, 'silver_egg', undefined, 0.1, 0.2, 0.99);
  assert.equal(res11.ok, true);
  assert.equal(res11.state.bees.length, 11);

  // Hive caps cleanly at MAX_HIVE_SLOTS = 60
  assert.equal(MAX_HIVE_SLOTS, 60);
  const maxState = { ...s, hiveSlots: MAX_HIVE_SLOTS };
  assert.equal(buyHiveSlot(maxState).ok, false);
});

test('treats level bees from 1 to 25 (XP multiple of 10) and star treats grant Gifted glow & 1.5x bonus', () => {
  for (let lvl = 1; lvl < MAX_BEE_LEVEL; lvl++) {
    assert.equal(getBeeXpForNextLevel(lvl) % 10, 0, `level ${lvl} XP must be divisible by 10`);
  }
  let s = { ...createInitialSaveState(), honey: 500_000, tickets: 500 };
  const uid = s.bees[0].uid;

  const packRes = buyTreatsPack(s, 5000);
  assert.equal(packRes.ok, true);
  s = packRes.state;

  const feed1 = feedBeeTreats(s, uid, 10);
  assert.equal(feed1.ok, true);
  assert.ok(feed1.state.bees[0].level >= 2);
  s = feed1.state;

  // Feeding huge amount caps at level 25 and doesn't waste extra treats
  const bigPack = buyTreatsPack(s, 500_000, 100);
  s = { ...bigPack.state, treats: 500_000 };
  const feedMax = feedBeeTreats(s, uid, 500_000);
  assert.equal(feedMax.ok, true);
  assert.equal(feedMax.state.bees[0].level, MAX_BEE_LEVEL);
  assert.ok(feedMax.treatsUsed < 500_000);

  // Gifted bonus (x1.5 power & convert on bee)
  const basePow = getBeePowerMultiplier(feedMax.state.bees[0]);
  const baseConvert = getConvertRatePerSec(feedMax.state);
  const starRes = buyStarTreat(feedMax.state);
  assert.equal(starRes.ok, true);
  assert.equal(starRes.state.tickets, feedMax.state.tickets - STAR_TREAT_COST_TICKETS);
  const giftedRes = giveBeeStarTreat(starRes.state, uid);
  assert.equal(giftedRes.ok, true);
  assert.equal(giftedRes.state.bees[0].gifted, true);
  assert.ok(Math.abs(getBeePowerMultiplier(giftedRes.state.bees[0]) / basePow - 1.5) < 1e-9);
  const giftedConvert = getConvertRatePerSec(giftedRes.state);
  const expectedBeeConvertDelta =
    0.5 *
    (BEE_CONVERT_BASE + (MAX_BEE_LEVEL - 1) * BEE_CONVERT_PER_LEVEL) *
    (1 + BEE_CONVERT_SWARM_BONUS_PER_BEE);
  assert.ok(Math.abs((giftedConvert - baseConvert) - expectedBeeConvertDelta) <= 1);
});

test('all 9 stacking buff tokens and crit stats compute cleanly', () => {
  let buffs = createInitialActiveBuffs();
  buffs = applyBuffStack(buffs, 'focus', 10);
  buffs = applyBuffStack(buffs, 'focus', 11);
  buffs = applyBuffStack(buffs, 'melody', 11);
  buffs = applyBuffStack(buffs, 'blue_boost', 11);
  buffs = applyBuffStack(buffs, 'pollen_mark', 11);
  buffs = applyBuffStack(buffs, 'inspire', 11);

  const entries = getBuffHudEntries(buffs, 12);
  assert.equal(entries.length, 5);

  const crit = getCritStats(buffs, createInitialSaveState().bees, 12);
  assert.ok(crit.critChance > 0.1);
  assert.ok(crit.critMultiplier >= 2.5);

  const blueMult = getColorPollenBuffMultiplier(buffs, 'blue', 12);
  const redMult = getColorPollenBuffMultiplier(buffs, 'red', 12);
  assert.ok(blueMult > redMult);
});

test('world contains all 17 BSS fields inside 5120x5120 map without overlaps and preserves required pollen colors', () => {
  assert.equal(FIELDS.length, 17);
  const expectedNames = [
    'Подсолнух',
    'Одуванчик',
    'Гриб',
    'Синий цветок',
    'Клевер',
    'Паук',
    'Клубника',
    'Бамбук',
    'Ананас',
    'Пень',
    'Тыква',
    'Кактус',
    'Сосновый лес',
    'Роза',
    'Кокос',
    'Вершина горы',
    'Перцовое',
  ];
  for (const name of expectedNames) {
    assert.ok(
      FIELDS.some((f) => f.shortName === name),
      `missing field ${name}`,
    );
  }

  for (const f of FIELDS) {
    assert.ok(f.cx - f.halfW >= -WORLD_HALF_SIZE);
    assert.ok(f.cx + f.halfW <= WORLD_HALF_SIZE);
    assert.ok(f.cy - f.halfH >= -WORLD_HALF_SIZE);
    assert.ok(f.cy + f.halfH <= WORLD_HALF_SIZE);
  }

  for (let i = 0; i < FIELDS.length; i++) {
    for (let j = i + 1; j < FIELDS.length; j++) {
      const a = FIELDS[i];
      const b = FIELDS[j];
      const overlapX = Math.abs(a.cx - b.cx) < a.halfW + b.halfW;
      const overlapY = Math.abs(a.cy - b.cy) < a.halfH + b.halfH;
      assert.equal(
        overlapX && overlapY,
        false,
        `fields ${a.id} and ${b.id} overlap`,
      );
    }
  }

  assert.equal(getField('mushroom').dominantColor, 'red');
  assert.equal(getField('strawberry').dominantColor, 'red');
  assert.equal(getField('rose').dominantColor, 'red');
  assert.equal(getField('pepper').dominantColor, 'red');
  assert.equal(getField('pepper').requiredBees, 35);
  assert.equal(getField('blue_flower').dominantColor, 'blue');
  assert.equal(getField('bamboo').dominantColor, 'blue');
  assert.equal(getField('dandelion').dominantColor, 'white');
  assert.equal(getField('sunflower').dominantColor, 'white');
  assert.equal(getField('spider').dominantColor, 'white');
  assert.equal(pickFlowerPollenColor(getField('spider'), 0.7), 'white');
  assert.equal(getField('pineapple').dominantColor, 'white');
  assert.equal(getField('coconut').dominantColor, 'white');
  assert.equal(getField('coconut').requiredBees, 25);
  assert.equal(getField('clover').dominantColor, 'mixed');
  assert.equal(getField('cactus').dominantColor, 'mixed');
  assert.equal(getField('cactus').requiredBees, 15);

  assert.equal(getFieldAt(0, 950)?.id, 'dandelion');
  assert.equal(getFieldAt(-2025, -3300)?.id, 'cactus');
  assert.equal(getFieldAt(-3150, 3450)?.id, 'coconut');
  assert.equal(getFieldAt(1900, -3875)?.id, 'pepper');

  // Verify every field stays strictly inside WORLD_HALF_SIZE and no two fields overlap
  for (let i = 0; i < FIELDS.length; i++) {
    const a = FIELDS[i];
    assert.ok(Math.abs(a.cx) + a.halfW <= WORLD_HALF_SIZE - 100);
    assert.ok(Math.abs(a.cy) + a.halfH <= WORLD_HALF_SIZE - 100);
    for (let j = i + 1; j < FIELDS.length; j++) {
      const b = FIELDS[j];
      const overlapX = Math.abs(a.cx - b.cx) < a.halfW + b.halfW;
      const overlapY = Math.abs(a.cy - b.cy) < a.halfH + b.halfH;
      assert.equal(overlapX && overlapY, false, `${a.id} overlaps ${b.id}`);
    }
  }
});

test('field gates check hive bee count against BSS thresholds 5/10/15/25/35', () => {
  assert.deepEqual([...FIELD_GATES], [5, 10, 15, 25, 35]);
  let s = createInitialSaveState();

  assert.equal(isFieldUnlocked(s, getField('dandelion')), true);
  assert.equal(isFieldUnlocked(s, getField('spider')), false);
  assert.equal(isFieldGateOpen(s, 5), false);

  const bees5 = Array.from({ length: 5 }, (_, idx) => ({
    uid: `b-${idx}`,
    speciesId: 'basic' as const,
    level: 1,
  }));
  s = { ...s, bees: bees5, hiveSlots: 5 };
  assert.equal(isFieldUnlocked(s, getField('spider')), true);
  assert.equal(isFieldUnlocked(s, getField('pineapple')), false);

  assert.ok(getTabBadgeCounts(s).map >= 3);
  s = markAllUnlockedFieldsSeen(s);
  assert.equal(getTabBadgeCounts(s).map, 0);

  s = {
    ...s,
    hiveSlots: 35,
    bees: Array.from({ length: 35 }, (_, idx) => ({
      uid: `b35-${idx}`,
      speciesId: 'basic' as const,
      level: 1,
    })),
  };
  assert.equal(isFieldUnlocked(s, getField('mountain_top')), true);
});

test('field discovery, synergies, and special flowers behave consistently', () => {
  let s = createInitialSaveState();
  const disc = discoverField(s, 'clover');
  assert.equal(disc.firstTime, true);
  assert.equal(disc.state.fieldId, 'clover');

  s = {
    ...s,
    bees: [
      { uid: '1', speciesId: 'bomber', level: 1 },
      { uid: '2', speciesId: 'shocked', level: 1 },
    ],
  };
  assert.equal(getActiveSynergies(s.bees).length, 1);
  assert.equal(sampleFlowerSpecialType(0.005, 1), 'golden');
  assert.equal(sampleFlowerSpecialType(0.95, 1), 'normal');
});

test('sprinklers buy, equip, and increase placed limit across 4 tiers', () => {
  let s = { ...createInitialSaveState(), honey: 500_000 };
  assert.equal(getCurrentSprinkler(s), null);

  for (const sp of SPRINKLERS) {
    const res = buyOrEquipSprinkler(s, sp.id);
    assert.equal(res.ok, true);
    assert.equal(res.bought, true);
    s = res.state;
    assert.equal(getCurrentSprinkler(s)?.id, sp.id);
  }

  const equipBasic = buyOrEquipSprinkler(s, 'basic_sprinkler');
  assert.equal(equipBasic.ok, true);
  assert.equal(equipBasic.bought, false);
  assert.equal(getCurrentSprinkler(equipBasic.state)?.maxPlaced, 1);
});

test('ticket consumables buy, consume, and boost color pollen, conversion, and swarm attack', () => {
  let s = { ...createInitialSaveState(), tickets: 20 };
  s = {
    ...s,
    bees: [
      ...s.bees,
      { uid: 'b-brave', speciesId: 'brave', level: 1, gifted: true },
    ],
  };

  const buyBerry = buyConsumableWithTickets(s, 'strawberry', 2);
  assert.equal(buyBerry.ok, true);
  assert.equal(buyBerry.state.tickets, 16);
  s = buyBerry.state;

  const buySeed = buyConsumableWithTickets(s, 'sunflower_seed', 1);
  assert.equal(buySeed.ok, true);
  s = buySeed.state;

  const buyStinger = buyConsumableWithTickets(s, 'stinger', 1);
  assert.equal(buyStinger.ok, true);
  s = buyStinger.state;

  let buffs = createInitialActiveBuffs();
  const useBerry = consumeHotbarItem(s, 'strawberry');
  assert.equal(useBerry.ok, true);
  assert.equal(useBerry.healHp, 20);
  buffs = applyBuffStack(buffs, useBerry.buffId, 10);
  s = useBerry.state;

  const useSeed = consumeHotbarItem(s, 'sunflower_seed');
  assert.equal(useSeed.ok, true);
  buffs = applyBuffStack(buffs, useSeed.buffId, 10);
  s = useSeed.state;

  const useStinger = consumeHotbarItem(s, 'stinger');
  assert.equal(useStinger.ok, true);
  buffs = applyBuffStack(buffs, useStinger.buffId, 10);
  s = useStinger.state;

  assert.ok(getColorPollenBuffMultiplier(buffs, 'red', 12) > 1.25);
  assert.ok(getConvertRatePerSec(s, buffs, 12) > getConvertRatePerSec(s));
  assert.ok(getSwarmAttackMultiplier(buffs, s.bees, 12) >= 1.7);
});

test('save v4 roundtrips cleanly and migrates legacy v3 saves without losing progress', () => {
  let s = createInitialSaveState();
  s = {
    ...s,
    honey: 900,
    pollen: 120,
    tickets: 14,
    hiveSlots: 14,
    treats: 42,
    toolId: 'rake',
    unlockedTools: ['scoop', 'rake'],
    sprinklerId: 'silver_sprinkler',
    unlockedSprinklers: ['basic_sprinkler', 'silver_sprinkler'],
    eggInventory: { silver_egg: 2 },
    items: { ...s.items, strawberry: 5, stinger: 3 },
    fieldBoosterFieldId: 'clover',
  };
  const raw = serializeSaveState(s, 1_700_000_000_000);
  const restored = deserializeSaveState(raw);
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.equal(restored.lastSavedAtMs, 1_700_000_000_000);
  assert.equal(restored.honey, 900);
  assert.equal(restored.pollen, 120);
  assert.equal(restored.tickets, 14);
  assert.equal(restored.hiveSlots, 14);
  assert.equal(restored.treats, 42);
  assert.equal(restored.toolId, 'rake');
  assert.equal(restored.sprinklerId, 'silver_sprinkler');
  assert.equal(restored.eggInventory.silver_egg, 2);
  assert.equal(restored.items.strawberry, 5);
  assert.equal(restored.items.stinger, 3);
  assert.equal(restored.inventory.silver_egg, 2);
  assert.equal(restored.inventory.treat, 42);
  assert.equal(restored.fieldBoosterFieldId, 'clover');
  assert.deepEqual(restored.stats.pollenByColor, { white: 0, blue: 0, red: 0 });

  const legacyV3 = JSON.stringify({
    saveVersion: 3,
    honey: 1200,
    pollen: 5000,
    netId: 'none',
    biomeId: 'sunflower_grove',
    bees: [
      { uid: 'legacy-1', speciesId: 'royal', level: 4, tier: 2 },
    ],
    stats: {
      totalPollen: 8000,
      totalHoney: 6000,
      netSwings: 42,
    },
    muted: true,
  });

  const migrated = deserializeSaveState(legacyV3);
  assert.equal(migrated.saveVersion, SAVE_VERSION);
  assert.equal(migrated.honey, 1200);
  assert.equal(migrated.pollen, 200);
  assert.equal(migrated.tickets, 5);
  assert.equal(migrated.hiveSlots, INITIAL_HIVE_SLOTS);
  assert.equal(migrated.backpackId, 'pouch');
  assert.equal(migrated.toolId, 'scoop');
  assert.equal(migrated.maskId, null);
  assert.equal(migrated.bootsId, null);
  assert.equal(migrated.beltId, null);
  assert.deepEqual(migrated.unlockedMasks, []);
  assert.deepEqual(migrated.unlockedBoots, []);
  assert.deepEqual(migrated.unlockedBelts, []);
  assert.equal(migrated.fieldId, 'dandelion');
  assert.equal(migrated.bees[0].level, 6);
  assert.equal(migrated.stats.toolSwings, 42);
  assert.equal(migrated.stats.pollenByColor.white, 8000);
  assert.equal(migrated.muted, true);
  assert.deepEqual(migrated.planters, []);
  assert.deepEqual(migrated.nectars, {});
  assert.deepEqual(migrated.beequips, []);
  assert.deepEqual(migrated.achievements, { unlockedIds: [], claimedIds: [] });
});

test('Phase 5 masks, boots, and belts apply bonuses, clamp defense, update stat summary, and persist in v4 saves', () => {
  assert.equal(MASKS.length, 6);
  assert.equal(BOOTS.length, 4);
  assert.equal(BELTS.length, 4);
  assert.equal(GUARDS.length, 5);

  let s = { ...createInitialSaveState(), honey: 1_000_000 };
  const baseCap = getBackpackCapacity(s);
  const baseGather = getGatherCoefficient(s);
  const baseConvert = getConvertRatePerSec(s);
  const baseSummary = getPlayerStatSummary(s);

  // Insufficient honey check
  const broke = buyOrEquipMask(createInitialSaveState(), 'gummy_mask');
  assert.equal(broke.ok, false);

  // Buy & equip mask, boots, belt
  const maskRes = buyOrEquipMask(s, 'gummy_mask');
  assert.equal(maskRes.ok, true);
  assert.equal(maskRes.bought, true);
  s = maskRes.state;

  const bootsRes = buyOrEquipBoots(s, 'coconut_clogs');
  assert.equal(bootsRes.ok, true);
  assert.equal(bootsRes.bought, true);
  s = bootsRes.state;

  const beltRes = buyOrEquipBelt(s, 'petal_belt');
  assert.equal(beltRes.ok, true);
  assert.equal(beltRes.bought, true);
  s = beltRes.state;

  assert.equal(s.stats.upgradesBought, 3);

  // Re-equipping an already-owned mask costs no honey and switches active mask
  const fireRes = buyOrEquipMask(s, 'fire_mask');
  assert.equal(fireRes.ok, true);
  assert.equal(fireRes.bought, true);
  s = fireRes.state;
  const honeyBeforeSwitch = s.honey;
  const switchBack = buyOrEquipMask(s, 'gummy_mask');
  assert.equal(switchBack.ok, true);
  assert.equal(switchBack.bought, false);
  assert.equal(switchBack.state.honey, honeyBeforeSwitch);
  s = switchBack.state;

  const bonuses = getEquipmentBonuses(s);
  assert.ok(bonuses.capacityBonus > 0);
  assert.ok(bonuses.defenseBonus > 0 && bonuses.defenseBonus <= 0.68);
  assert.equal(bonuses.maxHpBonus, Math.round(bonuses.defenseBonus * 120));

  assert.ok(getBackpackCapacity(s) > baseCap);
  assert.ok(getGatherCoefficient(s) > baseGather);
  assert.ok(getConvertRatePerSec(s) > baseConvert);

  const buffs = createInitialActiveBuffs();
  assert.ok(getColorPollenBuffMultiplier(buffs, 'white', 0, s) > 1.0);
  assert.ok(getSwarmAttackMultiplier(buffs, s.bees, 0, s) > 1.0);

  const summary = getPlayerStatSummary(s, buffs, 0);
  assert.ok(summary.speedMult > baseSummary.speedMult);
  assert.ok(summary.maxHp > 100);
  assert.ok(summary.attackMult > baseSummary.attackMult);
  assert.ok(summary.whiteMult > baseSummary.whiteMult);

  // Affordable gear increments shop badge
  const affordable = getTabBadgeCounts({ ...createInitialSaveState(), honey: 25_000 });
  assert.ok(affordable.shop > 0);

  // Roundtrip save preserves equipped and unlocked gear
  const restored = deserializeSaveState(serializeSaveState(s));
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.equal(restored.maskId, 'gummy_mask');
  assert.equal(restored.bootsId, 'coconut_clogs');
  assert.equal(restored.beltId, 'petal_belt');
  assert.equal(restored.unlockedMasks.includes('fire_mask'), true);
  assert.equal(restored.unlockedMasks.includes('gummy_mask'), true);
  assert.equal(restored.unlockedBoots.includes('coconut_clogs'), true);
  assert.equal(restored.unlockedBelts.includes('petal_belt'), true);
});

test('Phase 0 gifted bonuses cover all 18 species, do not stack duplicates, and integrate into formulas', () => {
  assert.equal(REGULAR_BEE_SPECIES_LIST.length, 18);

  // Non-gifted bees contribute zero gifted bonuses
  const nonGifted = REGULAR_BEE_SPECIES_LIST.map((sp, i) => ({
    uid: `ng-${i}`,
    speciesId: sp.id,
    level: 3,
    gifted: false,
  }));
  const noneSummary = getGiftedBonuses(nonGifted);
  assert.equal(noneSummary.uniqueGiftedSpeciesCount, 0);
  assert.equal(noneSummary.pollenBonus, 0);
  assert.equal(noneSummary.capacityBonus, 0);

  // Each individual species grants at least one gifted bonus and matches uniqueGiftedSpeciesCount === 1
  for (const sp of REGULAR_BEE_SPECIES_LIST) {
    const single = [{ uid: `g-${sp.id}`, speciesId: sp.id, level: 1, gifted: true }];
    const singleBonuses = getGiftedBonuses(single);
    assert.equal(singleBonuses.uniqueGiftedSpeciesCount, 1);

    const numericBonusSum =
      singleBonuses.pollenBonus +
      singleBonuses.whitePollenBonus +
      singleBonuses.bluePollenBonus +
      singleBonuses.redPollenBonus +
      singleBonuses.capacityBonus +
      singleBonuses.blueCapacityBonus +
      singleBonuses.convertRateBonus +
      singleBonuses.playerSpeedBonus +
      singleBonuses.swarmGatherSpeedBonus +
      singleBonuses.beeAttackBonus +
      singleBonuses.critChanceBonus +
      singleBonuses.critPowerBonus +
      singleBonuses.bombPollenBonus +
      singleBonuses.redBombPollenBonus +
      singleBonuses.blueAbilityPollenBonus +
      singleBonuses.markPowerBonus +
      singleBonuses.shockedChainBonus;
    assert.ok(numericBonusSum > 0, `${sp.id} gifted hive bonus must be non-zero`);

    // Duplicate gifted of the same species does not stack
    const duplicate = [
      { uid: `g1-${sp.id}`, speciesId: sp.id, level: 1, gifted: true },
      { uid: `g2-${sp.id}`, speciesId: sp.id, level: 2, gifted: true },
    ];
    const dupBonuses = getGiftedBonuses(duplicate);
    assert.equal(dupBonuses.uniqueGiftedSpeciesCount, 1);
    assert.deepEqual(dupBonuses, singleBonuses);
  }

  // All 18 unique gifted species integrate into formulas
  const all18Gifted = REGULAR_BEE_SPECIES_LIST.map((sp, i) => ({
    uid: `all-${i}`,
    speciesId: sp.id,
    level: 1,
    gifted: true,
  }));
  const fullBonuses = getGiftedBonuses(all18Gifted);
  assert.equal(fullBonuses.uniqueGiftedSpeciesCount, 18);
  assert.ok(Math.abs(fullBonuses.swarmUniqueGatherBonus - 18 * 0.04) < 1e-6);

  const baseState = createInitialSaveState();
  const giftedState = { ...baseState, bees: all18Gifted, hiveSlots: 18 };
  assert.ok(getBackpackCapacity(giftedState) > getBackpackCapacity(baseState));
  assert.ok(getGatherCoefficient(giftedState) > getGatherCoefficient(baseState));
  assert.ok(getConvertRatePerSec(giftedState) > getConvertRatePerSec(baseState));
  assert.ok(getSwarmAttackMultiplier(undefined, all18Gifted, 0) > 1.0);
  const crit = getCritStats(undefined, all18Gifted, 0);
  assert.ok(crit.critChance > 0.03);
  assert.ok(crit.critMultiplier > 1.5);

  const summary = getPlayerStatSummary(giftedState);
  assert.ok(summary.speedMult > getPlayerStatSummary(baseState).speedMult);
  assert.ok(summary.whiteMult > 1.0);
  assert.ok(summary.blueMult > 1.0);
  assert.ok(summary.redMult > 1.0);
});

test('Phase 0 unified ItemId inventory syncs legacy containers and handles realtime helpers', () => {
  let s = createInitialSaveState(10_000);
  assert.equal(getItemCount(s, 'treat'), 5);
  assert.equal(getItemCount(s, 'strawberry'), 2);
  assert.equal(getItemCount(s, 'silver_egg'), 0);

  s = addInventoryItem(s, 'silver_egg', 2);
  s = addInventoryItem(s, 'treat', 10);
  s = addInventoryItem(s, 'strawberry', 3);
  assert.equal(s.eggInventory.silver_egg, 2);
  assert.equal(s.treats, 15);
  assert.equal(s.items.strawberry, 5);
  assert.equal(s.inventory.silver_egg, 2);
  assert.equal(s.inventory.treat, 15);
  assert.equal(s.inventory.strawberry, 5);

  const failConsume = consumeInventoryItem(s, 'silver_egg', 5);
  assert.equal(failConsume.ok, false);
  assert.equal(failConsume.state.eggInventory.silver_egg, 2);

  const okConsume = consumeInventoryItem(s, 'silver_egg', 2);
  assert.equal(okConsume.ok, true);
  assert.equal(getItemCount(okConsume.state, 'silver_egg'), 0);
  assert.equal(okConsume.state.eggInventory.silver_egg, undefined);
  assert.equal(okConsume.state.inventory.silver_egg, undefined);

  assert.equal(clampNowMs(-5, 100), 100);
  assert.equal(clampNowMs(1234.9), 1234);
  assert.equal(getElapsedSeconds(1000, 6000), 5);
  assert.equal(getElapsedSeconds(6000, 1000), 0);
  assert.equal(getRemainingSeconds(1000, 30, 11_000), 20);
  assert.equal(isCooldownReady(1000, 30, 31_000), true);
  assert.equal(computeOfflineElapsedSeconds(1_000, 100_000_000, 3600), 3600);
});

test('Phase 0 v4->v5 migration and malformed save sanitization preserve data safely', () => {
  const legacyV4 = JSON.stringify({
    saveVersion: 4,
    honey: 42_500,
    pollen: 190,
    tickets: 28,
    backpackId: 'jar',
    unlockedBackpacks: ['pouch', 'jar'],
    toolId: 'rake',
    unlockedTools: ['scoop', 'rake'],
    maskId: 'honey_mask',
    unlockedMasks: ['honey_mask'],
    treats: 17,
    starTreats: 1,
    eggInventory: { gold_egg: 2 },
    items: { strawberry: 4, blueberry: 1, pineapple: 0, sunflower_seed: 2, stinger: 3 },
    bees: [
      { uid: 'b-1', speciesId: 'basic', level: 3, xp: 12, gifted: true },
      { uid: 'b-2', speciesId: 'honey', level: 2, xp: 5 },
    ],
    hiveSlots: 7,
    fieldId: 'clover',
  });

  const migratedV4 = deserializeSaveState(legacyV4);
  assert.equal(migratedV4.saveVersion, SAVE_VERSION);
  assert.equal(migratedV4.honey, 42_500);
  assert.equal(migratedV4.pollen, 190);
  assert.equal(migratedV4.tickets, 28);
  assert.equal(migratedV4.backpackId, 'jar');
  assert.equal(migratedV4.maskId, 'honey_mask');
  assert.equal(migratedV4.treats, 17);
  assert.equal(migratedV4.starTreats, 1);
  assert.equal(migratedV4.eggInventory.gold_egg, 2);
  assert.equal(migratedV4.inventory.gold_egg, 2);
  assert.equal(migratedV4.inventory.star_treat, 1);
  assert.equal(migratedV4.items.stinger, 3);
  assert.equal(migratedV4.bees[0].gifted, true);
  assert.deepEqual(migratedV4.planters, []);
  assert.deepEqual(migratedV4.nectars, {});
  assert.deepEqual(migratedV4.events, {});
  assert.deepEqual(migratedV4.beequips, []);
  assert.deepEqual(migratedV4.achievements, { unlockedIds: [], claimedIds: [] });

  // Malformed/partial JSON sanitization
  const corrupt = deserializeSaveState('{not valid json');
  assert.equal(corrupt.saveVersion, SAVE_VERSION);
  assert.equal(corrupt.backpackId, 'pouch');

  const dirtyV5 = deserializeSaveState(
    JSON.stringify({
      saveVersion: 5,
      planters: [null, { slot: 0, planterId: 'paper', fieldId: 'clover', durationSec: 60, progressSec: 10 }, { slot: 1, planterId: 'bad', fieldId: 'unknown_field' }],
      nectars: { comforting: 120, invalid_nectar: 50, satisfying: -10 },
      beequips: [{ uid: 'bq-1', beequipId: 'thimble', equippedBeeUid: 'b-1', level: 2 }, { bad: true }],
      achievements: { unlockedIds: ['first_honey', 123], claimedIds: ['first_honey'] },
    }),
  );
  assert.equal(dirtyV5.planters?.length, 1);
  assert.equal(dirtyV5.planters?.[0]?.fieldId, 'clover');
  assert.deepEqual(dirtyV5.nectars, { comforting: 120 });
  assert.equal(dirtyV5.beequips?.length, 1);
  assert.deepEqual(dirtyV5.achievements, {
    unlockedIds: ['first_honey'],
    claimedIds: ['first_honey'],
  });
});

test('Phase 1 catalog covers 9 mobs, 7 bosses, and valid field mob spawns', () => {
  assert.equal(Object.keys(MOBS).length, 9);
  for (const kind of ['ant', 'cave_monster', 'mini_crab'] as const) {
    assert.ok(kind in MOBS, `missing mob ${kind}`);
  }

  for (const sp of FIELD_MOB_SPAWNS) {
    const field = getField(sp.fieldId);
    assert.ok(field, `invalid mob spawn field ${sp.fieldId}`);
    assert.ok(sp.kind in MOBS, `invalid mob kind ${sp.kind}`);
  }

  assert.equal(BOSSES.length, 7);
  for (const kind of [
    'king_beetle',
    'tunnel_golem',
    'commando_chick',
    'stump_snail',
    'coconut_crab',
    'mondo_chick',
    'vicious_bee',
  ] as const) {
    assert.ok(kind in BOSS_BY_ID, `missing boss ${kind}`);
  }
  assert.equal(BOSS_BY_ID.vicious_bee.spawnMode, 'stinger');
  assert.equal(BOSS_BY_ID.coconut_crab.requiredBees, 25);
  assert.equal(BOSS_BY_ID.mondo_chick.requiredBees, 35);
});

test('Phase 1 combat helpers scale HP, phase 2 strikes, rogue field selection, drops, and save sanitization', () => {
  assert.equal(getScaledBossMaxHp(1000, 1), 1000);
  assert.equal(getScaledBossMaxHp(1000, 2), 1450);

  assert.equal(getBossPhase(600, 1000), 1);
  assert.equal(getBossPhase(500, 1000), 2);
  assert.equal(getBossPhase(1, 1000), 2);

  assert.equal(computeBossStrikeDamage(40, 1, 1.35), 40);
  assert.equal(computeBossStrikeDamage(40, 2, 1.35), 54);

  const lvl2Rewards = computeBossRewards(BOSS_BY_ID.coconut_crab, 2);
  assert.ok(lvl2Rewards.honey > BOSS_BY_ID.coconut_crab.rewardHoney);
  assert.equal(lvl2Rewards.itemId, 'tropical_drink');
  assert.ok(lvl2Rewards.itemCount >= 2);

  // Starter state has only 1 bee (0-gate fields unlocked): rogue field never picks locked fields
  const starter = createInitialSaveState();
  for (const r of [0, 0.25, 0.5, 0.99]) {
    const picked = pickRogueField(starter, ['coconut', 'pepper', 'clover', 'dandelion'], r);
    assert.equal(isFieldGateOpen(starter, picked.requiredBees), true);
  }

  // Applying boss defeat rewards grants honey, treats, tickets, item drops, stats, and rogue timestamps
  const viciousKill = applyBossDefeatRewards(starter, BOSS_BY_ID.vicious_bee, 1, 1_700_000_555_000);
  assert.ok(viciousKill.state.honey > starter.honey);
  assert.ok(getItemCount(viciousKill.state, 'stinger') >= 3);
  assert.equal(viciousKill.state.stats.bossesByKind?.vicious_bee, 1);
  assert.equal(viciousKill.state.events?.lastViciousAtMs, 1_700_000_555_000);

  // Kill-count sanitization drops invalid keys and clamps negative counts
  const sanitized = deserializeSaveState(
    JSON.stringify({
      saveVersion: 5,
      stats: {
        mobsByKind: { ant: 4, bogus_mob: 9, ladybug: -2 },
        bossesByKind: { coconut_crab: 2, fake_boss: 5, vicious_bee: -1 },
      },
    }),
  );
  assert.deepEqual(sanitized.stats.mobsByKind, { ant: 4 });
  assert.deepEqual(sanitized.stats.bossesByKind, { coconut_crab: 2 });
});

test('Phase 2 catalog covers 5 nectars, all 17 fields mapped, 6 planters, 14 blender recipes, and 18 boost items', () => {
  assert.equal(NECTARS.length, 5);
  assert.equal(PLANTERS.length, 6);
  assert.equal(BLENDER_RECIPES.length, 14);
  assert.equal(USABLE_BOOST_ITEMS.length, 18);

  for (const field of FIELDS) {
    assert.ok(field.id in FIELD_NECTAR_MAP, `field ${field.id} missing nectar mapping`);
  }
});

test('Phase 2 planters lifecycle: buy consumable & reusable, plant constraints, growth, boost, and harvest', () => {
  let s = createInitialSaveState(10_000);
  s = { ...s, honey: 100_000, tickets: 20 };

  // Buy 2 consumable paper planters
  const b1 = buyPlanter(s, 'paper');
  assert.equal(b1.ok, true);
  const b2 = buyPlanter(b1.state, 'paper');
  assert.equal(b2.ok, true);
  assert.equal(getPlanterOwnedCount(b2.state, 'paper'), 2);

  // Buy reusable plastic planter (cannot buy a duplicate)
  const bp1 = buyPlanter(b2.state, 'plastic');
  assert.equal(bp1.ok, true);
  const bpDup = buyPlanter(bp1.state, 'plastic');
  assert.equal(bpDup.ok, false);
  s = bp1.state;

  // Cannot buy candy planter without 5 gumdrops
  assert.equal(buyPlanter(s, 'candy').ok, false);
  s = addInventoryItem(s, 'gumdrops', 5);
  const bc1 = buyPlanter(s, 'candy');
  assert.equal(bc1.ok, true);
  assert.equal(getItemCount(bc1.state, 'gumdrops'), 0);
  s = bc1.state;

  // Locked field blocks planting
  const lockedAttempt = plantPlanter(s, 'paper', 'coconut', 10_000);
  assert.equal(lockedAttempt.ok, false);

  // Plant paper on clover, plastic on blue_flower, candy on sunflower
  const p1 = plantPlanter(s, 'paper', 'clover', 10_000);
  assert.equal(p1.ok, true);
  assert.equal(getPlanterOwnedCount(p1.state, 'paper'), 1);

  // Cannot plant a second planter on clover
  assert.equal(plantPlanter(p1.state, 'plastic', 'clover', 10_000).ok, false);

  const p2 = plantPlanter(p1.state, 'plastic', 'blue_flower', 10_000);
  assert.equal(p2.ok, true);
  // Reusable stays at 1 in inventory while planted, cannot plant a second plastic
  assert.equal(getPlanterOwnedCount(p2.state, 'plastic'), 1);
  assert.equal(isPlanterPlanted(p2.state, 'plastic'), true);
  assert.equal(plantPlanter(p2.state, 'plastic', 'dandelion', 10_000).ok, false);

  const p3 = plantPlanter(p2.state, 'candy', 'sunflower', 10_000);
  assert.equal(p3.ok, true);
  assert.equal((p3.state.planters ?? []).length, MAX_ACTIVE_PLANTERS);

  // Max 3 active planters enforced
  assert.equal(plantPlanter(p3.state, 'paper', 'dandelion', 10_000).ok, false);

  // Advance planters: candy on white field (sunflower) grows 1.25x faster
  let grown = advancePlanters(p3.state, 20);
  const paperEntry = grown.planters!.find((e) => e.planterId === 'paper')!;
  const candyEntry = grown.planters!.find((e) => e.planterId === 'candy')!;
  assert.equal(paperEntry.progressSec, 20);
  assert.equal(candyEntry.progressSec, 25);

  // Field gather boost accelerates planters on that field
  grown = boostPlantersOnField(grown, 'clover', 15);
  assert.equal(grown.planters!.find((e) => e.slot === paperEntry.slot)!.progressSec, 35);

  // Cannot harvest before ready
  assert.equal(harvestPlanter(grown, paperEntry.slot, 0.2).ok, false);

  // Finish growth & harvest
  grown = advancePlanters(grown, PLANTER_BY_ID.candy.durationSec);
  const readyPaper = grown.planters!.find((e) => e.slot === paperEntry.slot)!;
  assert.equal(isPlanterReady(readyPaper), true);

  const harvestedPaper = harvestPlanter(grown, paperEntry.slot, 0.2);
  assert.equal(harvestedPaper.ok, true);
  assert.equal(harvestedPaper.nectarKind, FIELD_NECTAR_MAP.clover);
  assert.ok(harvestedPaper.nectarGainedSec > 0);
  assert.ok(harvestedPaper.honeyGained > 0);
  assert.ok(harvestedPaper.treatsGained >= 2);
  assert.equal((harvestedPaper.state.nectars?.refreshing ?? 0), harvestedPaper.nectarGainedSec);
  assert.equal(getTabBadgeCounts({ ...grown, honey: 0 }).shop, 3); // 3 ready planters
  assert.equal(getTabBadgeCounts({ ...harvestedPaper.state, honey: 0 }).shop, 2); // plastic + candy ready

  // Harvest reusable plastic: remains owned & available to plant again
  const plasticEntry = harvestedPaper.state.planters!.find((e) => e.planterId === 'plastic')!;
  const harvestedPlastic = harvestPlanter(harvestedPaper.state, plasticEntry.slot, 0.5);
  assert.equal(harvestedPlastic.ok, true);
  assert.equal(isPlanterPlanted(harvestedPlastic.state, 'plastic'), false);
  assert.equal(getPlanterOwnedCount(harvestedPlastic.state, 'plastic'), 1);
  assert.equal(plantPlanter(harvestedPlastic.state, 'plastic', 'blue_flower', 50_000).ok, true);
});

test('Phase 2 nectars decay, offline progress, and economy buff multipliers', () => {
  let s = createInitialSaveState(10_000);
  s = {
    ...s,
    lastSavedAtMs: 1_000_000,
    nectars: {
      comforting: NECTAR_CAP_SEC,
      refreshing: 1800,
      satisfying: NECTAR_CAP_SEC,
      motivating: NECTAR_CAP_SEC,
      invigorating: NECTAR_CAP_SEC,
    },
    planters: [
      {
        slot: 0,
        planterId: 'paper',
        fieldId: 'clover',
        plantedAtMs: 1_000_000,
        durationSec: 90,
        progressSec: 0,
      },
    ],
  };

  const base = createInitialSaveState();
  const nectarBonus = getNectarBonuses(s);
  assert.equal(nectarBonus.activeCount, 5);
  assert.ok(nectarBonus.whiteBonus > 0);
  assert.ok(nectarBonus.blueBonus > 0);
  assert.ok(nectarBonus.redBonus > 0);
  assert.ok(nectarBonus.convertBonus > 0);
  assert.ok(nectarBonus.attackBonus > 0);
  assert.ok(nectarBonus.gatherBonus > 0);

  assert.ok(getColorPollenBuffMultiplier(undefined, 'red', 0, s) > getColorPollenBuffMultiplier(undefined, 'red', 0, base));
  assert.ok(getColorPollenBuffMultiplier(undefined, 'blue', 0, s) > getColorPollenBuffMultiplier(undefined, 'blue', 0, base));
  assert.ok(getColorPollenBuffMultiplier(undefined, 'white', 0, s) > getColorPollenBuffMultiplier(undefined, 'white', 0, base));
  assert.ok(getGatherCoefficient(s) > getGatherCoefficient(base));
  assert.ok(getConvertRatePerSec(s) > getConvertRatePerSec(base));
  assert.ok(getSwarmAttackMultiplier(undefined, s.bees, 0, s) > getSwarmAttackMultiplier(undefined, base.bees, 0, base));
  assert.equal(getNectarHudEntries(s).length, 5);

  // Offline progress advances planters & decays nectars cleanly
  const resumed = applyOfflineProgress(s, 1_000_000 + 120_000);
  assert.equal(resumed.planters![0].progressSec, 90);
  assert.equal(resumed.nectars?.refreshing, 1680);

  const zeroed = decayNectars(resumed, 5000);
  assert.equal(zeroed.nectars?.refreshing, undefined);
});

test('Phase 2 blender crafting and usable boost items integrate with buffs and backpack conversion', () => {
  let s = createInitialSaveState(10_000);
  assert.equal(canCraftRecipe(s, 'craft_oil'), false);
  assert.equal(craftBlenderRecipe(s, 'craft_oil').ok, false);

  // Give materials + honey to craft 2x oil
  s = { ...s, honey: 1000 };
  s = addInventoryItem(s, 'sunflower_seed', 10);
  s = addInventoryItem(s, 'royal_jelly', 2);
  assert.equal(canCraftRecipe(s, 'craft_oil', 2), true);
  const craftedOil = craftBlenderRecipe(s, 'craft_oil', 2);
  assert.equal(craftedOil.ok, true);
  assert.equal(getItemCount(craftedOil.state, 'oil'), 2);
  assert.equal(getItemCount(craftedOil.state, 'royal_jelly'), 0);
  assert.equal(craftedOil.state.honey, s.honey - 800);

  // Use oil boost
  const oilUse = useBoostItem(craftedOil.state, 'oil');
  assert.equal(oilUse.ok, true);
  assert.equal(oilUse.buffId, 'oil_boost');
  assert.equal(getItemCount(oilUse.state, 'oil'), 1);

  let buffs = createInitialActiveBuffs();
  buffs = applyBuffStack(buffs, 'oil_boost', 10);
  buffs = applyBuffStack(buffs, 'enzymes_boost', 10);
  buffs = applyBuffStack(buffs, 'red_extract_boost', 10);
  buffs = applyBuffStack(buffs, 'tropical_boost', 10);
  buffs = applyBuffStack(buffs, 'gumdrops_boost', 10);

  const summary = getPlayerStatSummary(oilUse.state, buffs, 15);
  assert.ok(summary.speedMult > getPlayerStatSummary(oilUse.state).speedMult);
  assert.ok(summary.convertRatePerSec > getPlayerStatSummary(oilUse.state).convertRatePerSec);
  assert.ok(summary.redMult > 1.3);
  assert.ok(summary.critChance > 0.08);
  assert.ok(getConversionMultiplier(oilUse.state, buffs, 15) > 1.0);

  // Micro-converter rejects empty backpack and converts full backpack in field
  let withMicro = addInventoryItem(oilUse.state, 'micro_converter', 1);
  assert.equal(useBoostItem(withMicro, 'micro_converter').ok, false);
  withMicro = { ...withMicro, pollen: 150 };
  const convRes = useBoostItem(withMicro, 'micro_converter', { conversionMult: 1.5 });
  assert.equal(convRes.ok, true);
  assert.equal(convRes.convertedHoney, 225);
  assert.equal(convRes.state.pollen, 0);
  assert.equal(convRes.state.honey, withMicro.honey + 225);

  // Glitter boosts active field & Field Dice picks unlocked field
  let withFieldBoosts = addInventoryItem(convRes.state, 'glitter', 1);
  withFieldBoosts = addInventoryItem(withFieldBoosts, 'field_dice', 1);
  const glitterUse = useBoostItem(withFieldBoosts, 'glitter', { activeFieldId: 'clover' });
  assert.equal(glitterUse.ok, true);
  assert.equal(glitterUse.buffId, 'field_boost');
  assert.equal(glitterUse.state.fieldBoosterFieldId, 'clover');

  const diceUse = useBoostItem(glitterUse.state, 'field_dice', { rng: 0.4 });
  assert.equal(diceUse.ok, true);
  assert.equal(diceUse.buffId, 'field_boost');
  assert.ok(diceUse.boostedFieldId);

  // Cloud Vial refreshes flowers and activates cloud_boost
  const withCloud = addInventoryItem(diceUse.state, 'cloud_vial', 1);
  const cloudUse = useBoostItem(withCloud, 'cloud_vial');
  assert.equal(cloudUse.ok, true);
  assert.equal(cloudUse.buffId, 'cloud_boost');
  assert.equal(cloudUse.refreshFlowers, true);
});

test('Phase 3 jellies, neonberry, and bitterberry transform species and roll/preserve bee mutations', () => {
  let s = createInitialSaveState(10_000);
  const beeUid = s.bees[0].uid;

  // Fails gracefully when out of stock
  assert.equal(transformBeeWithJelly(s, beeUid, 'royal_jelly').ok, false);
  assert.equal(feedNeonberryToBee(s, beeUid).ok, false);
  assert.equal(feedBitterberryToBee(s, beeUid).ok, false);

  // Give jellies & berries + raise bee level to verify level/mutation preservation
  s = {
    ...s,
    bees: [{ ...s.bees[0], level: 4, xp: 15, mutation: { kind: 'gather', valuePct: 20 } }],
  };
  s = addInventoryItem(s, 'royal_jelly', 1);
  s = addInventoryItem(s, 'star_jelly', 1);
  s = addInventoryItem(s, 'neonberry', 2);
  s = addInventoryItem(s, 'bitterberry', 2);

  // Royal Jelly replaces common 'basic' with >= rare species and preserves level + mutation
  const rjRes = transformBeeWithJelly(s, beeUid, 'royal_jelly', 0.2, 0.4, 0.99);
  assert.equal(rjRes.ok, true);
  assert.notEqual(rjRes.newSpecies?.rarity, 'common');
  assert.equal(rjRes.becameGifted, false);
  assert.equal(rjRes.state.bees[0].level, 4);
  assert.equal(rjRes.state.bees[0].xp, 15);
  assert.deepEqual(rjRes.state.bees[0].mutation, { kind: 'gather', valuePct: 20 });
  assert.equal(getItemCount(rjRes.state, 'royal_jelly'), 0);

  // Star Jelly always creates a Gifted bee
  const sjRes = transformBeeWithJelly(rjRes.state, beeUid, 'star_jelly', 0.7, 0.2, 0.99);
  assert.equal(sjRes.ok, true);
  assert.equal(sjRes.becameGifted, true);
  assert.equal(sjRes.state.bees[0].gifted, true);
  assert.equal(sjRes.state.bees[0].level, 4);
  assert.equal(getItemCount(sjRes.state, 'star_jelly'), 0);

  // Neonberry applies radioactive flag and blocks duplicate neonberry until consumed
  const nbRes = feedNeonberryToBee(sjRes.state, beeUid);
  assert.equal(nbRes.ok, true);
  assert.equal(nbRes.state.bees[0].radioactive, true);
  assert.ok((nbRes.state.bees[0].xp ?? 0) > 15 || nbRes.state.bees[0].level > 4);
  assert.equal(feedNeonberryToBee(nbRes.state, beeUid).reason, 'already_radioactive');

  // Radioactive bee converts 0.55 roll (< 0.68 rad chance) into a mutation & clears radioactive
  const bbHit = feedBitterberryToBee(nbRes.state, beeUid, 0.55, 0.25, 0.5);
  assert.equal(bbHit.ok, true);
  assert.equal(bbHit.wasRadioactive, true);
  assert.equal(bbHit.mutated, true);
  assert.equal(bbHit.mutation?.kind, 'convert');
  assert.ok(
    bbHit.mutation!.valuePct >= BEE_MUTATION_META.convert.minPct &&
      bbHit.mutation!.valuePct <= BEE_MUTATION_META.convert.maxPct,
  );
  assert.equal(bbHit.state.bees[0].radioactive, undefined);

  // Convert mutation increases conversion rate; gather mutation increases bee gather multiplier
  assert.ok(getConvertRatePerSec(bbHit.state) > getConvertRatePerSec(sjRes.state));
  const gatherMutBee = { ...bbHit.state.bees[0], mutation: { kind: 'gather' as const, valuePct: 25 } };
  assert.ok(getBeePowerMultiplier(gatherMutBee) > getBeePowerMultiplier({ ...gatherMutBee, mutation: undefined }));
  assert.ok(getBeeMutationSummary(gatherMutBee)?.label.includes('+25%'));

  // Non-radioactive bee misses at 0.55 (> 0.22 base chance) and keeps existing mutation
  const bbMiss = feedBitterberryToBee(bbHit.state, beeUid, 0.55, 0.0, 0.0);
  assert.equal(bbMiss.ok, true);
  assert.equal(bbMiss.wasRadioactive, false);
  assert.equal(bbMiss.mutated, false);
  assert.deepEqual(bbMiss.state.bees[0].mutation, bbHit.mutation);
});

test('Phase 3 special shop, Sprouts, Honey Storm, Stick Bug, and v5 save mutation persistence', () => {
  assert.equal(SPECIAL_SHOP_ITEMS.length, 5);
  assert.equal(SPROUT_TIERS.length, 7);

  let s = { ...createInitialSaveState(10_000), honey: 5_000, tickets: 40 };

  // Special Shop buys both honey & ticket items
  const buyJelly = buySpecialShopItem(s, 'royal_jelly', 2);
  assert.equal(buyJelly.ok, true);
  assert.equal(getItemCount(buyJelly.state, 'royal_jelly'), 2);
  assert.equal(buyJelly.state.honey, 5_000 - 1700);

  const buyBean = buySpecialShopItem(buyJelly.state, 'magic_bean', 1);
  assert.equal(buyBean.ok, true);
  assert.equal(getItemCount(buyBean.state, 'magic_bean'), 1);
  assert.equal(buyBean.state.tickets, 35);
  s = buyBean.state;

  // Sprout helpers: tier roll, target calculation, unlocked field selection, rewards
  assert.equal(rollSproutTier(0.01).id, 'normal');
  assert.equal(rollSproutTier(0.995, 2.5).id, 'moon');
  const pickedField = pickSproutField(s, 0.5);
  assert.equal(isFieldGateOpen(s, pickedField.requiredBees), true);
  const targetPollen = computeSproutPollenTarget(pickedField, 'epic');
  assert.ok(targetPollen > computeSproutPollenTarget(pickedField, 'normal'));
  const sproutRewards = computeSproutRewards('legendary', getField('clover'), 0.2);
  assert.ok(sproutRewards.honey > 0 && sproutRewards.tickets >= 6);
  const afterSprout = applySproutRewards(s, sproutRewards, 50_000);
  assert.equal(afterSprout.events?.lastSproutAtMs, 50_000);
  assert.ok(getItemCount(afterSprout, 'magic_bean') >= 2);

  // Honey Storm requires 5+ bees & enforces cooldown
  assert.equal(canStartHoneystorm(afterSprout, 50_000).reason, 'need_bees');
  const hive5 = {
    ...afterSprout,
    hiveSlots: 10,
    bees: Array.from({ length: HONEYSTORM_REQUIRED_BEES }, (_, i) => ({
      uid: `hs-${i}`,
      speciesId: 'basic' as const,
      level: 2,
    })),
  };
  assert.equal(canStartHoneystorm(hive5, 50_000).ok, true);
  const hsStart = startHoneystormSave(hive5, 50_000);
  assert.equal(hsStart.ok, true);
  assert.equal(
    getHoneystormCooldownRemainingSec(hsStart.state, 60_000),
    HONEYSTORM_COOLDOWN_SEC - 10,
  );
  assert.equal(canStartHoneystorm(hsStart.state, 60_000).reason, 'cooldown');
  assert.equal(canStartHoneystorm(hsStart.state, 50_000 + HONEYSTORM_COOLDOWN_SEC * 1000).ok, true);

  // Stick Bug requires 10+ bees, scales HP, enforces cooldown, and saves best damage
  assert.equal(canStartStickBug(hsStart.state, 60_000).reason, 'need_bees');
  const hive10 = {
    ...hsStart.state,
    hiveSlots: 10,
    bees: Array.from({ length: STICK_BUG_REQUIRED_BEES }, (_, i) => ({
      uid: `sb-${i}`,
      speciesId: 'brave' as const,
      level: 3,
      ...(i === 0 ? { mutation: { kind: 'attack' as const, valuePct: 24 }, radioactive: true } : {}),
    })),
  };
  assert.ok(computeStickBugMaxHp(10) > computeStickBugMaxHp(5));
  const sbStart = startStickBugSave(hive10, 70_000);
  assert.equal(sbStart.ok, true);
  assert.equal(
    getStickBugCooldownRemainingSec(sbStart.state, 80_000),
    STICK_BUG_COOLDOWN_SEC - 10,
  );
  const sbDone = applyStickBugRewards(sbStart.state, 3500, 130_000);
  assert.equal(sbDone.summary.rankLabel, 'Серебряный трофей');
  assert.equal(sbDone.summary.isNewRecord, true);
  assert.equal(sbDone.state.events?.bestStickBugDamage, 3500);
  assert.ok(getItemCount(sbDone.state, 'star_jelly') >= 1);

  // Save v5 roundtrip preserves mutations, radioactive, event timestamps, and sanitizes invalid values
  const raw = serializeSaveState(sbDone.state, 140_000);
  const restored = deserializeSaveState(raw);
  assert.deepEqual(restored.bees[0].mutation, { kind: 'attack', valuePct: 24 });
  assert.equal(restored.bees[0].radioactive, true);
  assert.equal(restored.events?.lastHoneystormAtMs, 50_000);
  assert.equal(restored.events?.bestStickBugDamage, 3500);

  const sanitized = deserializeSaveState(
    JSON.stringify({
      saveVersion: 5,
      bees: [
        { uid: 'x1', speciesId: 'basic', level: 1, mutation: { kind: 'invalid_kind', valuePct: 50 } },
        { uid: 'x2', speciesId: 'cool', level: 2, mutation: { kind: 'gather', valuePct: 999 } },
      ],
      events: {
        lastHoneystormAtMs: -5,
        bestStickBugDamage: 4210.7,
      },
    }),
  );
  assert.equal(sanitized.bees[0].mutation, undefined);
  assert.equal(sanitized.bees[1].mutation?.valuePct, 50);
  assert.equal(sanitized.events?.lastHoneystormAtMs, undefined);
  assert.equal(sanitized.events?.bestStickBugDamage, 4210);
});

test('Phase 4 beequips: purchase, compatibility checks, equip replacement, 5 waxes, and bonuses', () => {
  assert.equal(BEEQUIPS.length, 8);
  assert.equal(WAX_SHOP_OFFERS.length, 5);

  let s = createInitialSaveState(10_000);
  // Cannot buy thimble with 0 honey
  assert.equal(buyBeequip(s, 'thimble', 10_000, 0.1).ok, false);

  s = {
    ...s,
    honey: 120_000,
    tickets: 50,
    bees: [
      { uid: 'b-basic', speciesId: 'basic', level: 1 },
      { uid: 'b-rad', speciesId: 'rad', level: 4 },
      { uid: 'b-cool', speciesId: 'cool', level: 4 },
    ],
  };

  // Buy Thimble (any lv1+), Sweatband (lv2+), Rose Headband (red lv4+)
  const b1 = buyBeequip(s, 'thimble', 10_000, 0.11);
  assert.equal(b1.ok, true);
  const thimbleUid = b1.entry!.uid;

  const b2 = buyBeequip(b1.state, 'sweatband', 10_001, 0.22);
  assert.equal(b2.ok, true);
  const sweatUid = b2.entry!.uid;

  const b3 = buyBeequip(b2.state, 'rose_headband', 10_002, 0.33);
  assert.equal(b3.ok, true);
  const roseUid = b3.entry!.uid;
  s = b3.state;

  // Level and color checks
  assert.equal(canEquipBeequipOnBee('sweatband', s.bees[0]).reason, 'need_level');
  assert.equal(canEquipBeequipOnBee('rose_headband', s.bees[2]).reason, 'wrong_color');
  assert.equal(equipBeequip(s, roseUid, 'b-cool').reason, 'wrong_color');

  // Equip Thimble onto b-rad, then replace with Rose Headband
  const eq1 = equipBeequip(s, thimbleUid, 'b-rad');
  assert.equal(eq1.ok, true);
  assert.ok(getBackpackCapacity(eq1.state) > getBackpackCapacity(s));
  assert.ok(getTotalDefenseAndHpBonuses(eq1.state).maxHpBonus > 0);
  assert.ok(getBeeBeequipMultipliers(eq1.state, 'b-rad').gatherMult > 1);

  const eq2 = equipBeequip(eq1.state, roseUid, 'b-rad');
  assert.equal(eq2.ok, true);
  assert.equal(
    eq2.state.beequips!.find((e) => e.uid === thimbleUid)?.equippedBeeUid,
    null,
  );
  assert.equal(
    eq2.state.beequips!.find((e) => e.uid === roseUid)?.equippedBeeUid,
    'b-rad',
  );
  assert.ok(
    getColorPollenBuffMultiplier(undefined, 'red', 0, eq2.state) >
      getColorPollenBuffMultiplier(undefined, 'red', 0, s),
  );

  // Equip Sweatband onto b-cool so two bees have Beequips
  const eq3 = equipBeequip(eq2.state, sweatUid, 'b-cool');
  assert.equal(eq3.ok, true);
  s = eq3.state;
  assert.equal(getBeequipHiveBonuses(s).equippedCount, 2);
  assert.ok(getGatherCoefficient(s) > getGatherCoefficient(eq2.state));

  // Buy all 5 waxes and test upgrade / miss / caustic reset / turpentine refund
  for (const offer of WAX_SHOP_OFFERS) {
    const wBuy = buyWaxItem(s, offer.itemId, 1);
    assert.equal(wBuy.ok, true);
    s = wBuy.state;
  }

  // Soft wax: Lv 1 -> 2
  const wSoft = applyWaxToBeequip(s, roseUid, 'soft_wax');
  assert.equal(wSoft.ok, true);
  assert.equal(wSoft.newLevel, 2);

  // Hard wax miss at rng=0.9 preserves Lv 2
  const wHardMiss = applyWaxToBeequip(wSoft.state, roseUid, 'hard_wax', 0.9, 0.9);
  assert.equal(wHardMiss.ok, true);
  assert.equal(wHardMiss.upgraded, false);
  assert.equal(wHardMiss.newLevel, 2);

  // Swirled wax with bonusRng=0.1 jumps +2 -> Lv 4
  const wSwirled = applyWaxToBeequip(wHardMiss.state, roseUid, 'swirled_wax', 0.1, 0.1);
  assert.equal(wSwirled.ok, true);
  assert.equal(wSwirled.newLevel, 4);

  // Turpentine on Lv 4 resets to Lv 1 and refunds 3 soft_wax
  const prevSoft = getItemCount(wSwirled.state, 'soft_wax');
  const wTurp = applyWaxToBeequip(wSwirled.state, roseUid, 'turpentine');
  assert.equal(wTurp.ok, true);
  assert.equal(wTurp.newLevel, 1);
  assert.equal(wTurp.refundedSoftWax, 3);
  assert.equal(getItemCount(wTurp.state, 'soft_wax'), prevSoft + 3);
  assert.equal(applyWaxToBeequip(wTurp.state, roseUid, 'turpentine').reason, 'already_base');

  // Caustic wax: rng=0.1 -> Lv 3, then another caustic at rng=0.9 -> resets to Lv 1
  const sExtraCaustic = addInventoryItem(wTurp.state, 'caustic_wax', 1);
  const wCausticWin = applyWaxToBeequip(sExtraCaustic, roseUid, 'caustic_wax', 0.1);
  assert.equal(wCausticWin.ok, true);
  assert.equal(wCausticWin.newLevel, 3);
  const wCausticBurn = applyWaxToBeequip(wCausticWin.state, roseUid, 'caustic_wax', 0.9);
  assert.equal(wCausticBurn.ok, true);
  assert.equal(wCausticBurn.reset, true);
  assert.equal(wCausticBurn.newLevel, 1);

  // Unequip removes hive bonus
  const unEq = unequipBeequip(wCausticBurn.state, roseUid);
  assert.equal(unEq.ok, true);
  assert.equal(getBeequipHiveBonuses(unEq.state).equippedCount, 1);
});

test('Phase 4 badges: progression Кадет -> Грандмастер, claim rewards, permanent bonuses, and v5 save persistence', () => {
  assert.equal(BADGES.length, 7);
  assert.deepEqual([...BADGE_TIER_NAMES], ['Кадет', 'Горячий', 'Ас', 'Мастер', 'Грандмастер']);

  let s = createInitialSaveState(10_000);
  const baseGather = getGatherCoefficient(s);
  assert.equal(getClaimableBadgesCount(s), 0);

  // Unlock Pollen tier 1 & 2 (6,000), Hive tier 1 (3)
  s = {
    ...s,
    bees: [
      { uid: 'b1', speciesId: 'basic', level: 2 },
      { uid: 'b2', speciesId: 'cool', level: 2 },
      { uid: 'b3', speciesId: 'rad', level: 2 },
    ],
    stats: {
      ...s.stats,
      totalPollen: 6000,
    },
  };

  s = syncUnlockedBadges(s);
  assert.ok(s.achievements!.unlockedIds.includes('pollen:1'));
  assert.ok(s.achievements!.unlockedIds.includes('pollen:2'));
  assert.ok(s.achievements!.unlockedIds.includes('hive:1'));
  assert.equal(getClaimableBadgesCount(s), 3);
  assert.ok(getTabBadgeCounts(s).ranks >= 3);

  // Claim Pollen tier 1 (Кадет) then tier 2 (Горячий)
  const c1 = claimBadgeReward(s, 'pollen');
  assert.equal(c1.ok, true);
  assert.equal(c1.claimedTier?.rankName, 'Кадет');
  assert.equal(c1.state.tickets, s.tickets + 2);

  const c2 = claimBadgeReward(c1.state, 'pollen');
  assert.equal(c2.ok, true);
  assert.equal(c2.claimedTier?.rankName, 'Горячий');
  assert.equal(getItemCount(c2.state, 'soft_wax'), 1);
  assert.equal(getBadgeBonuses(c2.state).pollenBonus, 0.1);
  assert.ok(getGatherCoefficient(c2.state) > baseGather);
  assert.equal(claimBadgeReward(c2.state, 'pollen').reason, 'not_ready');

  const pollenView = getBadgeViews(c2.state).find((v) => v.badge.id === 'pollen')!;
  assert.equal(pollenView.claimedTier, 2);
  assert.equal(pollenView.unlockedTier, 2);
  assert.equal(pollenView.nextClaimableTier, null);

  // Save v5 roundtrip preserves beequips + achievements and sanitizes invalid entries
  const withBq = buyBeequip({ ...c2.state, honey: 5000 }, 'thimble', 20_000, 0.5).state;
  const raw = serializeSaveState(withBq, 25_000);
  const restored = deserializeSaveState(raw);
  assert.equal(restored.beequips?.length, 1);
  assert.equal(restored.beequips?.[0].beequipId, 'thimble');
  assert.deepEqual(restored.achievements?.claimedIds, ['pollen:1', 'pollen:2']);

  const sanitized = deserializeSaveState(
    JSON.stringify({
      saveVersion: 5,
      beequips: [
        { uid: 'bad', beequipId: 'nonexistent', equippedBeeUid: null, level: 2 },
        { uid: 'good', beequipId: 'icicle', equippedBeeUid: null, level: 99 },
      ],
      achievements: {
        unlockedIds: ['pollen:1', 'pollen:1', 42],
        claimedIds: ['pollen:1', null],
      },
    }),
  );
  assert.equal(sanitized.beequips?.length, 1);
  assert.equal(sanitized.beequips?.[0].beequipId, 'icicle');
  assert.equal(sanitized.beequips?.[0].level, MAX_BEEQUIP_LEVEL);
  assert.deepEqual(sanitized.achievements?.unlockedIds, ['pollen:1']);
  assert.deepEqual(sanitized.achievements?.claimedIds, ['pollen:1']);
});

test('Phase 4 items & crafting: smooth_dice, loaded_dice, super_smoothie, timed blender queue, 10-slot hotbar, and v6 persistence', () => {
  assert.equal(DEFAULT_HOTBAR_SLOTS.length, 10);

  let s = createInitialSaveState(1_000_000);
  s = {
    ...s,
    honey: 100_000,
    tickets: 50,
    hiveSlots: 15,
    bees: [
      { uid: 'g1', speciesId: 'basic', level: 3, gifted: true },
      { uid: 'g2', speciesId: 'cool', level: 3, gifted: true },
      { uid: 'g3', speciesId: 'rad', level: 3, gifted: true },
      { uid: 'b4', speciesId: 'hasty', level: 2 },
      { uid: 'b5', speciesId: 'brave', level: 2 },
    ],
  };

  // Smooth Dice boosts 2 distinct unlocked fields at x2.5
  s = addInventoryItem(s, 'smooth_dice', 1);
  const smoothRes = useBoostItem(s, 'smooth_dice', { rng: 0.2 });
  assert.equal(smoothRes.ok, true);
  assert.equal(smoothRes.boosterMult, 2.5);
  assert.ok(smoothRes.boostedFieldId);
  assert.ok(smoothRes.extraBoostedFieldId);
  assert.notEqual(smoothRes.boostedFieldId, smoothRes.extraBoostedFieldId);
  assert.equal(smoothRes.state.fieldBoosterMult, 2.5);
  s = smoothRes.state;

  // Loaded Dice boosts active/high field at x3.0
  s = addInventoryItem(s, 'loaded_dice', 1);
  const loadedRes = useBoostItem(s, 'loaded_dice', { activeFieldId: 'clover', rng: 0.1 });
  assert.equal(loadedRes.ok, true);
  assert.equal(loadedRes.boosterMult, 3);
  assert.equal(loadedRes.boostedFieldId, 'clover');
  assert.equal(loadedRes.extraBoostedFieldId, null);
  assert.equal(loadedRes.state.fieldBoosterMult, 3);
  s = loadedRes.state;

  // Super Smoothie grants super_smoothie_boost which boosts speed, gather color, crit, and convert rate
  s = addInventoryItem(s, 'super_smoothie', 1);
  const smoothieRes = useBoostItem(s, 'super_smoothie');
  assert.equal(smoothieRes.ok, true);
  assert.equal(smoothieRes.buffId, 'super_smoothie_boost');
  s = smoothieRes.state;
  const baseSum = getPlayerStatSummary(s);
  let buffs = createInitialActiveBuffs();
  buffs = applyBuffStack(buffs, 'super_smoothie_boost', 100);
  const boostedSum = getPlayerStatSummary(s, buffs, 110);
  assert.ok(boostedSum.speedMult > baseSum.speedMult);
  assert.ok(boostedSum.convertRatePerSec > baseSum.convertRatePerSec);
  assert.ok(boostedSum.critChance >= baseSum.critChance + 0.099);
  assert.ok(boostedSum.whiteMult > baseSum.whiteMult);

  // Timed Blender Queue + Gifted speed multiplier
  const speedMult = getBlenderSpeedMultiplier(s);
  assert.ok(Math.abs(speedMult - (1 + 3 * 0.04)) < 1e-6);

  s = addInventoryItem(s, 'sunflower_seed', 10);
  s = addInventoryItem(s, 'royal_jelly', 2);
  const startCraft = startBlenderCraft(s, 'craft_oil', 2, 1_000_000);
  assert.equal(startCraft.ok, true);
  assert.ok(startCraft.state.blenderQueue);
  assert.equal(isBlenderReady(startCraft.state.blenderQueue), false);
  // Busy guard prevents starting second craft simultaneously
  assert.equal(startBlenderCraft(startCraft.state, 'craft_oil', 1).reason, 'busy');

  // Advancing queue respects speed multiplier & completes craft
  const midState = advanceBlenderQueue(startCraft.state, 10);
  assert.ok(Math.abs(midState.blenderQueue!.progressSec - 10 * speedMult) < 1e-6);
  const ticketCost = getBlenderSpeedupTicketCost(midState.blenderQueue, speedMult);
  assert.ok(ticketCost >= 1);

  // Complete remaining time via offline progress and collect output
  const finishedState = applyOfflineProgress(
    { ...midState, lastSavedAtMs: 1_000_000 },
    1_000_000 + 120_000,
  );
  assert.equal(isBlenderReady(finishedState.blenderQueue), true);
  const collected = collectBlenderCraft(finishedState);
  assert.equal(collected.ok, true);
  assert.equal(collected.outputItemId, 'oil');
  assert.equal(collected.outputCount, 2);
  assert.equal(collected.state.blenderQueue, null);
  assert.equal(getItemCount(collected.state, 'oil'), 2);
  s = collected.state;

  // Ticket speedup completes active craft immediately and deducts tickets
  s = addInventoryItem(s, 'pineapple', 5);
  s = addInventoryItem(s, 'royal_jelly', 1);
  const enzStart = startBlenderCraft(s, 'craft_enzymes', 1, 2_000_000);
  assert.equal(enzStart.ok, true);
  const beforeTickets = enzStart.state.tickets;
  const spedUp = speedUpBlenderWithTickets(enzStart.state);
  assert.equal(spedUp.ok, true);
  assert.ok(spedUp.ticketsSpent >= 1);
  assert.equal(spedUp.state.tickets, beforeTickets - spedUp.ticketsSpent);
  assert.equal(getItemCount(spedUp.state, 'enzymes'), 1);
  s = spedUp.state;

  // 10-slot customizable hotbar: assign & swap + save v6 persistence
  assert.equal(getHotbarSlots(s).length, 10);
  const assigned = assignHotbarSlot(s, 9, 'super_smoothie');
  assert.equal(assigned.ok, true);
  assert.equal(getHotbarSlots(assigned.state)[9], 'super_smoothie');
  const swapped = swapHotbarSlots(assigned.state, 0, 9);
  assert.equal(swapped.ok, true);
  assert.equal(getHotbarSlots(swapped.state)[0], 'super_smoothie');
  assert.equal(getHotbarSlots(swapped.state)[9], 'sprinkler');

  const rawV6 = serializeSaveState(swapped.state, 6_000_000_000);
  const restoredV6 = deserializeSaveState(rawV6);
  assert.equal(restoredV6.saveVersion, SAVE_VERSION);
  assert.equal(restoredV6.hotbarSlots?.[0], 'super_smoothie');
  assert.equal(restoredV6.fieldBoosterFieldId, 'clover');
});

test('Phase 5 gear & beequips: 16 tools (+pulse_ring), 10 backpacks, 5 guards, 4 equipment sets, beequip rolls, swirled reroll, capacity 24, and sortBeequips', () => {
  assert.equal(TOOLS.length, 16);
  assert.equal(BACKPACKS.length, 10);
  assert.equal(GUARDS.length, 5);
  assert.equal(EQUIPMENT_SETS.length, 4);
  assert.equal(MAX_BEEQUIP_STORAGE, 24);

  // pulse_ring hits 360 degrees around player within range
  const pulsar = TOOLS.find((t) => t.id === 'pulsar')!;
  assert.equal(pulsar.shape, 'pulse_ring');
  assert.equal(isPointInToolZone(0, 0, 0, pulsar, -100, 0), true);
  assert.equal(isPointInToolZone(0, 0, 0, pulsar, 0, -110), true);
  assert.equal(isPointInToolZone(0, 0, 0, pulsar, 200, 0), false);

  let s = {
    ...createInitialSaveState(10_000),
    honey: 500_000_000,
    tickets: 200,
  };

  // Equip top-tier Phase 5 tool, backpack, mask, boots, belt, and guard
  assert.equal(buyOrEquipTool(s, 'gummyballer').ok, true);
  s = buyOrEquipTool(s, 'gummyballer').state;
  assert.equal(buyOrEquipBackpack(s, 'coconut_canister').ok, true);
  s = buyOrEquipBackpack(s, 'coconut_canister').state;
  assert.equal(getBackpackCapacity(s) >= 45_000_000, true);

  s = buyOrEquipMask(s, 'demon_mask').state;
  s = buyOrEquipGuard(s, 'crimson_guard').state;
  s = buyOrEquipBoots(s, 'gummy_boots').state;
  s = buyOrEquipBelt(s, 'coconut_belt').state;

  // Fire set is active with demon_mask + crimson_guard
  const activeSets = getActiveEquipmentSets(s);
  assert.equal(activeSets.some((setDef) => setDef.id === 'fire_set'), true);
  const bonusesWithSet = getEquipmentBonuses(s);
  assert.ok(bonusesWithSet.redPollenBonus >= 0.9 + 0.6 + 0.25);

  // Save v6 persists guardId and unlockedGuards
  const restored = deserializeSaveState(serializeSaveState(s, 20_000));
  assert.equal(restored.guardId, 'crimson_guard');
  assert.equal(restored.unlockedGuards?.includes('crimson_guard'), true);

  // Beequips: random 1-5 rolls generated on buy, storage caps at 24, swirled_wax rerolls stats at max level
  let bqState = {
    ...createInitialSaveState(30_000),
    honey: 5_000_000,
    tickets: 500,
  };
  for (let i = 0; i < MAX_BEEQUIP_STORAGE; i++) {
    const res = buyBeequip(bqState, 'thimble', 30_000 + i, (i + 0.37) / MAX_BEEQUIP_STORAGE);
    assert.equal(res.ok, true);
    assert.ok(res.entry!.rolls && res.entry!.rolls.length >= 1 && res.entry!.rolls.length <= 5);
    bqState = res.state;
  }
  const fullAttempt = buyBeequip(bqState, 'thimble', 40_000, 0.5);
  assert.equal(fullAttempt.ok, false);
  assert.equal(fullAttempt.reason, 'storage_full');

  // Level first beequip to max (5), then apply swirled_wax -> still succeeds and rerolls stats
  const targetUid = bqState.beequips![0].uid;
  bqState = addInventoryItem(bqState, 'soft_wax', 4);
  bqState = addInventoryItem(bqState, 'swirled_wax', 2);
  for (let l = 0; l < 4; l++) {
    bqState = applyWaxToBeequip(bqState, targetUid, 'soft_wax').state;
  }
  const atMax = bqState.beequips!.find((e) => e.uid === targetUid)!;
  assert.equal(atMax.level, MAX_BEEQUIP_LEVEL);
  const oldRolls = atMax.rolls;

  // Soft wax blocked at max level, swirled_wax allowed and rerolls stats
  assert.equal(applyWaxToBeequip(bqState, targetUid, 'soft_wax').reason, 'max_level');
  const swirledMax = applyWaxToBeequip(bqState, targetUid, 'swirled_wax', 0.87, 0.19);
  assert.equal(swirledMax.ok, true);
  assert.equal(swirledMax.newLevel, MAX_BEEQUIP_LEVEL);
  const afterReroll = swirledMax.state.beequips!.find((e) => e.uid === targetUid)!;
  assert.ok(afterReroll.rolls && afterReroll.rolls.length >= 1);
  assert.notDeepEqual(afterReroll.rolls, oldRolls);

  // sortBeequips orders properly by level and equipped
  const eqTarget = equipBeequip(swirledMax.state, targetUid, swirledMax.state.bees[0].uid).state;
  const sortedByLevel = sortBeequips(eqTarget.beequips!, 'level');
  assert.equal(sortedByLevel[0].level, MAX_BEEQUIP_LEVEL);
  const sortedByEquip = sortBeequips(eqTarget.beequips!, 'equipped');
  assert.equal(sortedByEquip[0].uid, targetUid);
});

test('Phase 6 catalogs, Drive boosts, and v6->v7 save migration & sanitization', () => {
  assert.equal(ROBO_UPGRADES.length, 12);
  assert.equal(Object.keys(ROBO_MOBS).length, 4);
  assert.equal(ROBO_DRIVE_OFFERS.length, 4);
  assert.equal(COG_AMULET_TIERS.length, 5);
  assert.equal(AMULET_KINDS.includes('cog'), true);
  assert.equal(STICKERS.length, 22);
  assert.equal(BEE_SPECIES.digital.rarity, 'event');
  assert.ok(BEE_SPECIES.digital.tokenPool.includes('mind_hack'));

  // Consuming all 4 Drives as boost items increases pollen, capacity, attack, and crit
  let s = createInitialSaveState(10_000);
  s = addInventoryItem(s, 'red_drive', 1);
  s = addInventoryItem(s, 'blue_drive', 1);
  s = addInventoryItem(s, 'white_drive', 1);
  s = addInventoryItem(s, 'glitched_drive', 1);

  let buffs = createInitialActiveBuffs();
  const baseCap = getBackpackCapacity(s, buffs, 0);
  const baseAtk = getSwarmAttackMultiplier(buffs, s.bees, 0, s);
  const baseCrit = getCritStats(buffs, s.bees, 0, s).critChance;

  for (const dId of ['red_drive', 'blue_drive', 'white_drive', 'glitched_drive'] as const) {
    const used = useBoostItem(s, dId);
    assert.equal(used.ok, true);
    s = used.state;
    buffs = applyBuffStack(buffs, used.buffId!, 5);
  }

  assert.ok(getColorPollenBuffMultiplier(buffs, 'red', 5, s) > 1.5);
  assert.ok(getColorPollenBuffMultiplier(buffs, 'blue', 5, s) > 1.5);
  assert.ok(getColorPollenBuffMultiplier(buffs, 'white', 5, s) > 1.5);
  assert.ok(getBackpackCapacity(s, buffs, 5) > baseCap);
  assert.ok(getSwarmAttackMultiplier(buffs, s.bees, 5, s) > baseAtk);
  assert.ok(getCritStats(buffs, s.bees, 5, s).critChance > baseCrit);

  // Migration v6 -> v7 sanitizes invalid cogs, sticker IDs, and drive enhancement caps
  const migrated = deserializeSaveState(
    JSON.stringify({
      saveVersion: 6,
      honey: 5000,
      cogs: -12,
      roboChallenge: {
        bestRound: 8,
        totalCogsEarned: 99,
        runsCompleted: 2,
        digitalEnhancements: {
          redDrives: 40,
          blueDrives: -5,
          whiteDrives: 3,
          glitchedDrives: 99,
        },
      },
      stickers: {
        owned: { simple_sun: 2, fake_sticker: 10 },
        stacked: ['simple_sun', 'fake_sticker'],
        totalDiscovered: 4,
      },
    }),
  );
  assert.equal(migrated.saveVersion, SAVE_VERSION);
  assert.equal(migrated.cogs, 0);
  assert.equal(migrated.roboChallenge?.bestRound, 8);
  assert.equal(migrated.roboChallenge?.digitalEnhancements?.redDrives, 25);
  assert.equal(migrated.roboChallenge?.digitalEnhancements?.blueDrives, 0);
  assert.equal(migrated.roboChallenge?.digitalEnhancements?.whiteDrives, 3);
  assert.equal(migrated.roboChallenge?.digitalEnhancements?.glitchedDrives, 25);
  assert.deepEqual(migrated.stickers?.owned, { simple_sun: 2 });
  assert.deepEqual(migrated.stickers?.stacked, ['simple_sun']);
});

test('Phase 6 Robo Challenge loop, upgrades, Cog Amulet, and Digital Bee progression', () => {
  // Starter player (<15 bees) cannot claim pass or start Robo Challenge
  const starter = createInitialSaveState(1_000);
  assert.equal(claimFreeRoboPass(starter, 1_000).reason, 'not_enough_bees');
  assert.equal(startRoboChallengeRun(starter, 0.2).reason, 'not_enough_bees');

  // Build 16-bee hive
  let s: GameSaveState = {
    ...starter,
    honey: 5_000_000,
    tickets: 100,
    hiveSlots: 20,
    bees: Array.from({ length: ROBO_REQUIRED_BEES }, (_, i) => ({
      uid: `rb-${i}`,
      speciesId: 'basic' as const,
      level: 5,
      xp: 0,
    })),
  };

  // Free pass claim + cooldown check + ticket/honey pass purchase
  const free1 = claimFreeRoboPass(s, 100_000);
  assert.equal(free1.ok, true);
  assert.equal(getItemCount(free1.state, 'robo_pass'), 2); // 1 starter + 1 free
  assert.equal(claimFreeRoboPass(free1.state, 100_000 + 60_000).reason, 'cooldown');
  assert.ok(getRoboPassFreeCooldownRemainingSec(free1.state, 100_000) === ROBO_PASS_COOLDOWN_SEC);

  const buyTix = buyRoboPass(free1.state, 'tickets');
  assert.equal(buyTix.ok, true);
  assert.equal(buyTix.state.tickets, 100 - ROBO_PASS_TICKET_COST);
  const buyHoney = buyRoboPass(buyTix.state, 'honey');
  assert.equal(buyHoney.ok, false);
  assert.equal(buyHoney.reason, 'tickets_only');
  s = buyTix.state;

  // Start Run -> consumes 1 pass -> Round 1 active
  const started = startRoboChallengeRun(s, 0.1);
  assert.equal(started.ok, true);
  s = started.state;
  const run1 = s.roboChallenge!.activeRun!;
  assert.equal(run1.active, true);
  assert.equal(run1.round, 1);
  assert.equal(run1.phase, 'round');

  // Pollen on non-target field does not count
  const wrongField = run1.targetFieldId === 'dandelion' ? 'sunflower' : 'dandelion';
  const ignoredPollen = recordRoboRunPollen(s, wrongField, 9999);
  assert.equal(ignoredPollen.roboChallenge!.activeRun!.pollenCollected, 0);

  // Gather target pollen and defeat target mobs
  s = recordRoboRunPollen(s, run1.targetFieldId, run1.targetPollen + 50);
  for (let m = 0; m < run1.targetMobs; m++) {
    s = recordRoboRunMobKill(s, 3).state;
  }
  assert.equal(isRoboRoundObjectiveMet(s.roboChallenge!.activeRun), true);

  // Complete Round 1 -> enters upgrade_choice with 3 offered modules & cogs awarded
  const clearR1 = completeCurrentRoboRound(s, 0.1, 0.5, 0.9);
  assert.equal(clearR1.ok, true);
  assert.equal(clearR1.roundCleared, 1);
  assert.ok((clearR1.cogsAwarded ?? 0) >= 4);
  s = clearR1.state;
  assert.equal(s.roboChallenge!.activeRun!.phase, 'upgrade_choice');
  assert.equal(s.roboChallenge!.activeRun!.offeredUpgrades.length, 3);
  assert.equal(s.roboChallenge!.bestRound, 1);

  // Reroll upgrades costs cogs & offers fresh choices
  const cogsBeforeReroll = s.cogs!;
  const rerolled = rerollRoboRunUpgrades(s, 0.2, 0.6, 0.8);
  assert.equal(rerolled.ok, true);
  assert.ok(rerolled.state.cogs! < cogsBeforeReroll);
  s = rerolled.state;

  // Buy first offered upgrade -> advances to Round 2 and activates run bonus
  const pickId = s.roboChallenge!.activeRun!.offeredUpgrades[0];
  const boughtUp = buyRoboRunUpgrade(s, pickId, 0.4);
  assert.equal(boughtUp.ok, true);
  s = boughtUp.state;
  assert.equal(s.roboChallenge!.activeRun!.round, 2);
  assert.equal(s.roboChallenge!.activeRun!.phase, 'round');
  assert.equal(s.roboChallenge!.activeRun!.selectedUpgrades.includes(pickId), true);
  assert.ok(
    Object.values(getRoboActiveRunBonuses(s)).some((v) => typeof v === 'number' && v > 0),
  );

  // Finish Round 2 & Skip upgrade -> advances to Round 3
  const run2 = s.roboChallenge!.activeRun!;
  s = recordRoboRunPollen(s, run2.targetFieldId, run2.targetPollen);
  for (let m = 0; m < run2.targetMobs; m++) s = recordRoboRunMobKill(s, 3).state;
  s = completeCurrentRoboRound(s, 0.1, 0.4, 0.7).state;
  s = skipRoboRunUpgradeAndContinue(s, 0.6).state;
  assert.equal(s.roboChallenge!.activeRun!.round, 3);

  // Round 3 clear awards white_drive milestone!
  const run3 = s.roboChallenge!.activeRun!;
  s = recordRoboRunPollen(s, run3.targetFieldId, run3.targetPollen);
  for (let m = 0; m < run3.targetMobs; m++) s = recordRoboRunMobKill(s, 3).state;
  const clearR3 = completeCurrentRoboRound(s, 0.2, 0.5, 0.8);
  assert.equal(clearR3.driveReward, 'white_drive');
  s = clearR3.state;
  assert.ok(getItemCount(s, 'white_drive') >= 1);

  // Finish run -> clears activeRun & persists bestRound = 3
  const finished = finishRoboChallengeRun(s);
  assert.equal(finished.ok, true);
  assert.equal(finished.roundReached, 3);
  s = finished.state;
  assert.equal(s.roboChallenge!.activeRun, null);
  assert.equal(s.roboChallenge!.bestRound, 3);

  // Cog Amulet now eligible for Tier 1 (Bronze) -> forge updates getAmuletBonuses
  const cogTier = getCogAmuletEligibleTier(s);
  assert.equal(cogTier?.tier, 1);
  s = { ...s, cogs: 200 };
  const forgedCog = forgeOrRerollCogAmulet(s, 0.5, 0.5);
  assert.equal(forgedCog.ok, true);
  s = forgedCog.state;
  assert.equal(s.amulets?.cog?.tier, 1);
  assert.ok(getAmuletBonuses(s).pollenBonus > 0);

  // Digital Bee locked at bestRound 3, unlocked at bestRound >= 5 with 60 cogs + 1 glitched_drive
  assert.equal(unlockOrPlaceDigitalBee(s, { nowMs: 200_000 }).reason, 'round_locked');
  s = {
    ...s,
    roboChallenge: { ...s.roboChallenge!, bestRound: DIGITAL_BEE_UNLOCK_REQUIREMENT.minBestRound },
  };
  const buyGlitched = buyRoboDriveOffer(s, 'glitched_drive');
  assert.equal(buyGlitched.ok, true);
  s = buyGlitched.state;

  const digitalUnlock = unlockOrPlaceDigitalBee(s, { nowMs: 200_000 });
  assert.equal(digitalUnlock.ok, true);
  assert.equal(digitalUnlock.bought, true);
  assert.equal(digitalUnlock.bee?.speciesId, 'digital');
  s = digitalUnlock.state;

  // Enhancing Digital Bee with Red & White Drives permanently scales DigitalDriveBonuses & stats
  s = buyRoboDriveOffer(s, 'red_drive').state;
  const capBeforeEnh = getGatherCoefficient(s);
  s = enhanceDigitalBeeWithDrive(s, 'red_drive').state;
  s = enhanceDigitalBeeWithDrive(s, 'white_drive').state;
  const dBonuses = getDigitalDriveBonuses(s);
  assert.equal(dBonuses.hasDigitalBee, true);
  assert.ok(dBonuses.redPollenBonus > 0);
  assert.ok(dBonuses.attackBonus > 0);
  assert.ok(dBonuses.whitePollenBonus > 0);
  assert.ok(dBonuses.convertBonus > 0);
  assert.ok(getGatherCoefficient(s) >= capBeforeEnh);
});

test('Phase 6 Stickers & Sticker Stack grant rewards, +0.7% global pollen per sticker, and deterministic drops', () => {
  let s = createInitialSaveState(1_000);
  const baseGather = getGatherCoefficient(s);

  // Deterministic drop checks
  assert.equal(rollStickerDrop('field', 0.9, 0.5), null);
  const dropped = rollStickerDrop('boss', 0.1, 0.25);
  assert.ok(dropped !== null);

  // Add stickers and stack two distinct stickers
  s = addSticker(s, 'simple_sun', 2);
  s = addSticker(s, 'diamond_crown', 1);
  assert.equal(getStickerCount(s, 'simple_sun'), 2);
  assert.equal(isStickerStacked(s, 'simple_sun'), false);

  const stack1 = stackSticker(s, 'simple_sun');
  assert.equal(stack1.ok, true);
  assert.equal(stack1.state.honey, s.honey + stack1.sticker!.stackRewardHoney);
  assert.equal(stack1.state.tickets, s.tickets + stack1.sticker!.stackRewardTickets);
  assert.equal(getStickerCount(stack1.state, 'simple_sun'), 1);
  assert.equal(isStickerStacked(stack1.state, 'simple_sun'), true);

  // Duplicate stack is rejected
  assert.equal(stackSticker(stack1.state, 'simple_sun').reason, 'already_stacked');

  const stack2 = stackSticker(stack1.state, 'diamond_crown');
  assert.equal(stack2.ok, true);
  s = stack2.state;

  const bonuses = getStickerStackBonuses(s);
  assert.equal(bonuses.stackedCount, 2);
  assert.equal(bonuses.totalOwnedCount, 1);
  // 1.4% from 2 stacked stickers (2 * 0.7%) + 5.5% from diamond_crown = 6.9% pollenBonus
  assert.ok(Math.abs(bonuses.pollenBonus - 0.069) < 1e-6);
  assert.ok(bonuses.whitePollenBonus >= 0.028);
  assert.ok(bonuses.capacityBonus >= 0.07);

  assert.ok(getGatherCoefficient(s) > baseGather);
  assert.ok(getPlayerStatSummary(s).capacity > getBackpackCapacity(createInitialSaveState(1_000)));
});

test('Phase 7 world event scheduler, Meteor Shower, and Gumdrop Rain', () => {
  const baseNow = Date.UTC(2026, 11, 15, 12, 0, 0);
  let s = createInitialSaveState(baseNow);

  // Starter player (<5 bees) cannot start Gumdrop Rain or Meteor Shower
  assert.equal(canStartGumdropRain(s, baseNow).reason, 'need_bees');
  assert.equal(canStartMeteorShower(s, baseNow).reason, 'need_bees');
  assert.equal(hasMythicOrGreaterEventAccess(s), false);

  // Add a mythic bee -> Meteor Shower unlocks even below 10 bees!
  const withMythic: GameSaveState = {
    ...s,
    bees: [
      ...s.bees,
      { uid: 'm-1', speciesId: 'fuzzy', level: 1, xp: 0 },
    ],
  };
  assert.equal(hasMythicOrGreaterEventAccess(withMythic), true);
  assert.equal(canStartMeteorShower(withMythic, baseNow).ok, true);

  // Build 10-bee hive
  s = {
    ...s,
    hiveSlots: 12,
    bees: Array.from({ length: METEOR_SHOWER_REQUIRED_BEES }, (_, i) => ({
      uid: `ev-${i}`,
      speciesId: 'basic' as const,
      level: 3,
      xp: 0,
    })),
  };
  assert.equal(GUMDROP_RAIN_REQUIRED_BEES, 5);
  assert.equal(canStartGumdropRain(s, baseNow).ok, true);
  assert.equal(canStartMeteorShower(s, baseNow).ok, true);

  // Start Meteor Shower & verify cooldown + drop calculation
  const msStart = startMeteorShowerSave(s, baseNow);
  assert.equal(msStart.ok, true);
  s = msStart.state;
  const msBlocked = canStartMeteorShower(s, baseNow + 30_000);
  assert.equal(msBlocked.ok, false);
  assert.equal(msBlocked.reason, 'cooldown');
  assert.equal(msBlocked.remainingSec, METEOR_SHOWER_COOLDOWN_SEC - 30);

  const meteorDrop = computeMeteorDropReward(s.bees.length, 0.97);
  assert.ok(meteorDrop.honey > 0);
  assert.equal(meteorDrop.itemId, 'star_jelly');

  // Start Gumdrop Rain & verify cooldown + drop calculation
  const grStart = startGumdropRainSave(s, baseNow);
  assert.equal(grStart.ok, true);
  s = grStart.state;
  assert.equal(canStartGumdropRain(s, baseNow + 10_000).remainingSec, GUMDROP_RAIN_COOLDOWN_SEC - 10);
  const gDrop = computeGumdropDropReward(s.bees.length, 0.95);
  assert.ok(gDrop.gumdrops >= 1);
  assert.equal(gDrop.glue, 1);

  // Scheduler aggregates all 6 world events accurately
  const schedule = getScheduledEventsStatus(
    s,
    {
      sproutActive: false,
      honeystormRemainingSec: 0,
      meteorShowerRemainingSec: 25,
      gumdropRainRemainingSec: 0,
      stickBugRemainingSec: 0,
      mondoChickActive: false,
    },
    baseNow + 30_000,
  );
  assert.equal(schedule.length, 6);
  const meteorStatus = schedule.find((e) => e.id === 'meteor_shower')!;
  assert.equal(meteorStatus.active, true);
  assert.equal(meteorStatus.activeRemainingSec, 25);
  const mondoStatus = schedule.find((e) => e.id === 'mondo_chick')!;
  assert.equal(mondoStatus.unlocked, false);
});

test('Phase 7 Memory Match minigame (3 tiers), Ant Challenge, Ant Amulet, and v8->v9 save sanitization', () => {
  assert.equal(MEMORY_MATCH_TIERS.length, 3);
  assert.equal(ANT_MOB_VARIANTS.length, 5);
  assert.equal(ANT_AMULET_TIERS.length, 5);
  assert.equal(AMULET_KINDS.includes('ant'), true);

  let s: GameSaveState = {
    ...createInitialSaveState(10_000),
    honey: 200_000,
    tickets: 50,
    hiveSlots: 25,
    bees: Array.from({ length: 25 }, (_, i) => ({
      uid: `mm-${i}`,
      speciesId: 'basic' as const,
      level: 4,
      xp: 0,
    })),
  };

  // Deterministic board integrity for all 3 tiers
  for (const tier of MEMORY_MATCH_TIERS) {
    let seed = 0.13;
    const rng = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };
    const board = createMemoryMatchBoard(tier.id, rng);
    assert.equal(board.length, tier.pairsCount * 2);
    const pairCounts: Record<string, number> = {};
    for (const card of board) {
      pairCounts[card.pairId] = (pairCounts[card.pairId] ?? 0) + 1;
    }
    for (const cnt of Object.values(pairCounts)) {
      assert.equal(cnt, 2);
    }
  }

  // Start Extreme Memory Match -> deducts honey, starts cooldown, collects matched prizes
  const honeyBefore = s.honey;
  const mmStart = startMemoryMatchSession(s, 'extreme', 50_000, () => 0.25);
  assert.equal(mmStart.ok, true);
  assert.equal(mmStart.cards.length, 20);
  s = mmStart.state;
  assert.equal(s.honey, honeyBefore - MEMORY_MATCH_TIERS[2].honeyCost);
  assert.equal(canPlayMemoryMatch(s, 'extreme', 60_000).reason, 'cooldown');

  const ticketsBefore = s.tickets;
  s = applyMemoryMatchCompletion(s, [
    { itemId: 'tickets', amount: 18, label: '18 билетов', weight: 1, color: '#FBBF24' },
    { itemId: 'diamond_egg', amount: 1, label: 'Алмазное яйцо', weight: 1, color: '#38BDF8' },
  ]);
  assert.equal(s.tickets, ticketsBefore + 18);
  assert.equal(getItemCount(s, 'diamond_egg'), 1);

  // Ant Challenge: starter save starts with 1 ant_pass; free pass cooldown & purchases work
  assert.equal(getItemCount(s, 'ant_pass'), 1);
  const freeAnt = claimFreeAntPass(s, 100_000);
  assert.equal(freeAnt.ok, true);
  assert.equal(getItemCount(freeAnt.state, 'ant_pass'), 2);
  assert.equal(getAntPassFreeCooldownRemainingSec(freeAnt.state, 100_000), ANT_PASS_FREE_COOLDOWN_SEC);
  assert.equal(claimFreeAntPass(freeAnt.state, 120_000).ok, false);

  const boughtHoney = buyAntPass(freeAnt.state, 'honey');
  assert.equal(boughtHoney.ok, false);
  assert.equal(boughtHoney.reason, 'tickets_only');
  const boughtTickets = buyAntPass(freeAnt.state, 'tickets');
  assert.equal(boughtTickets.ok, true);
  assert.equal(boughtTickets.state.tickets, freeAnt.state.tickets - ANT_PASS_TICKET_COST);
  s = boughtTickets.state;

  assert.equal(canStartAntChallenge(s).ok, true);
  const startedAnt = startAntChallengeSave(s, 200_000);
  assert.equal(startedAnt.ok, true);
  assert.equal(getItemCount(startedAnt.state, 'ant_pass'), getItemCount(s, 'ant_pass') - 1);
  s = startedAnt.state;

  // Complete Ant Challenge with score 420 -> Golden rank & eligible for Tier 3 Ant Amulet
  const antFinish = applyAntChallengeRewards(s, 420, 265_000, 0.4);
  assert.equal(antFinish.summary.rankLabel, getAntRankLabel(420));
  assert.equal(antFinish.summary.isNewRecord, true);
  s = antFinish.state;
  assert.equal(s.events?.bestAntScore, 420);

  const antTier = getAntAmuletEligibleTier(s);
  assert.equal(antTier?.tier, 3);
  const baseCritStats = getCritStats(undefined, s.bees, 0, s);
  const forgedAnt = forgeOrRerollAntAmulet(s, 0.5, 0.5);
  assert.equal(forgedAnt.ok, true);
  s = forgedAnt.state;
  assert.equal(s.amulets?.ant?.tier, 3);
  assert.ok(getAmuletBonuses(s).critPowerBonus > 0);
  assert.ok(getCritStats(undefined, s.bees, 0, s).critMultiplier > baseCritStats.critMultiplier);

  // Sanitization & v8 -> v9 migration preserves/clamps Phase 7 event fields cleanly
  const migratedV8 = deserializeSaveState(
    JSON.stringify({
      saveVersion: 8,
      honey: 9000,
      events: {
        lastMeteorShowerAtMs: 123_000,
        lastGumdropRainAtMs: 234_000,
        lastMemoryMatchAtMs: { normal: 400_000, bad_tier: 999 },
        lastFreeAntPassAtMs: 450_000,
        lastAntChallengeAtMs: 500_000,
        bestAntScore: 360.8,
      },
    }),
  );
  assert.equal(migratedV8.saveVersion, SAVE_VERSION);
  assert.equal(migratedV8.events?.lastMeteorShowerAtMs, 123_000);
  assert.equal(migratedV8.events?.lastGumdropRainAtMs, 234_000);
  assert.deepEqual(migratedV8.events?.lastMemoryMatchAtMs, { normal: 400_000 });
  assert.equal(migratedV8.events?.bestAntScore, 360);
  assert.equal(ANT_CHALLENGE_REQUIRED_BEES, 10);
});

test('Phase 8 Mastery Ranks, 15 Meta Milestones, Collection Index, Economy scaling, Offline Summary, and Save Import', () => {
  assert.equal(MASTERY_RANKS.length, 10);
  assert.equal(META_MILESTONES.length, 15);

  // Fresh starter state starts at Rank 1 with zero passive bonuses
  const starter = createInitialSaveState(100_000);
  const starterMastery = getMasteryRankSummary(starter);
  assert.equal(starterMastery.rank.rank, 1);
  assert.deepEqual(starterMastery.bonuses, {
    pollenBonus: 0,
    capacityBonus: 0,
    convertBonus: 0,
    attackBonus: 0,
  });
  assert.equal(claimMetaMilestone(starter, 'first_honey').reason, 'not_reached');

  // Build progressed state that hits multiple milestones & advances Mastery Rank
  let s: GameSaveState = {
    ...starter,
    honey: 500_000,
    hiveSlots: 25,
    discoveredFields: [
      'dandelion',
      'sunflower',
      'mushroom',
      'blue_flower',
      'clover',
      'strawberry',
      'spider',
      'bamboo',
      'pineapple',
      'stump',
    ],
    bees: [
      { uid: 'p8-1', speciesId: 'basic', level: 5, xp: 0, gifted: true },
      { uid: 'p8-2', speciesId: 'bomber', level: 5, xp: 0, gifted: true },
      { uid: 'p8-3', speciesId: 'brave', level: 5, xp: 0, gifted: true },
      { uid: 'p8-4', speciesId: 'bumble', level: 5, xp: 0, gifted: true },
      { uid: 'p8-5', speciesId: 'cool', level: 5, xp: 0, gifted: true },
      { uid: 'p8-6', speciesId: 'hasty', level: 5, xp: 0, gifted: true },
      { uid: 'p8-7', speciesId: 'looker', level: 5, xp: 0, gifted: true },
      { uid: 'p8-8', speciesId: 'rad', level: 5, xp: 0, gifted: true },
      { uid: 'p8-9', speciesId: 'rascal', level: 5, xp: 0 },
      { uid: 'p8-10', speciesId: 'stubborn', level: 5, xp: 0 },
      ...Array.from({ length: 15 }, (_, i) => ({
        uid: `p8-extra-${i}`,
        speciesId: 'basic' as const,
        level: 4,
        xp: 0,
      })),
    ],
    stats: {
      ...starter.stats,
      totalHoney: 2_000_000,
      bossesDefeated: 6,
    },
  };

  const baselineGather = getGatherCoefficient(s);
  const baselineCap = getBackpackCapacity(s);
  const baselineConvert = getConvertRatePerSec(s);
  const baselineAttack = getSwarmAttackMultiplier(undefined, s.bees, 0, s);

  const claimableBefore = getClaimableMetaMilestonesCount(s);
  assert.ok(claimableBefore >= 5);
  assert.ok(getTabBadgeCounts(s).ranks >= claimableBefore);

  // Claim all currently reached milestones (excluding grand_beekeeper)
  const viewsBefore = getMetaMilestoneViews(s);
  for (const v of viewsBefore) {
    if (v.reached && !v.claimed) {
      const res = claimMetaMilestone(s, v.def.id);
      assert.equal(res.ok, true);
      s = res.state;
      assert.equal(claimMetaMilestone(s, v.def.id).reason, 'already_claimed');
    }
  }

  const afterMastery = getMasteryRankSummary(s);
  assert.ok(afterMastery.rank.rank >= 4);
  assert.ok(afterMastery.bonuses.pollenBonus > 0);
  assert.ok(afterMastery.bonuses.capacityBonus > 0);
  assert.ok(afterMastery.bonuses.convertBonus > 0);
  assert.ok(afterMastery.bonuses.attackBonus > 0);

  // Economy & badge integration
  assert.ok(getGatherCoefficient(s) > baselineGather);
  assert.ok(getBackpackCapacity(s) > baselineCap);
  assert.ok(getConvertRatePerSec(s) > baselineConvert);
  assert.ok(getSwarmAttackMultiplier(undefined, s.bees, 0, s) > baselineAttack);
  assert.equal(getClaimableMetaMilestonesCount(s), 0);

  // Collection Index reflects unlocked counts
  const collection = getCollectionProgress(s);
  assert.equal(collection.uniqueBeesOwned, 10);
  assert.equal(collection.uniqueGiftedOwned, 8);
  assert.equal(collection.unlockedFieldsCount, 10);
  assert.ok(collection.overallPercent > 10 && collection.overallPercent <= 100);

  // Offline Summary returns null < 60s and captures ready planter/blender after >= 60s
  const withWork: GameSaveState = {
    ...s,
    lastSavedAtMs: 1_000_000,
    planters: [
      {
        slot: 0,
        planterId: 'paper',
        fieldId: 'clover',
        plantedAtMs: 1_000_000,
        durationSec: 120,
        progressSec: 10,
      },
    ],
    blenderQueue: {
      recipeId: BLENDER_RECIPES[0].id,
      count: 1,
      durationSec: 60,
      progressSec: 5,
      startedAtMs: 1_000_000,
    },
  };
  const shortOffline = applyOfflineProgress(withWork, 1_030_000);
  assert.equal(computeOfflineSummary(withWork, shortOffline, 1_030_000), null);

  const longNow = 1_000_000 + 180_000;
  const longOffline = applyOfflineProgress(withWork, longNow);
  const summary = computeOfflineSummary(withWork, longOffline, longNow);
  assert.ok(summary);
  assert.equal(summary.elapsedSec, 180);
  assert.equal(summary.readyPlantersCount, 1);
  assert.equal(summary.blenderCompleted, true);

  // Save JSON Import validation & round-trip
  assert.equal(importSaveStateFromText('').ok, false);
  assert.equal(importSaveStateFromText('not json').ok, false);
  assert.equal(importSaveStateFromText('{"foo": 1}').ok, false);
  const exported = serializeSaveState(s);
  const imported = importSaveStateFromText(exported);
  assert.equal(imported.ok, true);
  assert.equal(imported.state?.bees.length, s.bees.length);
  assert.equal(imported.state?.honey, s.honey);
});

test('Step 1 Hive: swapHiveBees & autoTransformBeeWithJelly', () => {
  const base = createInitialSaveState(100_000);
  let s: GameSaveState = {
    ...base,
    hiveSlots: 5,
    bees: [
      {
        uid: 'bee-a',
        speciesId: 'basic',
        level: 7,
        xp: 42,
        mutation: { kind: 'gather', valuePct: 12 },
        radioactive: true,
      },
      { uid: 'bee-b', speciesId: 'cool', level: 4, xp: 5 },
      { uid: 'bee-ev', speciesId: 'tabby', level: 8, xp: 10 },
    ],
  };
  s = addInventoryItem(s, 'royal_jelly', 10);
  s = addInventoryItem(s, 'star_jelly', 2);

  // Swap valid slots & reject self / invalid UID
  assert.equal(swapHiveBees(s, 'bee-a', 'bee-a').ok, false);
  assert.equal(swapHiveBees(s, 'bee-a', 'missing').ok, false);
  const swapped = swapHiveBees(s, 'bee-a', 'bee-b');
  assert.equal(swapped.ok, true);
  assert.deepEqual(
    swapped.state.bees.map((b) => b.uid),
    ['bee-b', 'bee-a', 'bee-ev'],
  );
  s = swapped.state;

  // Event bees and invalid targets are rejected without spending jelly
  assert.equal(
    autoTransformBeeWithJelly(s, 'bee-ev', 'royal_jelly', 'mythic').reason,
    'is_event_bee',
  );
  assert.equal(
    autoTransformBeeWithJelly(s, 'bee-a', 'royal_jelly', 'tabby').reason,
    'invalid_target',
  );
  assert.equal(getItemCount(s, 'royal_jelly'), 10);

  // Deterministic RNG: attempt 1 -> rare (0.1), attempt 2 -> mythic (0.9995, gifted 0.9)
  const seq = [0.1, 0.2, 0.9, 0.9995, 0.1, 0.9];
  let idx = 0;
  const detRng = () => seq[idx++ % seq.length];

  const autoRes = autoTransformBeeWithJelly(
    s,
    'bee-a',
    'royal_jelly',
    'mythic',
    20,
    detRng,
  );
  assert.equal(autoRes.ok, true);
  assert.equal(autoRes.matched, true);
  assert.equal(autoRes.attempts, 2);
  assert.equal(autoRes.finalSpecies?.rarity, 'mythic');
  assert.equal(getItemCount(autoRes.state, 'royal_jelly'), 8);
  const movedBee = autoRes.state.bees.find((b) => b.uid === 'bee-a')!;
  assert.equal(movedBee.level, 7);
  assert.equal(movedBee.xp, 42);
  assert.deepEqual(movedBee.mutation, { kind: 'gather', valuePct: 12 });
  assert.equal(movedBee.radioactive, true);

  // Exhausting star_jelly looking for mythic when rng rolls rare -> ok: true, matched: false
  const exhaustRes = autoTransformBeeWithJelly(
    autoRes.state,
    'bee-b',
    'star_jelly',
    'mythic',
    10,
    () => 0.1,
  );
  assert.equal(exhaustRes.ok, true);
  assert.equal(exhaustRes.matched, false);
  assert.equal(exhaustRes.attempts, 2);
  assert.equal(getItemCount(exhaustRes.state, 'star_jelly'), 0);
  assert.equal(exhaustRes.becameGifted, true);
});

test('Step 2 Mountain Map: gates, field teleport, and zone tiers', () => {
  // Every field in FIELDS belongs to exactly one MOUNTAIN_ZONE_TIERS entry matching its requiredBees
  const tierFieldIds = MOUNTAIN_ZONE_TIERS.flatMap((t) => t.fieldIds);
  assert.equal(tierFieldIds.length, FIELDS.length);
  assert.equal(new Set(tierFieldIds).size, FIELDS.length);
  for (const tier of MOUNTAIN_ZONE_TIERS) {
    for (const fid of tier.fieldIds) {
      assert.equal(FIELD_BY_ID[fid].requiredBees, tier.tierBees);
    }
  }

  const base = createInitialSaveState();

  // With 1 starting bee: 0-bee fields unlocked, higher gates locked
  assert.equal(canTeleportToField(base, 'dandelion').ok, true);
  assert.equal(canTeleportToField(base, 'mountain_top').ok, false);
  assert.equal(canTeleportToField(base, 'mountain_top').requiredBees, 35);

  // Helper to grow swarm cleanly
  const withBees = (count: number): GameSaveState => ({
    ...base,
    bees: Array.from({ length: count }, (_, i) => ({
      uid: `b-${i}`,
      speciesId: 'basic',
      level: 1,
      xp: 0,
    })),
  });

  const fiveBees = withBees(5);
  assert.equal(canTeleportToField(fiveBees, 'spider').ok, true);
  assert.equal(canTeleportToField(fiveBees, 'stump').ok, false);

  const thirtyFiveBees = withBees(35);
  assert.equal(canTeleportToField(thirtyFiveBees, 'mountain_top').ok, true);

  const summary5 = getMountainZoneSummary(fiveBees);
  assert.equal(summary5.length, 6);
  assert.equal(summary5[0].unlocked, true);
  assert.equal(summary5[1].unlocked, true);
  assert.equal(summary5[2].unlocked, false);
  assert.equal(summary5[5].tier.tierBees, 35);
});

test('Custom per-tool farming patterns match rake lanes, clippers wedge, honey dipper bowl, scythe arc, petal lobes, and pulsar ring', () => {
  const rake = TOOLS.find((t) => t.id === 'rake')!;
  // Hits along the 4 parallel rake lanes in front, misses between lanes
  assert.equal(isPointInToolZone(0, 0, 0, rake, 60, 17), true);
  assert.equal(isPointInToolZone(0, 0, 0, rake, 60, 0), false);
  assert.equal(isPointInToolZone(0, 0, 0, rake, -60, 0), false);

  const clippers = TOOLS.find((t) => t.id === 'clippers')!;
  assert.equal(isPointInToolZone(0, 0, 0, clippers, 55, 10), true);
  assert.equal(isPointInToolZone(0, 0, 0, clippers, 55, 80), false);

  const dipper = TOOLS.find((t) => t.id === 'honey_dipper')!;
  assert.equal(isPointInToolZone(0, 0, 0, dipper, dipper.range * 0.5, 0), true);
  assert.equal(isPointInToolZone(0, 0, 0, dipper, -dipper.range * 0.5, 0), false);

  const scythe = TOOLS.find((t) => t.id === 'scythe')!;
  // Outer arc hits, inner mid-gap misses beyond close radius
  assert.equal(isPointInToolZone(0, 0, 0, scythe, scythe.range * 0.75, 0), true);
  assert.equal(isPointInToolZone(0, 0, 0, scythe, scythe.range * 0.25, 0), false);

  const petal = TOOLS.find((t) => t.id === 'petal_wand')!;
  assert.equal(isPointInToolZone(0, 0, 0, petal, petal.range * 0.85, 0), true);

  const pulsar = TOOLS.find((t) => t.id === 'pulsar')!;
  assert.equal(isPointInToolZone(0, 0, 0, pulsar, -pulsar.range * 0.8, 0), true);
  assert.equal(isPointInToolZone(0, 0, 0, pulsar, 0, pulsar.range * 0.8), true);
});

test('10x10 moveBeeToHiveSlot, tunnel_bear->tunnel_golem migration, mob loot/sticker pools, and tool layerBreak', () => {
  // Move bee to empty unlocked slot, swap occupied slots, and reject locked/invalid slots
  let s = createInitialSaveState();
  s = {
    ...s,
    hiveSlots: 10,
    bees: [
      { uid: 'b-0', speciesId: 'basic', level: 2, xp: 0, hiveSlot: 0 },
      { uid: 'b-1', speciesId: 'cool', level: 3, xp: 0, hiveSlot: 1 },
    ],
  };

  const movedEmpty = moveBeeToHiveSlot(s, 'b-0', 8);
  assert.equal(movedEmpty.ok, true);
  assert.equal(movedEmpty.state.bees.find((b) => b.uid === 'b-0')?.hiveSlot, 8);
  assert.equal(movedEmpty.state.bees.find((b) => b.uid === 'b-1')?.hiveSlot, 1);

  const swappedOccupied = moveBeeToHiveSlot(movedEmpty.state, 'b-0', 1);
  assert.equal(swappedOccupied.ok, true);
  assert.equal(swappedOccupied.state.bees.find((b) => b.uid === 'b-0')?.hiveSlot, 1);
  assert.equal(swappedOccupied.state.bees.find((b) => b.uid === 'b-1')?.hiveSlot, 8);

  assert.equal(moveBeeToHiveSlot(s, 'b-0', 10).ok, false);
  assert.equal(moveBeeToHiveSlot(s, 'b-0', -1).ok, false);

  // Legacy tunnel_bear kill count migrates to tunnel_golem
  const migratedGolem = deserializeSaveState(
    JSON.stringify({
      saveVersion: 9,
      stats: { bossesByKind: { tunnel_bear: 3, king_beetle: 2 } },
    }),
  );
  assert.equal(migratedGolem.saveVersion, SAVE_VERSION);
  assert.equal(migratedGolem.stats.bossesByKind?.tunnel_golem, 3);
  assert.equal(migratedGolem.stats.bossesByKind?.king_beetle, 2);

  // Every mob defines unique lootTable and valid rare sticker drop pool
  for (const mob of Object.values(MOBS)) {
    assert.ok(Array.isArray(mob.lootTable) && mob.lootTable.length > 0, `missing lootTable for ${mob.kind}`);
    assert.ok((mob.stickerChance ?? 0) > 0, `missing stickerChance for ${mob.kind}`);
    assert.ok(Array.isArray(mob.stickerPool) && mob.stickerPool.length > 0, `missing stickerPool for ${mob.kind}`);
    for (const sid of mob.stickerPool) {
      assert.ok(sid in STICKER_BY_ID, `unknown sticker ${sid} on mob ${mob.kind}`);
    }
  }

  // Every tool defines differential layerBreak >= 1 and high-tier tools break 2+ flower layers
  for (const tool of TOOLS) {
    assert.ok(
      typeof tool.layerBreak === 'number' && Number.isInteger(tool.layerBreak) && tool.layerBreak >= 1,
      `invalid layerBreak for ${tool.id}`,
    );
  }
  assert.ok((TOOLS[TOOLS.length - 1].layerBreak ?? 0) >= 2);
});

test('clickToMove defaults to false and survives save serialization/deserialization', () => {
  const initial = createInitialSaveState();
  assert.equal(initial.clickToMove, false);

  const legacy = deserializeSaveState(JSON.stringify({ saveVersion: 9, honey: 42 }));
  assert.equal(legacy.saveVersion, SAVE_VERSION);
  assert.equal(legacy.clickToMove, false);

  const enabled = deserializeSaveState(
    serializeSaveState({ ...initial, clickToMove: true }),
  );
  assert.equal(enabled.clickToMove, true);
});

test('getBackpackCapacity, isBackpackFull, addPollen, and addColoredPollenBatch agree with active capacity buffs', () => {
  const s = createInitialSaveState();
  const baseCap = getBackpackCapacity(s);
  assert.equal(baseCap, 200);

  let buffs = createInitialActiveBuffs();
  buffs = applyBuffStack(buffs, 'blue_drive_boost', 10);
  const buffedCap = getBackpackCapacity(s, buffs, 10);
  assert.equal(buffedCap, 250);

  const nearBase = { ...s, pollen: 200 };
  assert.equal(isBackpackFull(nearBase), true);
  assert.equal(isBackpackFull(nearBase, buffs, 10), false);

  const batchRes = addColoredPollenBatch(nearBase, { white: 30, blue: 10 }, buffs, 10);
  assert.equal(batchRes.added, 40);
  assert.equal(batchRes.state.pollen, 240);
  assert.equal(batchRes.isFull, false);

  const singleRes = addPollen(batchRes.state, 20, 'blue', buffs, 10);
  assert.equal(singleRes.added, 10);
  assert.equal(singleRes.overflow, 10);
  assert.equal(singleRes.state.pollen, buffedCap);
  assert.equal(singleRes.isFull, true);
  assert.equal(isBackpackFull(singleRes.state, buffs, 10), true);
});

test('hash2D is deterministic and bounded in [0, 1)', () => {
  const sampleA1 = hash2D(17, -42);
  const sampleA2 = hash2D(17, -42);
  assert.equal(sampleA1, sampleA2);

  let min = 1;
  let max = 0;
  for (let ix = -15; ix <= 15; ix++) {
    for (let iy = -15; iy <= 15; iy++) {
      const v = hash2D(ix * 7 + 3, iy * 11 - 5);
      assert.ok(v >= 0 && v < 1, `out-of-range hash2D value: ${v}`);
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }
  assert.ok(max - min > 0.7, 'hash2D values should span most of [0, 1)');
  assert.notEqual(hash2D(1, 2), hash2D(2, 1));
});

test('C1 hero balance uses PLAYER_BASE_SPEED ≈ 270 and PLAYER_SWING_YIELD_MULT = 0.7', () => {
  assert.ok(PLAYER_BASE_SPEED >= 255 && PLAYER_BASE_SPEED <= 285);
  assert.equal(PLAYER_SWING_YIELD_MULT, 0.7);
  assert.equal(Math.round(computeToolSwingPower(20, 1.5, 2) * 100) / 100, 42);
});

test('C2 bee balance enforces BEE_BASE_SPEED, 0.5x convert speed slowdown, and slower attack cadence', () => {
  assert.ok(BEE_BASE_SPEED >= 250 && BEE_BASE_SPEED <= 340);
  assert.equal(BEE_CONVERT_SPEED_MULT, 0.5);
  assert.ok(BEE_BASE_ATTACK_COOLDOWN >= 1.5);
});

test('C3 mob/boss attackStyle coverage and computeLeadAimTarget velocity prediction', () => {
  for (const mob of Object.values(MOBS)) {
    assert.ok(mob.attackStyle, `mob ${mob.kind} should declare attackStyle`);
  }
  for (const boss of BOSSES) {
    assert.ok(boss.attackStyle, `boss ${boss.kind} should declare attackStyle`);
  }

  const ahead = computeLeadAimTarget(0, 0, 100, 50, 200, -100, 0.5, 145);
  assert.equal(Math.round(ahead.x), 200);
  assert.equal(Math.round(ahead.y), 0);

  // Clamped to maxLeadDist
  const clamped = computeLeadAimTarget(0, 0, 100, 100, 1000, 0, 1.0, 120);
  assert.equal(Math.round(clamped.x), 220);
  assert.equal(Math.round(clamped.y), 100);
});

test('C4 mob and boss level scales monotonically with progress power', () => {
  const starter = createInitialSaveState();
  const starterPower = getProgressPower(starter);
  assert.equal(getMobLevel(starter, 1), 1);

  const lateGame: GameSaveState = {
    ...starter,
    toolId: 'porcelain_dipper',
    backpackId: 'port_o_hive',
    maskId: 'gummy_mask',
    bootsId: 'coconut_clogs',
    beltId: 'petal_belt',
    bees: Array.from({ length: 20 }, (_, i) => ({
      uid: `b-${i}`,
      speciesId: 'basic',
      level: 8,
      xp: 0,
      gifted: false,
    })),
    stats: {
      ...starter.stats,
      bossesDefeated: 12,
      bossesByKind: { king_beetle: 4 },
    },
  };

  assert.ok(getProgressPower(lateGame) > starterPower + 10);
  assert.ok(getMobLevel(lateGame, 1) > getMobLevel(starter, 1));
  assert.ok(getBossDynamicLevel(lateGame, 'king_beetle', 1) >= 5);

  const ladybug = {
    kind: 'ladybug' as const,
    name: 'Божья коровка',
    maxHp: 60,
    damage: 10,
    speed: 126,
    aggroRadius: 280,
    attackCooldown: 1.25,
    respawnSec: 28,
    bodyColor: '#EF4444',
    accentColor: '#1C1917',
    rewardHoney: 45,
    rewardTreats: 2,
    ticketChance: 0.25,
  };
  assert.equal(getScaledMobStats(ladybug, 1).maxHp, 60);
  assert.ok(getScaledMobStats(ladybug, 5).maxHp > 120);
  assert.ok(getScaledMobStats(ladybug, 5).rewardHoney > 90);
});

test('D1 boss amulet drop generates King Beetle & Shell amulets with armor and equip/keep choices', () => {
  let s = createInitialSaveState();
  const baseDef = getTotalDefenseAndHpBonuses(s);

  // Stump Snail drops Shell amulet with armor (defenseBonus)
  const snailOffer = rollBossAmuletDrop(s, BOSS_BY_ID.stump_snail, 3, 0.4, 0.75, 0.1);
  assert.ok(snailOffer);
  assert.equal(snailOffer.kind, 'shell');
  assert.ok((snailOffer.candidate.bonuses.defenseBonus ?? 0) >= 0.11);
  assert.equal(snailOffer.previous, null);

  // Equip new shell amulet -> increases defense & maxHpBonus and persists across save
  const equippedRes = resolveBossAmuletDrop(s, snailOffer, 'equip');
  assert.equal(equippedRes.equipped, true);
  s = equippedRes.state;
  assert.equal(s.amulets?.shell?.kind, 'shell');

  const buffedDef = getTotalDefenseAndHpBonuses(s);
  assert.ok(buffedDef.defenseBonus > baseDef.defenseBonus);
  assert.ok(buffedDef.maxHpBonus > baseDef.maxHpBonus);

  const roundtrip = deserializeSaveState(serializeSaveState(s));
  assert.equal(roundtrip.amulets?.shell?.tier, snailOffer.candidate.tier);
  assert.equal(
    roundtrip.amulets?.shell?.bonuses.defenseBonus,
    snailOffer.candidate.bonuses.defenseBonus,
  );

  // King Beetle drops king_beetle amulet; choosing keep_old preserves equipped and grants honey compensation
  const kbFirst = rollBossAmuletDrop(s, BOSS_BY_ID.king_beetle, 2, 0.2, 0.6, 0.1);
  assert.ok(kbFirst);
  assert.equal(kbFirst.kind, 'king_beetle');
  s = resolveBossAmuletDrop(s, kbFirst, 'equip').state;
  const oldRolls = s.amulets!.king_beetle!.rolls;

  const kbSecond = rollBossAmuletDrop(s, BOSS_BY_ID.king_beetle, 2, 0.8, 0.3, 0.1)!;
  const honeyBefore = s.honey;
  const kept = resolveBossAmuletDrop(s, kbSecond, 'keep_old');
  assert.equal(kept.equipped, false);
  assert.equal(kept.state.amulets?.king_beetle?.rolls, oldRolls);
  assert.equal(kept.state.honey, honeyBefore + kept.salvageHoney);
});

test('D2 planters grant field pollen bonus, support reclaiming, and drop bitterberry on color match', () => {
  let s = createInitialSaveState();
  s = {
    ...s,
    honey: 50_000,
    hiveSlots: 15,
    bees: Array.from({ length: 15 }, (_, i) => ({
      uid: `d2-b-${i}`,
      speciesId: 'basic' as const,
      level: 1,
      xp: 0,
      gifted: false,
    })),
  };
  s = addInventoryItem(s, 'blue_extract', 10);
  s = addInventoryItem(s, 'soft_wax', 10);

  // Baseline field multiplier is 1.0
  assert.equal(getPlanterFieldBonusMult(s, 'pine_tree'), 1.0);

  // Blue Clay planter planted on Pine Tree (dominantColor: 'blue') gets +10% base + 6% color match = 1.16 growing
  s = buyPlanter(s, 'blue_clay').state;
  const planted = plantPlanter(s, 'blue_clay', 'pine_tree', 1_000, 0, 0);
  assert.equal(planted.ok, true);
  s = planted.state;
  assert.equal(getPlanterFieldBonusMult(s, 'pine_tree'), 1.16);
  assert.equal(getPlanterFieldBonusMult(s, 'dandelion'), 1.0);

  // When ready -> 1.18 + 0.06 = 1.24
  const entry = s.planters![0];
  s = advancePlanters(s, entry.durationSec);
  assert.equal(getPlanterFieldBonusMult(s, 'pine_tree'), 1.24);

  // Harvesting on matching color with rng < 0.5 yields bitterberry
  const harvested = harvestPlanter(s, entry.slot, 0.25);
  assert.equal(harvested.ok, true);
  assert.ok((harvested.itemsGained.bitterberry ?? 0) >= 1);
  assert.equal(getPlanterFieldBonusMult(harvested.state, 'pine_tree'), 1.0);

  // Reclaim removes growing reusable planter without losing ownership in inventory
  const rePlanted = plantPlanter(harvested.state, 'blue_clay', 'pine_tree', 2_000, 0, 0);
  assert.equal(rePlanted.ok, true);
  const reclaimed = reclaimPlanter(rePlanted.state, rePlanted.entry!.slot);
  assert.equal(reclaimed.ok, true);
  assert.equal(reclaimed.state.planters?.length ?? 0, 0);
  assert.equal(getPlanterOwnedCount(reclaimed.state, 'blue_clay'), 1);
});

test('D3 world Blender station sits inside HIVE_PLAZA clear of convert pad and craftRecipe queues & completes', () => {
  assert.ok(Math.abs(BLENDER_STATION_POS.x - HIVE_PLAZA.cx) <= HIVE_PLAZA.halfW - 40);
  assert.ok(Math.abs(BLENDER_STATION_POS.y - HIVE_PLAZA.cy) <= HIVE_PLAZA.halfH - 40);
  const distFromPad = Math.hypot(
    BLENDER_STATION_POS.x - HIVE_PLAZA.padX,
    BLENDER_STATION_POS.y - HIVE_PLAZA.padY,
  );
  assert.ok(distFromPad >= 140, `Blender should be well clear of hive convert pad, got ${distFromPad}`);

  let s = createInitialSaveState();
  s = { ...s, honey: 25_000 };
  s = addInventoryItem(s, 'royal_jelly', 10);
  s = addInventoryItem(s, 'strawberry', 60);

  const started = craftRecipe(s, 'craft_red_extract', 1, 5_000);
  assert.equal(started.ok, true);
  assert.ok(started.state.blenderQueue);
  assert.equal(started.state.blenderQueue.recipeId, 'craft_red_extract');

  const progressed = advanceBlenderQueue(started.state, started.state.blenderQueue.durationSec + 1);
  assert.equal(isBlenderReady(progressed.blenderQueue), true);

  const collected = collectBlenderCraft(progressed);
  assert.equal(collected.ok, true);
  assert.equal(collected.outputItemId, 'red_extract');
  assert.ok(getItemCount(collected.state, 'red_extract') >= 1);
});

test('D4 sticker shop buys stickers with tickets and feeds into Sticker Stack bonuses', () => {
  let s = createInitialSaveState();
  const commonCost = getStickerTicketPrice('simple_sun');
  const legCost = getStickerTicketPrice('diamond_crown');
  assert.ok(commonCost > 0 && legCost > commonCost);

  // Insufficient tickets fails cleanly
  const fail = buyStickerWithTickets({ ...s, tickets: 0 }, 'simple_sun');
  assert.equal(fail.ok, false);
  assert.equal(fail.reason, 'not_enough_tickets');

  // Buying deducts exact ticket price, adds to owned stickers, and can be stacked
  s = { ...s, tickets: commonCost + legCost + 10 };
  const bought = buyStickerWithTickets(s, 'diamond_crown');
  assert.equal(bought.ok, true);
  assert.equal(bought.ticketCost, legCost);
  assert.equal(bought.state.tickets, commonCost + 10);
  assert.equal(getStickerCount(bought.state, 'diamond_crown'), 1);

  const stacked = stackSticker(bought.state, 'diamond_crown');
  assert.equal(stacked.ok, true);
  assert.equal(isStickerStacked(stacked.state, 'diamond_crown'), true);
});

test('E1 expanded world keeps HIVE_PLAZA centered, unstretched road widths, and valid field/boss/road bounds', () => {
  assert.equal(WORLD_HALF_SIZE, 5400);
  assert.equal(HIVE_PLAZA.cx, 0);
  assert.equal(HIVE_PLAZA.cy, -120);
  assert.ok(Math.abs(WIND_SHRINE_POS.x) <= WORLD_HALF_SIZE - 100);
  assert.ok(Math.abs(WIND_SHRINE_POS.y) <= WORLD_HALF_SIZE - 100);

  for (const boss of BOSSES) {
    assert.ok(Math.abs(boss.x) <= WORLD_HALF_SIZE - 100, `boss ${boss.kind} x out of bounds`);
    assert.ok(Math.abs(boss.y) <= WORLD_HALF_SIZE - 100, `boss ${boss.kind} y out of bounds`);
  }

  for (let idx = 0; idx < ROAD_SEGMENTS.length; idx++) {
    const r = ROAD_SEGMENTS[idx];
    const w = r.x2 - r.x1;
    const h = r.y2 - r.y1;
    assert.ok(w > 0 && h > 0, `road ${idx} has non-positive dimensions`);
    assert.ok(Math.min(w, h) <= 112, `road ${idx} minor width ${Math.min(w, h)} exceeds unstretched 112px`);
    assert.ok(r.x1 >= -WORLD_HALF_SIZE + 80 && r.x2 <= WORLD_HALF_SIZE - 80, `road ${idx} X out of bounds`);
    assert.ok(r.y1 >= -WORLD_HALF_SIZE + 80 && r.y2 <= WORLD_HALF_SIZE - 80, `road ${idx} Y out of bounds`);

    for (const f of FIELDS) {
      const ix = Math.min(r.x2, f.cx + f.halfW) - Math.max(r.x1, f.cx - f.halfW);
      const iy = Math.min(r.y2, f.cy + f.halfH) - Math.max(r.y1, f.cy - f.halfH);
      if (ix > 0 && iy > 0) {
        assert.ok(
          Math.min(ix, iy) <= 20,
          `road ${idx} overlaps field ${f.id} interior by ${Math.min(ix, iy)}px`,
        );
      }
    }
  }
});

test('J1/J2 expanded mountain_top preserves south gate, fits bounds, and spawns 5 mobs across terraces', () => {
  const mtn = getField('mountain_top');
  assert.equal(mtn.halfW, 1020);
  assert.equal(mtn.halfH, 660);
  assert.equal(mtn.cy + mtn.halfH, -3585);
  assert.ok(mtn.cy - mtn.halfH >= -WORLD_HALF_SIZE + 100);

  const mondo = BOSSES.find((b) => b.kind === 'mondo_chick');
  assert.ok(mondo);
  assert.ok(Math.abs(mondo.x - mtn.cx) <= mtn.halfW);
  assert.ok(Math.abs(mondo.y - mtn.cy) <= mtn.halfH);

  const mtnMobs = FIELD_MOB_SPAWNS.filter((m) => m.fieldId === 'mountain_top');
  assert.ok(mtnMobs.length >= 4 && mtnMobs.length <= 5);
  const kinds = new Set(mtnMobs.map((m) => m.kind));
  assert.ok(kinds.has('mantis'));
  assert.ok(kinds.has('scorpion'));
  assert.ok(kinds.has('werewolf'));

  // Spread across distinct vertical terraces inside mountain_top bounds
  const yBuckets = new Set(mtnMobs.map((m) => Math.sign(m.offsetY)));
  assert.ok(yBuckets.size >= 2);
  for (const mob of mtnMobs) {
    assert.ok(Math.abs(mob.offsetX) < mtn.halfW, `${mob.id} offsetX out of bounds`);
    assert.ok(Math.abs(mob.offsetY) < mtn.halfH, `${mob.id} offsetY out of bounds`);
  }
});

test('K1-K4 unified pollen multiplier breakdown enforces category caps, soft cap, field boost locality, and monotonicity', () => {
  const baseState = createInitialSaveState(10_000);
  const emptyBd = getPollenMultiplierBreakdown(baseState, undefined, 'red', 100, 'mushroom', 10_000);
  assert.equal(emptyBd.total, 1);
  assert.equal(emptyBd.categories.length, 3);
  assert.equal(emptyBd.diminishingApplied, false);

  // Adding gear + field boost only applies field_boost on boosted field
  let buffs = createInitialActiveBuffs();
  buffs = applyBuffStack(buffs, 'field_boost', 100, 120);
  const boostedState: GameSaveState = {
    ...baseState,
    maskId: 'demon_mask',
    unlockedMasks: ['demon_mask'],
    fieldBoosterFieldId: 'rose',
    fieldBoosterMult: 3.0,
  };
  const roseBd = getPollenMultiplierBreakdown(boostedState, buffs, 'red', 110, 'rose', 10_000);
  const mushBd = getPollenMultiplierBreakdown(boostedState, buffs, 'red', 110, 'mushroom', 10_000);
  assert.ok(roseBd.total > mushBd.total);
  assert.equal(
    roseBd.total,
    getColorPollenBuffMultiplier(buffs, 'red', 110, boostedState, 'rose', 10_000),
  );
  assert.equal(
    roseBd.categories.find((c) => c.id === 'field')?.parts.some((p) => p.id === 'field_boost'),
    true,
  );
  assert.equal(
    mushBd.categories.find((c) => c.id === 'field')?.parts.some((p) => p.id === 'field_boost'),
    false,
  );

  // Heavy stack of color + marks + field buffs hits category caps & smooth overall diminishing ceiling < 10
  for (let i = 0; i < 10; i++) {
    buffs = applyBuffStack(buffs, 'red_boost', 100 + i);
  }
  for (let i = 0; i < 5; i++) {
    buffs = applyBuffStack(buffs, 'pollen_mark', 105 + i);
  }
  buffs = applyBuffStack(buffs, 'inspire', 109);
  buffs = applyBuffStack(buffs, 'red_extract_boost', 109);
  buffs = applyBuffStack(buffs, 'oil_boost', 109);
  buffs = applyBuffStack(buffs, 'enzymes_boost', 109);
  buffs = applyBuffStack(buffs, 'super_smoothie_boost', 109);
  buffs = applyBuffStack(buffs, 'glitched_drive_boost', 109);
  buffs = applyBuffStack(buffs, 'red_drive_boost', 109);

  const maxedState: GameSaveState = {
    ...boostedState,
    nectars: { invigorating: NECTAR_CAP_SEC, motivating: NECTAR_CAP_SEC },
    amulets: {
      ant: {
        kind: 'ant',
        tier: 5,
        tierName: 'Supreme',
        rolls: 1,
        bonuses: { redPollenBonus: 1.5, critChanceBonus: 0.05 },
      },
    },
  };
  const maxedBd = getPollenMultiplierBreakdown(maxedState, buffs, 'red', 110, 'rose', 10_000);
  const colorCat = maxedBd.categories.find((c) => c.id === 'color')!;
  const marksCat = maxedBd.categories.find((c) => c.id === 'marks')!;
  assert.ok(colorCat.mult <= POLLEN_COLOR_CATEGORY_CAP + 1e-9);
  assert.ok(marksCat.mult <= POLLEN_MARKS_CATEGORY_CAP + 1e-9);
  assert.ok(maxedBd.rawTotal > POLLEN_BUFF_SOFT_CAP);
  assert.equal(maxedBd.diminishingApplied, true);
  assert.ok(maxedBd.total > POLLEN_BUFF_SOFT_CAP && maxedBd.total < POLLEN_BUFF_OVERALL_CAP);
});

test('K2/K3 per-stack buff timers expire individually, inspire stays x2 with extended duration, and descriptions match constants', () => {
  let buffs = createInitialActiveBuffs();
  // Staggered focus stacks (duration 22s): t=10 -> exp 32, t=20 -> exp 42
  buffs = applyBuffStack(buffs, 'focus', 10, 22);
  buffs = applyBuffStack(buffs, 'focus', 20, 22);
  assert.equal(getActiveBuffStacks(buffs, 'focus', 25), 2);
  assert.equal(getActiveBuffStacks(buffs, 'focus', 33), 1);
  assert.equal(getActiveBuffStacks(buffs, 'focus', 43), 0);

  // Exceeding maxStacks replaces the oldest stack expiry
  for (let i = 0; i < 12; i++) {
    buffs = applyBuffStack(buffs, 'haste', 100 + i, 18);
  }
  assert.equal(getActiveBuffStacks(buffs, 'haste', 112), 10);
  assert.equal(buffs.haste.expiries?.length, 10);
  assert.equal(getActiveBuffStacks(buffs, 'haste', 121), 8); // stacks at 100,101 were replaced; 102,103 expired by 121

  // Inspire remains x2 (1 stack) and repeated pickups extend duration up to 30s
  buffs = applyBuffStack(buffs, 'inspire', 200);
  assert.equal(getActiveBuffStacks(buffs, 'inspire', 201), 1);
  assert.equal(buffs.inspire.until, 200 + INSPIRE_DURATION_SEC);
  for (let i = 0; i < 6; i++) {
    buffs = applyBuffStack(buffs, 'inspire', 201);
  }
  assert.equal(getActiveBuffStacks(buffs, 'inspire', 201), 1);
  assert.equal(buffs.inspire.until, 201 + INSPIRE_MAX_DURATION_SEC);
  assert.equal(
    getColorPollenBuffMultiplier(buffs, 'white', 201),
    INSPIRE_POLLEN_MULT,
  );

  // Crit chance cap honored even with stacked focus + gifted looker + amulet
  let critBuffs = createInitialActiveBuffs();
  for (let i = 0; i < 10; i++) critBuffs = applyBuffStack(critBuffs, 'focus', 50 + i);
  const fullCrit = getCritStats(critBuffs, [
    { uid: 'lk', speciesId: 'looker', level: 10, gifted: true },
  ], 55, {
    ...createInitialSaveState(),
    amulets: {
      ant: {
        kind: 'ant',
        tier: 5,
        tierName: 'Supreme',
        rolls: 1,
        bonuses: { critChanceBonus: 0.5 },
      },
    },
  });
  assert.ok(fullCrit.critChance <= CRIT_CHANCE_CAP + 1e-9);

  // Haste & Inspire descriptions reflect constants
  assert.ok(TOKEN_META.haste.shortDesc.includes(`+${Math.round(HASTE_PLAYER_SPEED_PER_STACK * 100)}%`));
  assert.ok(TOKEN_META.haste.shortDesc.includes(`+${Math.round(HASTE_PLAYER_SWING_PER_STACK * 100)}%`));
  assert.ok(TOKEN_META.haste.shortDesc.includes(`+${Math.round(HASTE_BEE_BONUS_PER_STACK * 100)}%`));
  assert.ok(BUFF_META.inspire.shortDesc.includes(`×${INSPIRE_POLLEN_MULT}`));
});

test('L2/L3 economy & progression invariants: monotonic tools/gear/gates/slots and calibrated simulation targets', () => {
  // 1. Named L2 calibration constants are positive and cleanly wired
  assert.equal(BASE_GATHER_COEFF, 0.32);
  assert.equal(TOOL_COEFF_PER_POWER, 0.0025);
  assert.equal(BASE_CONVERT_RATE, 48);
  assert.ok(BEE_CONVERT_BASE > 0 && BEE_CONVERT_PER_LEVEL > 0 && BEE_CONVERT_SWARM_BONUS_PER_BEE > 0);
  assert.ok(HIVE_SLOT_BASE_COST > 0 && HIVE_SLOT_COST_SCALE > 1);

  // 2. Tools scale monotonically in power, cost, layerBreak and DPS without 360-degree regressions
  const estArea = (t: (typeof TOOLS)[number]) => {
    if (t.id === 'rake') return 4 * 26 * (t.range * 0.88) + 0.5 * Math.PI * 26 * 26;
    if (t.id === 'clippers') return (60 + t.range * 0.22) * t.range * 0.9;
    if (t.id === 'honey_dipper') return Math.PI * (t.range * 0.56) ** 2;
    if (t.shape === 'magnet_circle' || t.shape === 'pulse_ring' || t.arcDeg >= 360) {
      return Math.PI * t.range * t.range * 0.84;
    }
    const arcRad = (t.arcDeg * Math.PI) / 180;
    if (t.id === 'gummyballer') return 0.5 * t.range * t.range * arcRad + Math.PI * (t.range * 0.45) ** 2 * 0.4;
    if (t.shape === 'scythe_arc') return 0.5 * (t.range ** 2 - (t.range * 0.34) ** 2) * arcRad;
    if (t.shape === 'petal_wave') return 0.5 * t.range * t.range * arcRad * 0.86;
    return 0.5 * t.range * t.range * arcRad;
  };
  for (let i = 1; i < TOOLS.length; i++) {
    const prev = TOOLS[i - 1];
    const curr = TOOLS[i];
    assert.ok(curr.power > prev.power, `Tool power must strictly rise: ${prev.id} -> ${curr.id}`);
    assert.ok(curr.cost >= prev.cost, `Tool cost must be monotonic: ${prev.id} -> ${curr.id}`);
    assert.ok(
      (curr.layerBreak ?? 1) >= (prev.layerBreak ?? 1),
      `Tool layerBreak must not drop: ${prev.id} -> ${curr.id}`,
    );
    // Distinct price tiers must not regress in raw geometric area * power / cooldown DPS
    if (curr.cost > prev.cost) {
      const prevDps = (estArea(prev) * prev.power) / prev.cooldown;
      const currDps = (estArea(curr) * curr.power) / curr.cooldown;
      assert.ok(
        currDps > prevDps,
        `Tool raw DPS regressed at ${prev.id} (${prevDps.toFixed(0)}) -> ${curr.id} (${currDps.toFixed(0)})`,
      );
    }
  }
  assert.equal(TOOLS[0].layerBreak, 1);
  assert.equal(TOOLS[TOOLS.length - 1].layerBreak, 4);

  // 3. Backpacks, sprinklers, boots, belts, masks, guards scale monotonically in cost and capacity/power
  for (let i = 1; i < BACKPACKS.length; i++) {
    assert.ok(BACKPACKS[i].capacity > BACKPACKS[i - 1].capacity);
    assert.ok(BACKPACKS[i].cost > BACKPACKS[i - 1].cost);
  }
  for (let i = 1; i < SPRINKLERS.length; i++) {
    assert.ok(SPRINKLERS[i].cost > SPRINKLERS[i - 1].cost);
    assert.ok(SPRINKLERS[i].powerPerSec * SPRINKLERS[i].maxPlaced > SPRINKLERS[i - 1].powerPerSec * SPRINKLERS[i - 1].maxPlaced);
  }
  for (let i = 1; i < BOOTS.length; i++) {
    assert.ok(BOOTS[i].cost > BOOTS[i - 1].cost);
    assert.ok(BOOTS[i].speedBonus > BOOTS[i - 1].speedBonus);
  }
  for (let i = 1; i < BELTS.length; i++) {
    assert.ok(BELTS[i].cost > BELTS[i - 1].cost);
    assert.ok(BELTS[i].capacityBonus > BELTS[i - 1].capacityBonus);
    assert.ok(BELTS[i].convertBonus > BELTS[i - 1].convertBonus);
  }
  for (let i = 1; i < MASKS.length; i++) {
    assert.ok(MASKS[i].cost >= MASKS[i - 1].cost);
  }
  for (let i = 1; i < GUARDS.length; i++) {
    assert.ok(GUARDS[i].cost >= GUARDS[i - 1].cost);
  }

  // 4. Hive slots & egg prices scale monotonically
  let prevSlotCost = 0;
  for (let slots = INITIAL_HIVE_SLOTS; slots < 60; slots++) {
    const cost = getHiveSlotCost(slots);
    assert.ok(cost > prevSlotCost, `Hive slot cost must strictly rise at slots=${slots}`);
    prevSlotCost = cost;
  }
  const baseState = createInitialSaveState();
  const largerSwarmState: GameSaveState = {
    ...baseState,
    bees: Array.from({ length: 12 }, (_, idx) => ({
      uid: `b-${idx}`,
      speciesId: 'basic' as const,
      level: 1,
      xp: 0,
      hiveSlot: idx,
    })),
  };
  for (const egg of EGGS) {
    assert.ok(egg.baseCost > 0 && egg.costScale > 1);
    const p0 = getEggPrice(baseState, egg.id);
    const p12 = getEggPrice(largerSwarmState, egg.id);
    assert.ok(p12 > p0);
  }

  // 5. Field pollenMult & honeyMult strictly advance across bee gates (eliminating midgame Dandelion inversion)
  const gateTiers = [0, ...FIELD_GATES];
  let prevMaxPollenMult = 0;
  let prevMaxHoneyMult = 0;
  for (const gate of gateTiers) {
    const fieldsInGate = FIELDS.filter((f) => f.requiredBees === gate);
    assert.ok(fieldsInGate.length > 0, `Expected fields for gate ${gate}`);
    const minPollen = Math.min(...fieldsInGate.map((f) => f.pollenMult));
    const maxPollen = Math.max(...fieldsInGate.map((f) => f.pollenMult));
    const minHoney = Math.min(...fieldsInGate.map((f) => f.honeyMult));
    const maxHoney = Math.max(...fieldsInGate.map((f) => f.honeyMult));
    if (gate > 0) {
      assert.ok(minPollen > prevMaxPollenMult, `Gate ${gate} min pollenMult (${minPollen}) must exceed prev gate max (${prevMaxPollenMult})`);
      assert.ok(minHoney > prevMaxHoneyMult, `Gate ${gate} min honeyMult (${minHoney}) must exceed prev gate max (${prevMaxHoneyMult})`);
    }
    prevMaxPollenMult = maxPollen;
    prevMaxHoneyMult = maxHoney;
  }

  // 6. Deterministic simulation reaches endgame targets within calibrated pacing & cycle bounds
  const sim = runEconomySimulation({ seed: 20260401, maxSimSec: 90 * 60 });
  assert.ok(sim.finalState.bees.length >= 35, `Expected >= 35 bees, got ${sim.finalState.bees.length}`);
  assert.ok(sim.finalState.unlockedBackpacks.includes('coconut_canister'));
  assert.ok(sim.finalState.unlockedTools.includes('gummyballer'));
  assert.ok(sim.totalSimSec >= 35 * 60 && sim.totalSimSec <= 75 * 60, `Endgame time ${sim.totalSimSec}s out of 35..75m target`);
  assert.ok(sim.maxWaitSec <= 12 * 60, `Max purchase wait ${sim.maxWaitSec}s exceeded 12m`);
  const avgConv = sim.steps.reduce((acc, st) => acc + st.convertShare, 0) / sim.steps.length;
  const avgTravel = sim.steps.reduce((acc, st) => acc + st.travelShare, 0) / sim.steps.length;
  assert.ok(avgConv >= 0.15 && avgConv <= 0.30, `Convert share ${(avgConv * 100).toFixed(1)}% outside 15..30%`);
  assert.ok(avgTravel >= 0.10 && avgTravel <= 0.24, `Travel share ${(avgTravel * 100).toFixed(1)}% outside 10..24%`);
});






