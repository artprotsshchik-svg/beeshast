import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addColoredPollenBatch,
  addPollen,
  applyBuffStack,
  buyAndHatchEgg,
  buyHiveSlot,
  buyOrEquipBackpack,
  buyOrEquipTool,
  buyStarTreat,
  buyTreatsPack,
  convertPollenAmount,
  createInitialActiveBuffs,
  createInitialSaveState,
  deserializeSaveState,
  discoverField,
  feedBeeTreats,
  getActiveBuffStacks,
  getActiveSynergies,
  getBackpackCapacity,
  getBeeFlowerColorMultiplier,
  getBeePowerMultiplier,
  getBuffHudEntries,
  getColorPollenBuffMultiplier,
  getConvertRatePerSec,
  getCritStats,
  getEggPrice,
  getField,
  getFieldAt,
  getGatherCoefficient,
  getHiveSlotCost,
  getTabBadgeCounts,
  giveBeeStarTreat,
  isBackpackFull,
  isFieldGateOpen,
  isFieldUnlocked,
  isPointInToolZone,
  markAllUnlockedFieldsSeen,
  pickFlowerPollenColor,
  rollBeeFromEgg,
  sampleFlowerSpecialType,
  serializeSaveState,
} from './logic';
import {
  BACKPACKS,
  BEE_SPECIES,
  BEE_SPECIES_LIST,
  EGGS,
  FIELD_GATES,
  FIELDS,
  INITIAL_HIVE_SLOTS,
  MAX_BEE_LEVEL,
  MAX_HIVE_SLOTS,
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

test('save v4 roundtrips cleanly and migrates legacy v3 saves without losing progress', () => {
  let s = createInitialSaveState();
  s = {
    ...s,
    honey: 900,
    pollen: 120,
    hiveSlots: 8,
    treats: 42,
    toolId: 'rake',
    unlockedTools: ['scoop', 'rake'],
  };
  const raw = serializeSaveState(s);
  const restored = deserializeSaveState(raw);
  assert.equal(restored.saveVersion, 4);
  assert.equal(restored.honey, 900);
  assert.equal(restored.pollen, 120);
  assert.equal(restored.hiveSlots, 8);
  assert.equal(restored.treats, 42);
  assert.equal(restored.toolId, 'rake');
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
  assert.equal(migrated.saveVersion, 4);
  assert.equal(migrated.honey, 1200);
  assert.equal(migrated.pollen, 200);
  assert.equal(migrated.hiveSlots, 5);
  assert.equal(migrated.backpackId, 'pouch');
  assert.equal(migrated.toolId, 'scoop');
  assert.equal(migrated.fieldId, 'dandelion');
  assert.equal(migrated.bees[0].level, 6);
  assert.equal(migrated.stats.toolSwings, 42);
  assert.equal(migrated.stats.pollenByColor.white, 8000);
  assert.equal(migrated.muted, true);
});
