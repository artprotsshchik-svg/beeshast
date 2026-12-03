import test from 'node:test';
import assert from 'node:assert/strict';
import type { GameSaveState } from './types';
import {
  addDirectHoney,
  addPollen,
  BASE_GATHER_COEFF,
  buyBeeEgg,
  buySkillNode,
  computeComboMultiplier,
  convertPollenAmount,
  createInitialSaveState,
  deserializeSaveState,
  discoverMixedBiome,
  getActiveSynergies,
  getBeeLevelUpCost,
  getBiome,
  getBiomeIndexByWorldX,
  getEggCost,
  getGatherCoefficient,
  getMergeableGroups,
  getNextBiome,
  getNextMilestone,
  getPrevBiome,
  getSkillCurrentAndNextLabel,
  getTabBadgeCounts,
  isBiomeUnlocked,
  isSkillUnlocked,
  mergeThreeBees,
  sampleFlowerSpecialType,
  serializeSaveState,
  travelToBiome,
  upgradeIndividualBee,
  ZONE_WIDTH,
} from './logic';

test('gather coefficient starts at 0.35 base and scales via skills without tools', () => {
  let state = createInitialSaveState();
  assert.equal(BASE_GATHER_COEFF, 0.35);
  assert.equal(getGatherCoefficient(state), 0.35);

  state = { ...state, honey: 100000 };
  const core = buySkillNode(state, 'hive_core');
  assert.equal(core.ok, true);
  assert.ok(getGatherCoefficient(core.state) > 0.35);

  const wave = buySkillNode(core.state, 'net_arc');
  assert.equal(wave.ok, true);
  assert.ok(getGatherCoefficient(wave.state) > getGatherCoefficient(core.state));
});

test('biomes start at blue_field and unlock progressively as runHoney grows', () => {
  let state = createInitialSaveState();
  assert.equal(state.biomeId, 'blue_field');
  assert.equal(getBiome(state.biomeId).name, 'Синее поле');
  assert.equal(getNextBiome('blue_field')?.id, 'red_field');
  assert.equal(isBiomeUnlocked(state, 'red_field'), false);

  state = addDirectHoney(state, 260);
  assert.equal(isBiomeUnlocked(state, 'red_field'), true);
  assert.ok(state.unlockedBiomes.includes('red_field'));

  const travel = travelToBiome(state, 'red_field');
  assert.equal(travel.ok, true);
  assert.equal(travel.state.biomeId, 'red_field');
  assert.ok(travel.state.seenBiomes.includes('red_field'));

  const back = travelToBiome(travel.state, 'blue_field');
  assert.equal(back.ok, true);
  assert.equal(back.state.biomeId, 'blue_field');
});

test('skill tree has prerequisites, no hard cap, and milestone markers at 10, 25, 50', () => {
  let state = { ...createInitialSaveState(), honey: 1_000_000_000_000 };

  assert.equal(isSkillUnlocked(state, 'hive_core'), true);
  assert.equal(isSkillUnlocked(state, 'net_arc'), false);

  const first = buySkillNode(state, 'hive_core');
  assert.equal(first.ok, true);
  state = first.state;
  assert.equal(isSkillUnlocked(state, 'net_arc'), true);

  assert.equal(getNextMilestone(0), 10);
  const hitMilestones: number[] = [];
  for (let i = 1; i < 55; i++) {
    const res = buySkillNode(state, 'hive_core');
    assert.equal(res.ok, true);
    state = res.state;
    if (res.hitMilestone) hitMilestones.push(res.hitMilestone);
  }
  assert.equal(state.skills.hive_core, 55);
  assert.deepEqual(hitMilestones, [10, 25, 50]);
  assert.equal(getNextMilestone(55), null);
});

