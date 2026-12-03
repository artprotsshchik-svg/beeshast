import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addColoredPollenBatch,
  addInventoryItem,
  addPollen,
  advancePlanters,
  applyBuffStack,
  applyBossDefeatRewards,
  applyOfflineProgress,
  applySproutRewards,
  applyStickBugRewards,
  applyWaxToBeequip,
  boostPlantersOnField,
  buyAndHatchEgg,
  buyBeequip,
  buyConsumableWithTickets,
  buyHiveSlot,
  buyOrEquipBackpack,
  buyOrEquipBelt,
  buyOrEquipBoots,
  buyOrEquipMask,
  buyOrEquipSprinkler,
  buyOrEquipTool,
  buyPlanter,
  buySpecialShopItem,
  buyStarTreat,
  buyTreatsPack,
  buyWaxItem,
  canCraftRecipe,
  canEquipBeequipOnBee,
  canStartHoneystorm,
  canStartStickBug,
  claimBadgeReward,
  claimBearQuest,
  claimDispenser,
  clampNowMs,
  computeBossRewards,
  computeBossStrikeDamage,
  computeOfflineElapsedSeconds,
  computeSproutPollenTarget,
  computeSproutRewards,
  computeStickBugMaxHp,
  consumeHotbarItem,
  consumeInventoryItem,
  convertPollenAmount,
  craftBlenderRecipe,
  createInitialActiveBuffs,
  createInitialSaveState,
  decayNectars,
  deserializeSaveState,
  discoverField,
  equipBeequip,
  feedBeeTreats,
  feedBitterberryToBee,
  feedNeonberryToBee,
  getActiveBuffStacks,
  getActiveQuestTrackers,
  getActiveSynergies,
  getBackpackCapacity,
  getBadgeBonuses,
  getBadgeViews,
  getBearQuestView,
  getBeeBeequipMultipliers,
  getBeeFlowerColorMultiplier,
  getBeeMutationSummary,
  getBeePowerMultiplier,
  getBeequipHiveBonuses,
  getBossPhase,
  getBuffHudEntries,
  getClaimableBadgesCount,
  getColorPollenBuffMultiplier,
  getConversionMultiplier,
  getConvertRatePerSec,
  getCritStats,
  getCurrentSprinkler,
  getDispenserStatus,
  getEggPrice,
  getElapsedSeconds,
  getEquipmentBonuses,
  getField,
  getFieldAt,
  getGatherCoefficient,
  getGiftedBonuses,
  getHiveSlotCost,
  getHoneystormCooldownRemainingSec,
  getItemCount,
  getNectarBonuses,
  getNectarHudEntries,
  getPlanterOwnedCount,
  getPlayerStatSummary,
  getRemainingSeconds,
  getScaledBossMaxHp,
  getStickBugCooldownRemainingSec,
  getSwarmAttackMultiplier,
  getTabBadgeCounts,
  getTotalDefenseAndHpBonuses,
  giveBeeStarTreat,
  harvestPlanter,
  hatchInventoryEgg,
  isBackpackFull,
  isCooldownReady,
  isFieldGateOpen,
  isFieldUnlocked,
  isPlanterPlanted,
  isPlanterReady,
  isPointInToolZone,
  markAllUnlockedFieldsSeen,
  pickFlowerPollenColor,
  pickRogueField,
  pickSproutField,
  plantPlanter,
  recordQuestProgress,
  rollBeeFromEgg,
  rollSproutTier,
  sampleFlowerSpecialType,
  serializeSaveState,
  startHoneystormSave,
  startStickBugSave,
  syncUnlockedBadges,
  transformBeeWithJelly,
  unequipBeequip,
  USABLE_BOOST_ITEMS,
  useBoostItem,
} from './logic';
import {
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
  EGGS,
  FIELD_GATES,
  FIELD_MOB_SPAWNS,
  FIELD_NECTAR_MAP,
  FIELDS,
  HONEYSTORM_COOLDOWN_SEC,
  HONEYSTORM_REQUIRED_BEES,
  INITIAL_HIVE_SLOTS,
  MASKS,
  MAX_ACTIVE_PLANTERS,
  MAX_BEE_LEVEL,
  MAX_BEEQUIP_LEVEL,
  MAX_HIVE_SLOTS,
  MOBS,
  NECTAR_CAP_SEC,
  NECTARS,
  PLANTER_BY_ID,
  PLANTERS,
  SPECIAL_SHOP_ITEMS,
  SPROUT_TIERS,
  SPRINKLERS,
  STICK_BUG_COOLDOWN_SEC,
  STICK_BUG_REQUIRED_BEES,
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
  s = { ...s, honey: 1_000_000 };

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

test('catalog includes 18 bee species across 5 rarities and 4 colors with color match bonus', () => {
  assert.ok(BEE_SPECIES_LIST.length >= 12);
  const rarities = new Set(BEE_SPECIES_LIST.map((b) => b.rarity));
  assert.deepEqual(
    [...rarities].sort(),
    ['common', 'epic', 'legendary', 'mythic', 'rare'],
  );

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

test('5 egg types roll rarities by probability, scale price, and respect 5..50 hive slots', () => {
  assert.equal(EGGS.length, 5);
  assert.equal(rollBeeFromEgg('mythic_egg', 0.5, 0.2, 0.99).species.rarity, 'mythic');
  assert.equal(rollBeeFromEgg('diamond_egg', 0.5, 0.1, 0.99).species.rarity, 'legendary');
  assert.equal(rollBeeFromEgg('silver_egg', 0.1, 0.1, 0.99).species.rarity, 'rare');
  assert.equal(rollBeeFromEgg('basic_egg', 0.1, 0.1, 0.001).gifted, true);

  let s = { ...createInitialSaveState(), honey: 1_000_000 };
  assert.equal(s.hiveSlots, INITIAL_HIVE_SLOTS);
  const p1 = getEggPrice(s, 'basic_egg');

  // Fill remaining 4 starter slots (total 5 bees)
  for (let i = 0; i < 4; i++) {
    const res = buyAndHatchEgg(s, 'basic_egg', undefined, 0.2, 0.0, 0.99);
    assert.equal(res.ok, true);
    assert.ok(res.hatchResult);
    s = res.state;
  }
  assert.equal(s.bees.length, 5);
  assert.ok(getEggPrice(s, 'basic_egg') > p1);

  // 6th bee blocked until buying a hive slot
  const blocked = buyAndHatchEgg(s, 'basic_egg');
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'hive_full');

  // Buy a hive slot and hatch 6th bee
  const slotCost = getHiveSlotCost(s.hiveSlots);
  assert.ok(slotCost > 0);
  const slotRes = buyHiveSlot(s);
  assert.equal(slotRes.ok, true);
  assert.equal(slotRes.state.hiveSlots, 6);
  s = slotRes.state;

  const res6 = buyAndHatchEgg(s, 'silver_egg', undefined, 0.1, 0.2, 0.99);
  assert.equal(res6.ok, true);
  assert.equal(res6.state.bees.length, 6);

  // Hive caps cleanly at MAX_HIVE_SLOTS = 50
  const maxState = { ...s, hiveSlots: MAX_HIVE_SLOTS };
  assert.equal(buyHiveSlot(maxState).ok, false);
});

test('treats level bees from 1 to 25 and star treats grant Gifted glow & bonus', () => {
  let s = { ...createInitialSaveState(), honey: 500_000 };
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

  // Gifted bonus
  const basePow = getBeePowerMultiplier(feedMax.state.bees[0]);
  const starRes = buyStarTreat(feedMax.state);
  assert.equal(starRes.ok, true);
  const giftedRes = giveBeeStarTreat(starRes.state, uid);
  assert.equal(giftedRes.ok, true);
  assert.equal(giftedRes.state.bees[0].gifted, true);
  assert.ok(getBeePowerMultiplier(giftedRes.state.bees[0]) > basePow);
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

  assert.equal(getFieldAt(0, 416)?.id, 'dandelion');
  assert.equal(getFieldAt(-832, -1472)?.id, 'cactus');
  assert.equal(getFieldAt(-1408, 1536)?.id, 'coconut');
  assert.equal(getFieldAt(832, -1728)?.id, 'pepper');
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

test('bear quests track field/color/honey/mobs/bosses, grant egg inventory, and scale repeatable brown bear', () => {
  let s = createInitialSaveState();

  // Black Bear Quest 1: 180 pollen on Dandelion
  const qView0 = getBearQuestView(s, 'black_bear');
  assert.equal(qView0.quest?.id, 'bb_1');
  assert.equal(qView0.isComplete, false);

  s = recordQuestProgress(s, {
    fieldId: 'dandelion',
    pollenByColor: { white: 200 },
  });
  const qView1 = getBearQuestView(s, 'black_bear');
  assert.equal(qView1.isComplete, true);
  assert.equal(getActiveQuestTrackers(s).some((q) => q.bearId === 'black_bear' && q.canComplete), true);

  const claim1 = claimBearQuest(s, 'black_bear');
  assert.equal(claim1.ok, true);
  s = claim1.state;
  assert.ok(s.honey >= 160);
  assert.ok(s.tickets >= 2);
  assert.equal(getBearQuestView(s, 'black_bear').quest?.id, 'bb_2');

  // Panda Bear mob & boss tracking
  for (let i = 0; i < 4; i++) {
    s = recordQuestProgress(s, { mobKind: 'ladybug' });
  }
  const pb1 = claimBearQuest(s, 'panda_bear');
  assert.equal(pb1.ok, true);
  s = pb1.state;
  assert.ok((s.items.stinger ?? 0) >= 3);

  // Mother Bear Quest 1 -> rewards free Basic Egg in eggInventory
  s = { ...s, treats: 20 };
  s = feedBeeTreats(s, s.bees[0].uid, 5).state;
  s = {
    ...s,
    bees: [
      ...s.bees,
      { uid: 'b2', speciesId: 'basic', level: 1 },
      { uid: 'b3', speciesId: 'cool', level: 1 },
    ],
  };
  const mb1 = claimBearQuest(s, 'mother_bear');
  assert.equal(mb1.ok, true);
  s = mb1.state;
  assert.equal(s.eggInventory.basic_egg, 1);

  const honeyBeforeInvHatch = s.honey;
  const invHatch = hatchInventoryEgg(s, 'basic_egg', undefined, 0.2, 0.1, 0.99);
  assert.equal(invHatch.ok, true);
  assert.equal(invHatch.state.honey, honeyBeforeInvHatch);
  assert.equal(invHatch.state.bees.length, 4);
  assert.equal(invHatch.state.eggInventory.basic_egg ?? 0, 0);

  // Brown Bear repeatable quests after completing chain (3 quests)
  let brState = createInitialSaveState();
  for (let q = 0; q < 3; q++) {
    brState = recordQuestProgress(brState, {
      fieldId: 'clover',
      pollenByColor: { white: 5000, blue: 5000, red: 5000 },
      convertedHoney: 10000,
    });
    const res = claimBearQuest(brState, 'brown_bear');
    assert.equal(res.ok, true);
    brState = res.state;
  }
  const repeatView = getBearQuestView(brState, 'brown_bear');
  assert.ok(repeatView.quest);
  assert.ok(repeatView.objectives[0].target > 500);
});

test('dispensers honor cooldowns and grant honey, treats, field boost, and tickets', () => {
  const s = createInitialSaveState();
  const now = 1_000_000_000;

  assert.equal(getDispenserStatus(s, 'honey_dispenser', now).ready, true);
  const c1 = claimDispenser(s, 'honey_dispenser', now);
  assert.equal(c1.ok, true);
  assert.ok(c1.state.honey > 0);
  assert.equal(getDispenserStatus(c1.state, 'honey_dispenser', now + 10_000).ready, false);

  const c2 = claimDispenser(c1.state, 'field_booster', now);
  assert.equal(c2.ok, true);
  assert.ok(c2.boostedFieldId);
  assert.equal(c2.state.fieldBoosterFieldId, c2.boostedFieldId);

  const c3 = claimDispenser(c2.state, 'ticket_clock', now);
  assert.equal(c3.ok, true);
  assert.equal(c3.grantHaste, true);
  assert.ok(c3.state.tickets >= 2);
});

test('save v4 roundtrips cleanly and migrates legacy v3 saves without losing progress', () => {
  let s = createInitialSaveState();
  s = {
    ...s,
    honey: 900,
    pollen: 120,
    tickets: 14,
    hiveSlots: 8,
    treats: 42,
    toolId: 'rake',
    unlockedTools: ['scoop', 'rake'],
    sprinklerId: 'silver_sprinkler',
    unlockedSprinklers: ['basic_sprinkler', 'silver_sprinkler'],
    eggInventory: { silver_egg: 2 },
    items: { ...s.items, strawberry: 5, stinger: 3 },
    fieldBoosterFieldId: 'clover',
  };
  s = recordQuestProgress(s, {
    fieldId: 'dandelion',
    pollenByColor: { white: 90 },
    mobKind: 'ladybug',
  });
  const raw = serializeSaveState(s, 1_700_000_000_000);
  const restored = deserializeSaveState(raw);
  assert.equal(restored.saveVersion, 5);
  assert.equal(restored.lastSavedAtMs, 1_700_000_000_000);
  assert.equal(restored.honey, 900);
  assert.equal(restored.pollen, 120);
  assert.equal(restored.tickets, 14);
  assert.equal(restored.hiveSlots, 8);
  assert.equal(restored.treats, 42);
  assert.equal(restored.toolId, 'rake');
  assert.equal(restored.sprinklerId, 'silver_sprinkler');
  assert.equal(restored.eggInventory.silver_egg, 2);
  assert.equal(restored.items.strawberry, 5);
  assert.equal(restored.items.stinger, 3);
  assert.equal(restored.inventory.silver_egg, 2);
  assert.equal(restored.inventory.treat, 42);
  assert.equal(restored.fieldBoosterFieldId, 'clover');
  assert.equal(restored.bearQuests.black_bear.objectives.dand_pollen, 90);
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
  assert.equal(migrated.saveVersion, 5);
  assert.equal(migrated.honey, 1200);
  assert.equal(migrated.pollen, 200);
  assert.equal(migrated.tickets, 5);
  assert.equal(migrated.hiveSlots, 5);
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
  assert.equal(MASKS.length, 4);
  assert.equal(BOOTS.length, 3);
  assert.equal(BELTS.length, 3);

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
  assert.ok(bonuses.defenseBonus > 0 && bonuses.defenseBonus <= 0.6);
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
  assert.equal(restored.saveVersion, 5);
  assert.equal(restored.maskId, 'gummy_mask');
  assert.equal(restored.bootsId, 'coconut_clogs');
  assert.equal(restored.beltId, 'petal_belt');
  assert.equal(restored.unlockedMasks.includes('fire_mask'), true);
  assert.equal(restored.unlockedMasks.includes('gummy_mask'), true);
  assert.equal(restored.unlockedBoots.includes('coconut_clogs'), true);
  assert.equal(restored.unlockedBelts.includes('petal_belt'), true);
});

test('Phase 0 gifted bonuses cover all 18 species, do not stack duplicates, and integrate into formulas', () => {
  assert.equal(BEE_SPECIES_LIST.length, 18);

  // Non-gifted bees contribute zero gifted bonuses
  const nonGifted = BEE_SPECIES_LIST.map((sp, i) => ({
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
  for (const sp of BEE_SPECIES_LIST) {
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
  const all18Gifted = BEE_SPECIES_LIST.map((sp, i) => ({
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
    bearQuests: {
      black_bear: { questIndex: 2, objectives: { clover_pollen: 150 }, completedCount: 2 },
    },
    dispenserLastClaim: { honey_dispenser: 1_700_000_000_000 },
  });

  const migratedV4 = deserializeSaveState(legacyV4);
  assert.equal(migratedV4.saveVersion, 5);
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
  assert.equal(migratedV4.bearQuests.black_bear.questIndex, 2);
  assert.equal(migratedV4.dispenserLastClaim.honey_dispenser, 1_700_000_000_000);
  assert.deepEqual(migratedV4.planters, []);
  assert.deepEqual(migratedV4.nectars, {});
  assert.deepEqual(migratedV4.events, {});
  assert.deepEqual(migratedV4.beequips, []);
  assert.deepEqual(migratedV4.achievements, { unlockedIds: [], claimedIds: [] });

  // Malformed/partial JSON sanitization
  const corrupt = deserializeSaveState('{not valid json');
  assert.equal(corrupt.saveVersion, 5);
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

test('Phase 1 catalog covers 9 mobs, 8 bosses, and valid field mob spawns', () => {
  assert.equal(Object.keys(MOBS).length, 9);
  for (const kind of ['ant', 'cave_monster', 'mini_crab'] as const) {
    assert.ok(kind in MOBS, `missing mob ${kind}`);
  }

  for (const sp of FIELD_MOB_SPAWNS) {
    const field = getField(sp.fieldId);
    assert.ok(field, `invalid mob spawn field ${sp.fieldId}`);
    assert.ok(sp.kind in MOBS, `invalid mob kind ${sp.kind}`);
  }

  assert.equal(BOSSES.length, 8);
  for (const kind of [
    'king_beetle',
    'tunnel_bear',
    'commando_chick',
    'stump_snail',
    'coconut_crab',
    'mondo_chick',
    'vicious_bee',
    'windy_bee',
  ] as const) {
    assert.ok(kind in BOSS_BY_ID, `missing boss ${kind}`);
  }
  assert.equal(BOSS_BY_ID.vicious_bee.spawnMode, 'stinger');
  assert.equal(BOSS_BY_ID.windy_bee.spawnMode, 'periodic');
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

  const windyKill = applyBossDefeatRewards(viciousKill.state, BOSS_BY_ID.windy_bee, 2, 1_700_000_999_000);
  assert.ok(getItemCount(windyKill.state, 'cloud_vial') >= 1);
  assert.equal(windyKill.state.stats.bossesByKind?.windy_bee, 1);
  assert.equal(windyKill.state.events?.lastWindyAtMs, 1_700_000_999_000);

  // Kill-count sanitization drops invalid keys and clamps negative counts
  const sanitized = deserializeSaveState(
    JSON.stringify({
      saveVersion: 5,
      stats: {
        mobsByKind: { ant: 4, bogus_mob: 9, ladybug: -2 },
        bossesByKind: { coconut_crab: 2, fake_boss: 5, windy_bee: -1 },
      },
    }),
  );
  assert.deepEqual(sanitized.stats.mobsByKind, { ant: 4 });
  assert.deepEqual(sanitized.stats.bossesByKind, { coconut_crab: 2 });
});

test('Phase 2 catalog covers 5 nectars, all 17 fields mapped, 6 planters, and 11 blender recipes', () => {
  assert.equal(NECTARS.length, 5);
  assert.equal(PLANTERS.length, 6);
  assert.equal(BLENDER_RECIPES.length, 11);
  assert.equal(USABLE_BOOST_ITEMS.length, 11);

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
  assert.equal(BADGES.length, 8);
  assert.deepEqual([...BADGE_TIER_NAMES], ['Кадет', 'Горячий', 'Ас', 'Мастер', 'Грандмастер']);

  let s = createInitialSaveState(10_000);
  const baseGather = getGatherCoefficient(s);
  assert.equal(getClaimableBadgesCount(s), 0);

  // Unlock Pollen tier 1 & 2 (6,000), Quests tier 1 (1), Hive tier 1 (3)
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
      questsCompleted: 1,
    },
  };

  s = syncUnlockedBadges(s);
  assert.ok(s.achievements!.unlockedIds.includes('pollen:1'));
  assert.ok(s.achievements!.unlockedIds.includes('pollen:2'));
  assert.ok(s.achievements!.unlockedIds.includes('quests:1'));
  assert.ok(s.achievements!.unlockedIds.includes('hive:1'));
  assert.equal(getClaimableBadgesCount(s), 4);
  assert.ok(getTabBadgeCounts(s).quests >= 4);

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






