import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addColoredPollenBatch,
  addInventoryItem,
  addPollen,
  applyBuffStack,
  buyAndHatchEgg,
  buyConsumableWithTickets,
  buyHiveSlot,
  buyOrEquipBackpack,
  buyOrEquipBelt,
  buyOrEquipBoots,
  buyOrEquipMask,
  buyOrEquipSprinkler,
  buyOrEquipTool,
  buyStarTreat,
  buyTreatsPack,
  claimBearQuest,
  claimDispenser,
  clampNowMs,
  computeOfflineElapsedSeconds,
  consumeHotbarItem,
  consumeInventoryItem,
  convertPollenAmount,
  createInitialActiveBuffs,
  createInitialSaveState,
  deserializeSaveState,
  discoverField,
  feedBeeTreats,
  getActiveBuffStacks,
  getActiveQuestTrackers,
  getActiveSynergies,
  getBackpackCapacity,
  getBearQuestView,
  getBeeFlowerColorMultiplier,
  getBeePowerMultiplier,
  getBuffHudEntries,
  getColorPollenBuffMultiplier,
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
  getItemCount,
  getPlayerStatSummary,
  getRemainingSeconds,
  getSwarmAttackMultiplier,
  getTabBadgeCounts,
  giveBeeStarTreat,
  hatchInventoryEgg,
  isBackpackFull,
  isCooldownReady,
  isFieldGateOpen,
  isFieldUnlocked,
  isPointInToolZone,
  markAllUnlockedFieldsSeen,
  pickFlowerPollenColor,
  recordQuestProgress,
  rollBeeFromEgg,
  sampleFlowerSpecialType,
  serializeSaveState,
} from './logic';
import {
  BACKPACKS,
  BEE_SPECIES,
  BEE_SPECIES_LIST,
  BELTS,
  BOOTS,
  EGGS,
  FIELD_GATES,
  FIELDS,
  INITIAL_HIVE_SLOTS,
  MASKS,
  MAX_BEE_LEVEL,
  MAX_HIVE_SLOTS,
  SPRINKLERS,
  TOOLS,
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

test('world contains all 14 BSS fields inside 5120x5120 map without overlaps and preserves required pollen colors', () => {
  assert.equal(FIELDS.length, 14);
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
    'Сосновый лес',
    'Роза',
    'Вершина горы',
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
  assert.equal(getField('blue_flower').dominantColor, 'blue');
  assert.equal(getField('bamboo').dominantColor, 'blue');
  assert.equal(getField('dandelion').dominantColor, 'white');
  assert.equal(getField('sunflower').dominantColor, 'white');
  assert.equal(getField('spider').dominantColor, 'white');
  assert.equal(pickFlowerPollenColor(getField('spider'), 0.7), 'white');
  assert.equal(getField('pineapple').dominantColor, 'white');
  assert.equal(getField('clover').dominantColor, 'mixed');

  const hitDandelion = getFieldAt(0, 416);
  assert.equal(hitDandelion?.id, 'dandelion');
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