test('combo multiplier scales cleanly from x1 up to x5 (or x6 cap)', () => {
  assert.equal(computeComboMultiplier(0), 1);
  assert.equal(computeComboMultiplier(4), 2);
  assert.equal(computeComboMultiplier(8), 3);
  assert.equal(computeComboMultiplier(16), 5);
  assert.equal(computeComboMultiplier(30), 5);
  assert.equal(computeComboMultiplier(24, 6), 6);
});

test('three identical bees of the same tier merge into one bee of tier+1 keeping best level', () => {
  let state = createInitialSaveState();
  state = {
    ...state,
    bees: [
      { uid: 'b1', speciesId: 'basic', level: 2, tier: 1 },
      { uid: 'b2', speciesId: 'basic', level: 5, tier: 1 },
      { uid: 'b3', speciesId: 'basic', level: 1, tier: 1 },
      { uid: 'b4', speciesId: 'bomber', level: 1, tier: 1 },
    ],
  };

  const groups = getMergeableGroups(state.bees);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].speciesId, 'basic');
  assert.equal(groups[0].tier, 1);

  const merged = mergeThreeBees(state, 'basic', 1);
  assert.equal(merged.ok, true);
  assert.equal(merged.state.bees.length, 2);
  const upgraded = merged.state.bees.find((b) => b.speciesId === 'basic');
  assert.ok(upgraded);
  assert.equal(upgraded.tier, 2);
  assert.equal(upgraded.level, 5);
  assert.equal(merged.state.stats.mergesDone, 1);
});

test('synergies activate when required bee pair is in swarm', () => {
  let state = createInitialSaveState();
  assert.equal(getActiveSynergies(state.bees).length, 0);

  state = {
    ...state,
    bees: [
      { uid: 'b1', speciesId: 'bomber', level: 1, tier: 1 },
      { uid: 'b2', speciesId: 'shocked', level: 1, tier: 1 },
    ],
  };
  const syns = getActiveSynergies(state.bees);
  assert.ok(syns.some((s) => s.id === 'chain_explosion'));
});

test('conversion multiplier scales with biome honey bonus and golden alchemy synergy', () => {
  let state: GameSaveState = {
    ...createInitialSaveState(),
    biomeId: 'sunflower_grove',
    bees: [
      { uid: 'b1', speciesId: 'honey', level: 1, tier: 1 },
      { uid: 'b2', speciesId: 'royal', level: 1, tier: 1 },
    ],
  };
  state = addPollen(state, 100).state;
  const conv = convertPollenAmount(state, 100);
  // sunflower_grove honeyMult = 1.45, golden_alchemy synergy = 1.2 => 174 honey
  assert.equal(conv.honeyGained, 174);
});

test('special flower sampling spawns golden, buff, rich, and normal flowers', () => {
  assert.equal(sampleFlowerSpecialType(0, 0.005), 'golden');
  assert.equal(sampleFlowerSpecialType(0, 0.025), 'buff');
  assert.equal(sampleFlowerSpecialType(0, 0.06), 'rich');
  assert.equal(sampleFlowerSpecialType(0, 0.5), 'normal');
});

test('pollen converts to honey with buff multipliers and updates tab badges', () => {
  let state = createInitialSaveState();
  const res1 = addPollen(state, 200);
  state = res1.state;
  const conv = convertPollenAmount(
    state,
    200,
    { hasteUntil: 0, honeyMarkUntil: 10, vortexUntil: 0 },
    5,
  );
  assert.equal(conv.honeyGained, 300);
  const badges = getTabBadgeCounts(conv.state);
  assert.ok(badges.swarm > 0);
  assert.ok(badges.upgrades > 0);
  assert.ok(badges.newLocations >= 1);
});

