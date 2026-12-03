import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addPollen,
  BASE_GATHER_COEFF,
  buyBeeEgg,
  buyOrEquipNet,
  buySkillNode,
  computeComboMultiplier,
  convertPollenAmount,
  createInitialSaveState,
  deserializeSaveState,
  getActiveSynergies,
  getBeeLevelUpCost,
  getEggCost,
  getFieldTheme,
  getGatherCoefficient,
  getMergeableGroups,
  getNextMilestone,
  getPendingRoyalJelly,
  getPrestigeMultiplier,
  getTabBadgeCounts,
  isSkillUnlocked,
  mergeThreeBees,
  performPrestige,
  PRESTIGE_HONEY_THRESHOLD,
  sampleFlowerColorBucket,
  sampleFlowerSpecialType,
  serializeSaveState,
  upgradeIndividualBee,
} from './logic';

test('gather coefficient starts at 0.2 base + 0.1 starter net and scales up to +0.5 with royal net', () => {
  let state = createInitialSaveState();
  assert.equal(BASE_GATHER_COEFF, 0.2);
  assert.equal(getGatherCoefficient(state), 0.3);

  state = { ...state, honey: 10000 };
  const bamboo = buyOrEquipNet(state, 'net_bamboo');
  assert.equal(bamboo.ok, true);
  assert.equal(getGatherCoefficient(bamboo.state), 0.4);

  const royal = buyOrEquipNet(bamboo.state, 'net_royal');
  assert.equal(royal.ok, true);
  assert.equal(getGatherCoefficient(royal.state), 0.7);
});

test('default field has mixed flowers and colored fields yield 70-90% of their color', () => {
  const initial = createInitialSaveState();
  assert.equal(initial.activeFieldId, 'mixed');
  assert.equal(getFieldTheme(initial.activeFieldId).name, 'Смешанное поле');

  const sampleDistribution = (fieldId: 'mixed' | 'white' | 'red' | 'blue') => {
    const counts = { white: 0, red: 0, blue: 0 };
    const total = 1000;
    for (let i = 0; i < total; i++) {
      const bucket = sampleFlowerColorBucket(fieldId, (i + 0.5) / total);
      counts[bucket] += 1;
    }
    return counts;
  };

  const mixed = sampleDistribution('mixed');
  assert.ok(mixed.white >= 320 && mixed.white <= 350);
  assert.ok(mixed.red >= 320 && mixed.red <= 350);
  assert.ok(mixed.blue >= 320 && mixed.blue <= 350);

  for (const fieldId of ['white', 'red', 'blue'] as const) {
    const dist = sampleDistribution(fieldId);
    const ratio = dist[fieldId] / 1000;
    assert.ok(ratio >= 0.7 && ratio <= 0.9, `${fieldId} ratio=${ratio}`);
  }
});

test('skill tree has prerequisites, no hard cap, and milestone markers at 10, 25, 50', () => {
  let state = { ...createInitialSaveState(), honey: 1_000_000_000_000 };

  assert.equal(isSkillUnlocked(state, 'hive_core'), true);
  assert.equal(isSkillUnlocked(state, 'net_arc'), false);

  // Buying hive_core unlocks tier-1 nodes
  const first = buySkillNode(state, 'hive_core');
  assert.equal(first.ok, true);
  state = first.state;
  assert.equal(isSkillUnlocked(state, 'net_arc'), true);

  // Infinite levels beyond 15 + milestones at 10, 25, 50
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

test('prestige ("Новая королева") resets run progress and grants permanent royal jelly multiplier', () => {
  let state = {
    ...createInitialSaveState(),
    honey: 500,
    stats: {
      ...createInitialSaveState().stats,
      runHoney: PRESTIGE_HONEY_THRESHOLD * 3,
      totalHoney: PRESTIGE_HONEY_THRESHOLD * 3,
    },
  };
  const pending = getPendingRoyalJelly(state);
  assert.ok(pending >= 1);

  const pres = performPrestige(state);
  assert.equal(pres.ok, true);
  assert.equal(pres.state.royalJelly, pending);
  assert.equal(pres.state.prestigeCount, 1);
  assert.equal(pres.state.honey, 0);
  assert.equal(pres.state.bees.length, 1);
  assert.equal(getPrestigeMultiplier(pres.state), 1 + pending * 0.25);
});

test('special flower sampling spawns golden, buff, rich, and normal flowers', () => {
  assert.equal(sampleFlowerSpecialType(0, 0.005), 'golden');
  assert.equal(sampleFlowerSpecialType(0, 0.02), 'buff');
  assert.equal(sampleFlowerSpecialType(0, 0.06), 'rich');
  assert.equal(sampleFlowerSpecialType(0, 0.5), 'normal');
});

test('pollen converts to honey with prestige & buff multipliers and updates tab badges', () => {
  let state = createInitialSaveState(4, 1); // 4 jelly = 2.0x prestige mult
  const res1 = addPollen(state, 100);
  state = res1.state;
  const conv = convertPollenAmount(
    state,
    100,
    { hasteUntil: 0, honeyMarkUntil: 10, vortexUntil: 0 },
    5,
  );
  // 100 * 2.0 (prestige) * 1.5 (honeyMark) = 300
  assert.equal(conv.honeyGained, 300);
  const badges = getTabBadgeCounts(conv.state);
  assert.ok(badges.swarm > 0);
  assert.ok(badges.upgrades > 0);
  assert.ok(badges.gear > 0);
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
  const state = { ...createInitialSaveState(3, 1), honey: 450, pollen: 33 };
  const raw = serializeSaveState(state);
  const restored = deserializeSaveState(raw);
  assert.equal(restored.honey, 450);
  assert.equal(restored.royalJelly, 3);
  assert.equal(restored.prestigeCount, 1);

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