test('buying bee eggs and upgrading individual bees infinitely deducts honey', () => {
  let state = { ...createInitialSaveState(), honey: 10000 };
  const hatch = buyBeeEgg(state, 'bomber');
  assert.equal(hatch.ok, true);
  state = hatch.state;
  assert.equal(state.bees.length, 2);
  assert.equal(state.honey, 10000 - getEggCost(createInitialSaveState(), 'bomber'));

  const beeUid = state.bees[0].uid;
  const lvlCost = getBeeLevelUpCost(state.bees[0]);
  const upg = upgradeIndividualBee(state, beeUid);
  assert.equal(upg.ok, true);
  assert.equal(upg.state.bees[0].level, 2);
  assert.equal(upg.state.honey, state.honey - lvlCost);
});

test('save serialization roundtrips and migrates legacy saves safely', () => {
  const state = { ...createInitialSaveState(), honey: 450, pollen: 33 };
  const raw = serializeSaveState(state);
  const restored = deserializeSaveState(raw);
  assert.equal(restored.honey, 450);
  assert.equal(restored.pollen, 33);
  assert.equal(restored.biomeId, 'blue_field');

  const legacyRaw = JSON.stringify({
    honey: 120,
    swarmUpgrades: { bee_speed: 4, honey_alchemy: 2 },
    bees: [{ uid: 'old-1', speciesId: 'basic', level: 3 }],
  });
  const migrated = deserializeSaveState(legacyRaw);
  assert.equal(migrated.skills.wing_speed, 4);
  assert.equal(migrated.skills.honey_alchemy, 2);
  assert.equal(migrated.bees[0].tier, 1);

  const fallback = deserializeSaveState('{broken json');
  assert.equal(fallback.bees.length, 1);
});

test('open-world worldX maps cleanly across biomes and skill preview shows current and next values', () => {
  assert.equal(getBiomeIndexByWorldX(100), 0);
  assert.equal(getBiomeIndexByWorldX(ZONE_WIDTH + 50), 1);
  assert.equal(getBiomeIndexByWorldX(ZONE_WIDTH * 5 + 200), 5);
  assert.equal(getPrevBiome('blue_field'), null);
  assert.equal(getPrevBiome('red_field')?.id, 'blue_field');

  let state = { ...createInitialSaveState(), honey: 10000 };
  const before = getSkillCurrentAndNextLabel(state, 'hive_core');
  assert.equal(before.current, '+0%');
  assert.equal(before.next, '+12%');

  const bought = buySkillNode(state, 'hive_core');
  assert.equal(bought.ok, true);
  state = bought.state;
  const after = getSkillCurrentAndNextLabel(state, 'hive_core');
  assert.equal(after.current, '+12%');
  assert.equal(after.next, '+24%');

  const discovered = discoverMixedBiome(state, 'lavender_hills');
  assert.equal(discovered.firstTime, true);
  assert.equal(discovered.state.biomeId, 'lavender_hills');
  assert.ok(discovered.state.seenBiomes.includes('lavender_hills'));
  assert.ok(discovered.state.unlockedBiomes.includes('lavender_hills'));

  const revisit = discoverMixedBiome(discovered.state, 'lavender_hills');
  assert.equal(revisit.firstTime, false);
});

test('expanded skill tree supports deep unlock chain down to nectar_pulse', () => {
  let state = { ...createInitialSaveState(), honey: 10_000_000 };
  const buy = (id: Parameters<typeof buySkillNode>[1], times = 1) => {
    for (let i = 0; i < times; i++) {
      const res = buySkillNode(state, id);
      assert.equal(res.ok, true);
      state = res.state;
    }
  };
  buy('hive_core', 1);
  buy('net_arc', 3);
  buy('wing_speed', 3);
  buy('combo_rhythm', 3);
  buy('ability_resonance', 3);
  assert.equal(isSkillUnlocked(state, 'bee_instinct'), true);
  assert.equal(isSkillUnlocked(state, 'golden_sense'), true);
  buy('bee_instinct', 2);
  buy('golden_sense', 2);
  assert.equal(isSkillUnlocked(state, 'nectar_pulse'), true);
  buy('nectar_pulse', 1);
  assert.equal(state.skills.nectar_pulse, 1);
});

