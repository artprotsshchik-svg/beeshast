import {
  BACKPACK_BY_ID,
  BACKPACKS,
  BASE_CONVERT_RATE,
  BASE_GATHER_COEFF,
  BEE_CONVERT_BASE,
  BEE_CONVERT_PER_LEVEL,
  BEE_CONVERT_SWARM_BONUS_PER_BEE,
  BELT_BY_ID,
  BELTS,
  BOOTS_BY_ID,
  BOOTS,
  CRIT_CHANCE_CAP,
  EGGS,
  EQUIPMENT_SETS,
  FIELD_BOOST_DEFAULT_MULT,
  FOCUS_CRIT_CHANCE_PER_STACK,
  GUARD_BY_ID,
  GUARDS,
  HASTE_PLAYER_SPEED_PER_STACK,
  HONEY_MARK_CONVERT_SPEED_PER_STACK,
  HONEY_MARK_HONEY_BONUS_PER_STACK,
  INSPIRE_POLLEN_BONUS,
  MASK_BY_ID,
  MASKS,
  MAX_BEE_LEVEL,
  MAX_HIVE_SLOTS,
  MELODY_CRIT_POWER_BONUS,
  PLAYER_SWING_YIELD_MULT,
  POLLEN_BERRY_BONUS,
  POLLEN_BUFF_OVERALL_CAP,
  POLLEN_BUFF_SOFT_CAP,
  POLLEN_CLOUD_BONUS,
  POLLEN_COLOR_BOOST_PER_STACK,
  POLLEN_COLOR_CATEGORY_CAP,
  POLLEN_COLOR_DRIVE_BONUS,
  POLLEN_ENZYMES_BONUS,
  POLLEN_EXTRACT_BONUS,
  POLLEN_FIELD_CATEGORY_CAP,
  POLLEN_GLITCHED_DRIVE_BONUS,
  POLLEN_GLUE_GLOBAL_BONUS,
  POLLEN_GLUE_WHITE_BONUS,
  POLLEN_MARK_PER_STACK,
  POLLEN_MARKS_CATEGORY_CAP,
  POLLEN_OIL_BONUS,
  POLLEN_SEED_BOOST_BONUS,
  POLLEN_SUPER_SMOOTHIE_BONUS,
  POLLEN_TROPICAL_WHITE_BONUS,
  SPRINKLER_BY_ID,
  SPRINKLERS,
  TOOL_BY_ID,
  TOOL_COEFF_PER_POWER,
  TOOLS,
} from '../catalog';
import type {
  ActiveBuffs,
  BackpackDef,
  BackpackId,
  BeltId,
  BootsId,
  BuffId,
  EquipmentBonuses,
  EquipmentSetDef,
  FieldId,
  GameSaveState,
  GuardId,
  MaskId,
  OwnedBee,
  PlayerStatSummary,
  PollenByColor,
  PollenColor,
  PollenMultiplierBreakdown,
  PollenMultiplierCategorySummary,
  PollenMultiplierPart,
  SprinklerDef,
  SprinklerId,
  TabBadgeCounts,
  ToolDef,
  ToolId,
} from '../types';
import { getAmuletBonuses } from './amulets';
import {
  getActiveSynergies,
  getEggPrice,
  getGiftedBonuses,
  getHiveSlotCost,
  getTabbyLoveMultiplier,
} from './bees';
import { getBadgeBonuses, getClaimableBadgesCount } from './badges';
import {
  getBeeBeequipMultipliers,
  getBeequipHiveBonuses,
} from './beequips';
import { getActiveBuffStacks } from './buffs';
import { isBlenderReady } from './crafting';
import { getItemCount } from './items';
import { getClaimableMetaMilestonesCount, getMasteryRankSummary } from './meta';
import { getNectarBonuses, getPlanterFieldBonusMult } from './planters';
import { getDigitalDriveBonuses, getRoboActiveRunBonuses } from './roboChallenge';
import { getStickerStackBonuses } from './stickers';
import { getFieldWindBonus } from './windShrine';
import { getUnlockedFields } from './world';

export { BASE_CONVERT_RATE, BASE_GATHER_COEFF };

export function getActiveEquipmentSets(
  state: GameSaveState | undefined,
): EquipmentSetDef[] {
  if (!state) return [];
  return EQUIPMENT_SETS.filter((setDef) => {
    if (
      setDef.requiredMasks &&
      (!state.maskId || !setDef.requiredMasks.includes(state.maskId))
    ) {
      return false;
    }
    if (
      setDef.requiredBoots &&
      (!state.bootsId || !setDef.requiredBoots.includes(state.bootsId))
    ) {
      return false;
    }
    if (
      setDef.requiredBelts &&
      (!state.beltId || !setDef.requiredBelts.includes(state.beltId))
    ) {
      return false;
    }
    if (
      setDef.requiredGuards &&
      (!state.guardId || !setDef.requiredGuards.includes(state.guardId))
    ) {
      return false;
    }
    return true;
  });
}

export function getEquipmentBonuses(
  state: GameSaveState | undefined,
): EquipmentBonuses & { maxHpBonus: number } {
  const mask = state?.maskId ? MASK_BY_ID[state.maskId] : null;
  const boots = state?.bootsId ? BOOTS_BY_ID[state.bootsId] : null;
  const belt = state?.beltId ? BELT_BY_ID[state.beltId] : null;
  const guard = state?.guardId ? GUARD_BY_ID[state.guardId] : null;
  const parts = [mask, boots, belt, guard].filter(Boolean) as Partial<EquipmentBonuses>[];
  for (const activeSet of getActiveEquipmentSets(state)) {
    parts.push(activeSet.bonuses);
  }

  let capacityBonus = 0;
  let pollenBonus = 0;
  let whitePollenBonus = 0;
  let bluePollenBonus = 0;
  let redPollenBonus = 0;
  let convertBonus = 0;
  let speedBonus = 0;
  let attackBonus = 0;
  let defenseBonus = 0;

  for (const p of parts) {
    capacityBonus += p.capacityBonus ?? 0;
    pollenBonus += p.pollenBonus ?? 0;
    whitePollenBonus += p.whitePollenBonus ?? 0;
    bluePollenBonus += p.bluePollenBonus ?? 0;
    redPollenBonus += p.redPollenBonus ?? 0;
    convertBonus += p.convertBonus ?? 0;
    speedBonus += p.speedBonus ?? 0;
    attackBonus += p.attackBonus ?? 0;
    defenseBonus += p.defenseBonus ?? 0;
  }

  const clampedDef = Math.min(0.68, defenseBonus);
  return {
    capacityBonus,
    pollenBonus,
    whitePollenBonus,
    bluePollenBonus,
    redPollenBonus,
    convertBonus,
    speedBonus,
    attackBonus,
    defenseBonus: clampedDef,
    maxHpBonus: Math.round(clampedDef * 120),
  };
}

export function getTotalDefenseAndHpBonuses(
  state: GameSaveState | undefined,
): { defenseBonus: number; maxHpBonus: number } {
  const gear = getEquipmentBonuses(state);
  const bq = getBeequipHiveBonuses(state);
  const amulet = getAmuletBonuses(state);
  const clampedDef = Math.min(0.72, gear.defenseBonus + bq.defenseBonus + amulet.defenseBonus);
  return {
    defenseBonus: clampedDef,
    maxHpBonus: Math.round(clampedDef * 120),
  };
}

export function getTotalSpeedBonus(state: GameSaveState | undefined): number {
  const gear = getEquipmentBonuses(state);
  const bq = getBeequipHiveBonuses(state);
  const badge = getBadgeBonuses(state);
  const amulet = getAmuletBonuses(state);
  const stickers = getStickerStackBonuses(state);
  const robo = getRoboActiveRunBonuses(state);
  return (
    gear.speedBonus +
    bq.speedBonus +
    badge.speedBonus +
    amulet.speedBonus +
    stickers.speedBonus +
    robo.speedBonus
  );
}

function applyPollenDiminishingReturns(rawTotal: number): {
  total: number;
  diminishingApplied: boolean;
} {
  if (rawTotal <= POLLEN_BUFF_SOFT_CAP) {
    return { total: rawTotal, diminishingApplied: false };
  }
  const excess = rawTotal - POLLEN_BUFF_SOFT_CAP;
  const headroom = POLLEN_BUFF_OVERALL_CAP - POLLEN_BUFF_SOFT_CAP;
  const total = POLLEN_BUFF_SOFT_CAP + headroom * (excess / (excess + 4));
  return {
    total: Math.min(POLLEN_BUFF_OVERALL_CAP, total),
    diminishingApplied: true,
  };
}

export function getPollenMultiplierBreakdown(
  state: GameSaveState | undefined,
  buffs: ActiveBuffs | undefined,
  color: PollenColor,
  nowSec = 0,
  fieldId?: FieldId | null,
  nowMs = Date.now(),
): PollenMultiplierBreakdown {
  const bonuses = getEquipmentBonuses(state);
  const gifted = getGiftedBonuses(state?.bees ?? []);
  const nectar = getNectarBonuses(state);
  const bq = getBeequipHiveBonuses(state);
  const badge = getBadgeBonuses(state);
  const amulet = getAmuletBonuses(state);
  const stickers = getStickerStackBonuses(state);
  const robo = getRoboActiveRunBonuses(state);
  const digital = getDigitalDriveBonuses(state);

  const colorParts: PollenMultiplierPart[] = [];
  const pushColorPart = (id: string, label: string, bonus: number, source: string) => {
    if (bonus > 0) {
      colorParts.push({ id, category: 'color', label, bonus, source });
    }
  };

  const gearBonus =
    color === 'blue'
      ? bonuses.bluePollenBonus
      : color === 'red'
        ? bonuses.redPollenBonus
        : bonuses.whitePollenBonus;
  const giftedBonus =
    color === 'blue'
      ? gifted.bluePollenBonus
      : color === 'red'
        ? gifted.redPollenBonus
        : gifted.whitePollenBonus;
  const nectarBonus =
    color === 'blue'
      ? nectar.blueBonus
      : color === 'red'
        ? nectar.redBonus
        : nectar.whiteBonus;
  const bqBonus =
    color === 'blue'
      ? bq.bluePollenBonus
      : color === 'red'
        ? bq.redPollenBonus
        : bq.whitePollenBonus;
  const badgeBonus =
    color === 'blue'
      ? badge.bluePollenBonus
      : color === 'red'
        ? badge.redPollenBonus
        : badge.whitePollenBonus;
  const amuletBonus =
    color === 'blue'
      ? amulet.bluePollenBonus
      : color === 'red'
        ? amulet.redPollenBonus
        : amulet.whitePollenBonus;
  const stickerBonus =
    color === 'blue'
      ? stickers.bluePollenBonus
      : color === 'red'
        ? stickers.redPollenBonus
        : stickers.whitePollenBonus;
  const roboBonus =
    color === 'blue'
      ? robo.bluePollenBonus
      : color === 'red'
        ? robo.redPollenBonus
        : robo.whitePollenBonus;
  const digitalBonus =
    color === 'blue'
      ? digital.bluePollenBonus
      : color === 'red'
        ? digital.redPollenBonus
        : digital.whitePollenBonus;

  pushColorPart('equip_color', 'Снаряжение и сеты', gearBonus, 'Экипировка');
  pushColorPart('gifted_color', 'Одарённые пчёлы', giftedBonus, 'Улей');
  pushColorPart('nectar_color', 'Нектары', nectarBonus, 'Плантаторы');
  pushColorPart('beequip_color', 'Биквипы роя', bqBonus, 'Биквипы');
  pushColorPart('badge_color', 'Значки пасеки', badgeBonus, 'Ранги');
  pushColorPart('amulet_color', 'Амулеты', amuletBonus, 'Амулеты');
  pushColorPart('sticker_color', 'Стикеры', stickerBonus, 'Коллекция');
  pushColorPart('robo_color', 'Робо-улучшения', roboBonus, 'Робо-челлендж');
  pushColorPart('drive_color', 'Цифровые драйвы', digitalBonus, 'Цифровая пчела');

  const marksParts: PollenMultiplierPart[] = [];
  const pushMarksPart = (id: string, label: string, bonus: number, source: string) => {
    if (bonus > 0) {
      marksParts.push({ id, category: 'marks', label, bonus, source });
    }
  };

  if (buffs) {
    const boostId: BuffId =
      color === 'blue'
        ? 'blue_boost'
        : color === 'red'
          ? 'red_boost'
          : 'white_boost';
    const boostLabel =
      color === 'blue'
        ? 'Синий буст'
        : color === 'red'
          ? 'Красный буст'
          : 'Белый буст';
    const boostStacks = getActiveBuffStacks(buffs, boostId, nowSec);
    if (boostStacks > 0) {
      const blueAbilityFactor = color === 'blue' ? 1 + gifted.blueAbilityPollenBonus : 1;
      pushColorPart(
        boostId,
        `${boostLabel} ×${boostStacks}`,
        boostStacks * POLLEN_COLOR_BOOST_PER_STACK * blueAbilityFactor,
        'Жетон',
      );
    }

    const berryId: BuffId =
      color === 'blue'
        ? 'berry_blue'
        : color === 'red'
          ? 'berry_red'
          : 'berry_white';
    const berryLabel =
      color === 'blue'
        ? 'Черничный сок'
        : color === 'red'
          ? 'Клубничный сок'
          : 'Ананасовый сок';
    const berryStacks = getActiveBuffStacks(buffs, berryId, nowSec);
    if (berryStacks > 0) {
      pushColorPart(berryId, berryLabel, berryStacks * POLLEN_BERRY_BONUS, 'Ягода');
    }

    if (color === 'red' && getActiveBuffStacks(buffs, 'red_extract_boost', nowSec) > 0) {
      pushColorPart('red_extract_boost', 'Красный экстракт', POLLEN_EXTRACT_BONUS, 'Блендер');
    }
    if (color === 'blue' && getActiveBuffStacks(buffs, 'blue_extract_boost', nowSec) > 0) {
      pushColorPart('blue_extract_boost', 'Синий экстракт', POLLEN_EXTRACT_BONUS, 'Блендер');
    }
    if (color === 'white' && getActiveBuffStacks(buffs, 'tropical_boost', nowSec) > 0) {
      pushColorPart('tropical_boost', 'Троп. напиток', POLLEN_TROPICAL_WHITE_BONUS, 'Расходник');
    }
    const glueStacks = getActiveBuffStacks(buffs, 'glue_boost', nowSec);
    if (color === 'white' && glueStacks > 0) {
      pushColorPart('glue_boost_white', 'Клей (белая)', POLLEN_GLUE_WHITE_BONUS, 'Блендер');
    }
    if (color === 'red' && getActiveBuffStacks(buffs, 'red_drive_boost', nowSec) > 0) {
      pushColorPart('red_drive_boost', 'Красный драйв', POLLEN_COLOR_DRIVE_BONUS, 'Драйв');
    }
    if (color === 'blue' && getActiveBuffStacks(buffs, 'blue_drive_boost', nowSec) > 0) {
      pushColorPart('blue_drive_boost', 'Синий драйв', POLLEN_COLOR_DRIVE_BONUS, 'Драйв');
    }
    if (color === 'white' && getActiveBuffStacks(buffs, 'white_drive_boost', nowSec) > 0) {
      pushColorPart('white_drive_boost', 'Белый драйв', POLLEN_COLOR_DRIVE_BONUS, 'Драйв');
    }

    const markStacks = getActiveBuffStacks(buffs, 'pollen_mark', nowSec);
    if (markStacks > 0) {
      pushMarksPart(
        'pollen_mark',
        `Метка пыльцы ×${markStacks}`,
        markStacks * POLLEN_MARK_PER_STACK * (1 + gifted.markPowerBonus),
        'Жетон',
      );
    }
    const seedStacks = getActiveBuffStacks(buffs, 'seed_boost', nowSec);
    if (seedStacks > 0) {
      pushMarksPart('seed_boost', 'Масло семечек', seedStacks * POLLEN_SEED_BOOST_BONUS, 'Семечки');
    }
    const inspireStacks = getActiveBuffStacks(buffs, 'inspire', nowSec);
    if (inspireStacks > 0) {
      pushMarksPart('inspire', 'Вдохновение', INSPIRE_POLLEN_BONUS, 'Жетон');
    }
    if (getActiveBuffStacks(buffs, 'oil_boost', nowSec) > 0) {
      pushMarksPart('oil_boost', 'Масло', POLLEN_OIL_BONUS, 'Блендер');
    }
    if (getActiveBuffStacks(buffs, 'enzymes_boost', nowSec) > 0) {
      pushMarksPart('enzymes_boost', 'Энзимы', POLLEN_ENZYMES_BONUS, 'Блендер');
    }
    if (glueStacks > 0) {
      pushMarksPart('glue_boost_global', 'Клей (сбор)', POLLEN_GLUE_GLOBAL_BONUS, 'Блендер');
    }
    if (getActiveBuffStacks(buffs, 'cloud_boost', nowSec) > 0) {
      pushMarksPart('cloud_boost', 'Облачный дождь', POLLEN_CLOUD_BONUS, 'Облако');
    }
    if (getActiveBuffStacks(buffs, 'super_smoothie_boost', nowSec) > 0) {
      pushMarksPart('super_smoothie_boost', 'Супер-смузи', POLLEN_SUPER_SMOOTHIE_BONUS, 'Блендер');
    }
    if (getActiveBuffStacks(buffs, 'glitched_drive_boost', nowSec) > 0) {
      pushMarksPart('glitched_drive_boost', 'Глючный драйв', POLLEN_GLITCHED_DRIVE_BONUS, 'Драйв');
    }
  }

  const fieldParts: PollenMultiplierPart[] = [];
  if (fieldId && state) {
    const isBoostedField =
      state.fieldBoosterFieldId === fieldId || state.fieldBoosterExtraFieldId === fieldId;
    if (isBoostedField && getActiveBuffStacks(buffs, 'field_boost', nowSec) > 0) {
      const boosterMult = Math.max(1, state.fieldBoosterMult ?? FIELD_BOOST_DEFAULT_MULT);
      if (boosterMult > 1) {
        fieldParts.push({
          id: 'field_boost',
          category: 'field',
          label: `Бустер поля (×${boosterMult})`,
          bonus: boosterMult - 1,
          source: 'Бустер',
        });
      }
    }
    const windBonus = getFieldWindBonus(state, fieldId, nowMs);
    if (windBonus.pollenBonus > 0) {
      fieldParts.push({
        id: 'wind_shrine',
        category: 'field',
        label: `Ветер святилища ×${windBonus.stacks}`,
        bonus: windBonus.pollenBonus,
        source: 'Святилище',
      });
    }
    const planterMult = getPlanterFieldBonusMult(state, fieldId);
    if (planterMult > 1) {
      fieldParts.push({
        id: 'planter_field',
        category: 'field',
        label: 'Плантатор на поле',
        bonus: planterMult - 1,
        source: 'Плантатор',
      });
    }
  }

  const buildCategory = (
    id: PollenMultiplierCategorySummary['id'],
    label: string,
    cap: number,
    catParts: PollenMultiplierPart[],
  ): PollenMultiplierCategorySummary => {
    const rawMult = 1 + catParts.reduce((sum, p) => sum + p.bonus, 0);
    const mult = Math.min(cap, rawMult);
    return {
      id,
      label,
      rawMult,
      mult,
      cap,
      capped: rawMult > cap + 1e-9,
      parts: catParts,
    };
  };

  const colorCat = buildCategory('color', 'Цвет и снаряжение', POLLEN_COLOR_CATEGORY_CAP, colorParts);
  const marksCat = buildCategory('marks', 'Метки и бусты', POLLEN_MARKS_CATEGORY_CAP, marksParts);
  const fieldCat = buildCategory('field', 'Поле и стихии', POLLEN_FIELD_CATEGORY_CAP, fieldParts);
  const categories = [colorCat, marksCat, fieldCat];
  const rawTotal = colorCat.mult * marksCat.mult * fieldCat.mult;
  const { total, diminishingApplied } = applyPollenDiminishingReturns(rawTotal);

  return {
    color,
    fieldId: fieldId ?? null,
    categories,
    parts: [...colorParts, ...marksParts, ...fieldParts],
    rawTotal,
    total,
    softCap: POLLEN_BUFF_SOFT_CAP,
    overallCap: POLLEN_BUFF_OVERALL_CAP,
    diminishingApplied,
  };
}

export function getColorPollenBuffMultiplier(
  buffs: ActiveBuffs | undefined,
  color: PollenColor,
  nowSec: number,
  state?: GameSaveState,
  fieldId?: FieldId | null,
  nowMs = Date.now(),
): number {
  return getPollenMultiplierBreakdown(state, buffs, color, nowSec, fieldId, nowMs).total;
}

export function getSwarmAttackMultiplier(
  buffs: ActiveBuffs | undefined,
  bees: OwnedBee[],
  nowSec: number,
  state?: GameSaveState,
): number {
  const stingerStacks = getActiveBuffStacks(buffs, 'stinger_attack', nowSec);
  const redDriveStacks = getActiveBuffStacks(buffs, 'red_drive_boost', nowSec);
  const glitchedDriveStacks = getActiveBuffStacks(buffs, 'glitched_drive_boost', nowSec);
  const gifted = getGiftedBonuses(bees);
  const amulet = getAmuletBonuses(state);
  const stickers = getStickerStackBonuses(state);
  const robo = getRoboActiveRunBonuses(state);
  const digital = getDigitalDriveBonuses(state);
  const mastery = getMasteryRankSummary(state).bonuses;
  const gearMult =
    1 +
    getEquipmentBonuses(state).attackBonus +
    getBeequipHiveBonuses(state).attackBonus +
    getBadgeBonuses(state).attackBonus +
    amulet.attackBonus +
    stickers.attackBonus +
    robo.attackBonus +
    digital.attackBonus +
    mastery.attackBonus +
    (redDriveStacks > 0 ? 0.25 : 0) +
    (glitchedDriveStacks > 0 ? 0.25 : 0);
  const nectarAttackMult = 1 + getNectarBonuses(state).attackBonus;
  return (
    (stingerStacks > 0 ? 1.5 : 1.0) *
    (1 + gifted.beeAttackBonus) *
    gearMult *
    nectarAttackMult
  );
}

export function getCritStats(
  buffs: ActiveBuffs | undefined,
  bees: OwnedBee[],
  nowSec: number,
  state?: GameSaveState,
): { critChance: number; critMultiplier: number } {
  const focusStacks = getActiveBuffStacks(buffs, 'focus', nowSec);
  const melodyStacks = getActiveBuffStacks(buffs, 'melody', nowSec);
  const tropicalStacks = getActiveBuffStacks(buffs, 'tropical_boost', nowSec);
  const smoothieStacks = getActiveBuffStacks(buffs, 'super_smoothie_boost', nowSec);
  const glitchedDriveStacks = getActiveBuffStacks(buffs, 'glitched_drive_boost', nowSec);
  const gifted = getGiftedBonuses(bees);
  const bq = getBeequipHiveBonuses(state);
  const badge = getBadgeBonuses(state);
  const amulet = getAmuletBonuses(state);
  const stickers = getStickerStackBonuses(state);
  const robo = getRoboActiveRunBonuses(state);
  const digital = getDigitalDriveBonuses(state);
  const critChance = Math.min(
    CRIT_CHANCE_CAP,
    0.03 +
      focusStacks * FOCUS_CRIT_CHANCE_PER_STACK +
      gifted.critChanceBonus +
      bq.critChanceBonus +
      badge.critChanceBonus +
      amulet.critChanceBonus +
      stickers.critChanceBonus +
      robo.critChanceBonus +
      digital.critChanceBonus +
      (tropicalStacks > 0 ? 0.08 : 0) +
      (smoothieStacks > 0 ? 0.1 : 0) +
      (glitchedDriveStacks > 0 ? 0.08 : 0),
  );
  const critMultiplier =
    1.5 +
    (melodyStacks > 0 ? MELODY_CRIT_POWER_BONUS : 0) +
    gifted.critPowerBonus +
    bq.critPowerBonus +
    amulet.critPowerBonus;
  return { critChance, critMultiplier };
}

export function getBackpack(id: BackpackId): BackpackDef {
  return BACKPACK_BY_ID[id] ?? BACKPACKS[0];
}

export function getCurrentBackpack(state: GameSaveState): BackpackDef {
  return getBackpack(state.backpackId);
}

export function getBackpackCapacity(
  state: GameSaveState,
  buffs?: ActiveBuffs,
  nowSec = 0,
): number {
  const baseCap = getCurrentBackpack(state).capacity;
  const gearBonus = getEquipmentBonuses(state).capacityBonus;
  const gifted = getGiftedBonuses(state.bees);
  const bq = getBeequipHiveBonuses(state);
  const badge = getBadgeBonuses(state);
  const amulet = getAmuletBonuses(state);
  const stickers = getStickerStackBonuses(state);
  const robo = getRoboActiveRunBonuses(state);
  const digital = getDigitalDriveBonuses(state);
  const mastery = getMasteryRankSummary(state).bonuses;
  const blueDriveStacks = getActiveBuffStacks(buffs, 'blue_drive_boost', nowSec);
  return Math.round(
    baseCap *
      (1 +
        gearBonus +
        gifted.capacityBonus +
        bq.capacityBonus +
        badge.capacityBonus +
        amulet.capacityBonus +
        stickers.capacityBonus +
        robo.capacityBonus +
        digital.capacityBonus +
        mastery.capacityBonus +
        (blueDriveStacks > 0 ? 0.25 : 0)),
  );
}

export function isBackpackFull(
  state: GameSaveState,
  buffs?: ActiveBuffs,
  nowSec = 0,
): boolean {
  return state.pollen >= getBackpackCapacity(state, buffs, nowSec);
}

export function buyOrEquipBackpack(
  state: GameSaveState,
  backpackId: BackpackId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = BACKPACK_BY_ID[backpackId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedBackpacks.includes(backpackId)) {
    if (state.backpackId === backpackId) {
      return { ok: false, bought: false, state };
    }
    const nextState = { ...state, backpackId };
    const nextCap = getBackpackCapacity(nextState);
    return {
      ok: true,
      bought: false,
      state: {
        ...nextState,
        pollen: Math.min(state.pollen, nextCap),
      },
    };
  }

  if (state.honey < def.cost) {
    return { ok: false, bought: false, state };
  }

  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      backpackId,
      unlockedBackpacks: [...state.unlockedBackpacks, backpackId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function getTool(id: ToolId): ToolDef {
  return TOOL_BY_ID[id] ?? TOOLS[0];
}

export function getCurrentTool(state: GameSaveState): ToolDef {
  return getTool(state.toolId);
}

export function buyOrEquipTool(
  state: GameSaveState,
  toolId: ToolId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = TOOL_BY_ID[toolId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedTools.includes(toolId)) {
    if (state.toolId === toolId) {
      return { ok: false, bought: false, state };
    }
    return {
      ok: true,
      bought: false,
      state: {
        ...state,
        toolId,
      },
    };
  }

  if (state.honey < def.cost) {
    return { ok: false, bought: false, state };
  }

  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      toolId,
      unlockedTools: [...state.unlockedTools, toolId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

function normalizeAngleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

export function isPointInToolZone(
  px: number,
  py: number,
  lookAngle: number,
  tool: ToolDef,
  fx: number,
  fy: number,
): boolean {
  const dx = fx - px;
  const dy = fy - py;
  const distSq = dx * dx + dy * dy;
  const maxR = tool.range;
  if (distSq > maxR * maxR) return false;

  if (tool.shape === 'magnet_circle' || tool.shape === 'pulse_ring' || tool.arcDeg >= 360) {
    return true;
  }

  const dist = Math.sqrt(distSq);
  const cosL = Math.cos(lookAngle);
  const sinL = Math.sin(lookAngle);
  // Локальные координаты относительно взгляда (forward >= 0 — перед героем, side — боковое смещение)
  const forward = dx * cosL + dy * sinL;
  const side = -dx * sinL + dy * cosL;

  if (tool.id === 'rake') {
    // 4 параллельные полосы зубьев граблей с выносом вперёд + ближний захват
    if (dist <= 26) return true;
    if (forward < 10 || forward > maxR) return false;
    const laneSpacing = 34;
    for (let i = -1.5; i <= 1.5; i += 1) {
      if (Math.abs(side - i * laneSpacing) <= 13) return true;
    }
    return false;
  }

  if (tool.id === 'clippers') {
    // Узкие двойные лезвия садовых ножниц
    if (dist <= 24) return true;
    return forward >= 0 && forward <= maxR && Math.abs(side) <= 30 + forward * 0.22;
  }

  if (tool.id === 'honey_dipper') {
    // Круглая чаша черпака, вынесенная вперёд
    if (dist <= 26) return true;
    const bowlCx = cosL * (maxR * 0.48);
    const bowlCy = sinL * (maxR * 0.48);
    const bowlR = maxR * 0.56;
    return Math.hypot(dx - bowlCx, dy - bowlCy) <= bowlR;
  }

  if (tool.id === 'bubble_wand' || tool.id === 'tide_popper') {
    // Направленный поток + расширяющаяся гребневая дуга на конце
    if (dist <= 26) return true;
    const angleDiff = normalizeAngleDiff(Math.atan2(dy, dx), lookAngle);
    const halfArcRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
    if (angleDiff <= halfArcRad * 0.72) return true;
    return dist >= maxR * 0.58 && angleDiff <= halfArcRad * 1.2;
  }

  if (tool.shape === 'scythe_arc') {
    // Широкий серп: тонкий у рукояти, широкий дуговой срез на внешней дуге
    if (dist <= 28) return true;
    const angleDiff = normalizeAngleDiff(Math.atan2(dy, dx), lookAngle);
    const halfArcRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
    return dist >= maxR * 0.34 && angleDiff <= halfArcRad;
  }

  if (tool.shape === 'petal_wave') {
    // 5-лепестковый волновой узор вокруг фронта
    if (dist <= 30) return true;
    const angleDiff = normalizeAngleDiff(Math.atan2(dy, dx), lookAngle);
    const halfArcRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
    if (angleDiff > halfArcRad) return false;
    const lobeScale = 0.72 + 0.28 * Math.abs(Math.cos(angleDiff * 2.5));
    return dist <= maxR * lobeScale;
  }

  if (tool.id === 'gummyballer') {
    // Мармеладный сектор + шаровой удар впереди
    if (dist <= 32) return true;
    const orbCx = cosL * (maxR * 0.62);
    const orbCy = sinL * (maxR * 0.62);
    if (Math.hypot(dx - orbCx, dy - orbCy) <= maxR * 0.45) return true;
    const angleDiff = normalizeAngleDiff(Math.atan2(dy, dx), lookAngle);
    const halfArcRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
    return angleDiff <= halfArcRad;
  }

  if (distSq <= 24 * 24) return true;

  const angleToFlower = Math.atan2(dy, dx);
  const halfArcRad = ((tool.arcDeg * 0.5) * Math.PI) / 180;
  return normalizeAngleDiff(angleToFlower, lookAngle) <= halfArcRad;
}

export function getGatherCoefficient(state: GameSaveState): number {
  const tool = getCurrentTool(state);
  const toolFactor = 1 + (tool.power - TOOLS[0].power) * TOOL_COEFF_PER_POWER;
  const gifted = getGiftedBonuses(state.bees);
  const nectar = getNectarBonuses(state);
  const bq = getBeequipHiveBonuses(state);
  const badge = getBadgeBonuses(state);
  const amulet = getAmuletBonuses(state);
  const stickers = getStickerStackBonuses(state);
  const robo = getRoboActiveRunBonuses(state);
  const digital = getDigitalDriveBonuses(state);
  const mastery = getMasteryRankSummary(state).bonuses;
  const giftedSwarmBonus =
    1 + gifted.swarmUniqueGatherBonus + gifted.pollenBonus + nectar.gatherBonus;
  const gearBonus =
    1 +
    getEquipmentBonuses(state).pollenBonus +
    bq.pollenBonus +
    badge.pollenBonus +
    amulet.pollenBonus +
    stickers.pollenBonus +
    robo.pollenBonus +
    digital.pollenBonus +
    mastery.pollenBonus;
  return Math.round(BASE_GATHER_COEFF * toolFactor * giftedSwarmBonus * gearBonus * 100) / 100;
}

export function computeToolSwingPower(
  toolPower: number,
  gatherCoeff: number,
  fieldPollenMult: number,
): number {
  return toolPower * gatherCoeff * fieldPollenMult * PLAYER_SWING_YIELD_MULT;
}

export function getSprinkler(id: SprinklerId | null): SprinklerDef | null {
  if (!id) return null;
  return SPRINKLER_BY_ID[id] ?? null;
}

export function getCurrentSprinkler(state: GameSaveState): SprinklerDef | null {
  return getSprinkler(state.sprinklerId);
}

export function buyOrEquipSprinkler(
  state: GameSaveState,
  sprinklerId: SprinklerId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = SPRINKLER_BY_ID[sprinklerId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedSprinklers.includes(sprinklerId)) {
    if (state.sprinklerId === sprinklerId) {
      return { ok: false, bought: false, state };
    }
    return {
      ok: true,
      bought: false,
      state: { ...state, sprinklerId },
    };
  }

  if (state.honey < def.cost) {
    return { ok: false, bought: false, state };
  }

  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      sprinklerId,
      unlockedSprinklers: [...state.unlockedSprinklers, sprinklerId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function buyOrEquipMask(
  state: GameSaveState,
  maskId: MaskId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = MASK_BY_ID[maskId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedMasks.includes(maskId)) {
    if (state.maskId === maskId) return { ok: false, bought: false, state };
    return { ok: true, bought: false, state: { ...state, maskId } };
  }

  if (state.honey < def.cost) return { ok: false, bought: false, state };
  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      maskId,
      unlockedMasks: [...state.unlockedMasks, maskId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function buyOrEquipBoots(
  state: GameSaveState,
  bootsId: BootsId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = BOOTS_BY_ID[bootsId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedBoots.includes(bootsId)) {
    if (state.bootsId === bootsId) return { ok: false, bought: false, state };
    return { ok: true, bought: false, state: { ...state, bootsId } };
  }

  if (state.honey < def.cost) return { ok: false, bought: false, state };
  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      bootsId,
      unlockedBoots: [...state.unlockedBoots, bootsId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function buyOrEquipBelt(
  state: GameSaveState,
  beltId: BeltId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = BELT_BY_ID[beltId];
  if (!def) return { ok: false, bought: false, state };

  if (state.unlockedBelts.includes(beltId)) {
    if (state.beltId === beltId) return { ok: false, bought: false, state };
    return { ok: true, bought: false, state: { ...state, beltId } };
  }

  if (state.honey < def.cost) return { ok: false, bought: false, state };
  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      beltId,
      unlockedBelts: [...state.unlockedBelts, beltId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function buyOrEquipGuard(
  state: GameSaveState,
  guardId: GuardId,
): { ok: boolean; bought: boolean; state: GameSaveState } {
  const def = GUARD_BY_ID[guardId];
  if (!def) return { ok: false, bought: false, state };

  const unlockedGuards = state.unlockedGuards ?? [];
  if (unlockedGuards.includes(guardId)) {
    if (state.guardId === guardId) return { ok: false, bought: false, state };
    return { ok: true, bought: false, state: { ...state, guardId } };
  }

  if (state.honey < def.cost) return { ok: false, bought: false, state };
  return {
    ok: true,
    bought: true,
    state: {
      ...state,
      honey: state.honey - def.cost,
      guardId,
      unlockedGuards: [...unlockedGuards, guardId],
      stats: {
        ...state.stats,
        upgradesBought: state.stats.upgradesBought + 1,
      },
    },
  };
}

export function getConvertRatePerSec(
  state: GameSaveState,
  buffs?: ActiveBuffs,
  nowSec = 0,
): number {
  let beeConvertSum = 0;
  for (const b of state.bees) {
    const beeBase =
      BEE_CONVERT_BASE +
      Math.max(0, b.level - 1) * BEE_CONVERT_PER_LEVEL +
      (b.speciesId === 'honey' ? 24 : 0);
    const giftedMult = b.gifted ? 1.5 : 1;
    const mutMult = b.mutation?.kind === 'convert' ? 1 + b.mutation.valuePct / 100 : 1;
    const bqBeeMult = getBeeBeequipMultipliers(state, b.uid).convertMult;
    const tabbyMult = getTabbyLoveMultiplier(b.speciesId, state);
    beeConvertSum += beeBase * giftedMult * mutMult * bqBeeMult * tabbyMult;
  }
  const swarmSynergyBonus = 1 + state.bees.length * BEE_CONVERT_SWARM_BONUS_PER_BEE;
  const gifted = getGiftedBonuses(state.bees);
  const nectar = getNectarBonuses(state);
  const bq = getBeequipHiveBonuses(state);
  const badge = getBadgeBonuses(state);
  const amulet = getAmuletBonuses(state);
  const stickers = getStickerStackBonuses(state);
  const robo = getRoboActiveRunBonuses(state);
  const digital = getDigitalDriveBonuses(state);
  const mastery = getMasteryRankSummary(state).bonuses;
  const giftedHoneyBonus = 1 + gifted.convertRateBonus + nectar.convertBonus;
  const honeyMarkStacks = getActiveBuffStacks(buffs, 'honey_mark', nowSec);
  const seedStacks = getActiveBuffStacks(buffs, 'seed_boost', nowSec);
  const enzymesStacks = getActiveBuffStacks(buffs, 'enzymes_boost', nowSec);
  const festiveStacks = getActiveBuffStacks(buffs, 'festive_blessing', nowSec);
  const smoothieStacks = getActiveBuffStacks(buffs, 'super_smoothie_boost', nowSec);
  const whiteDriveStacks = getActiveBuffStacks(buffs, 'white_drive_boost', nowSec);
  const markRateMult =
    1 +
    honeyMarkStacks * HONEY_MARK_CONVERT_SPEED_PER_STACK * (1 + gifted.markPowerBonus) +
    seedStacks * 0.25 +
    (enzymesStacks > 0 ? 0.25 : 0) +
    (festiveStacks > 0 ? 1.0 : 0) +
    (smoothieStacks > 0 ? 0.4 : 0) +
    (whiteDriveStacks > 0 ? 0.25 : 0);
  const gearConvertMult =
    1 +
    getEquipmentBonuses(state).convertBonus +
    bq.convertBonus +
    badge.convertBonus +
    amulet.convertBonus +
    stickers.convertBonus +
    robo.convertBonus +
    digital.convertBonus +
    mastery.convertBonus;
  const base = (BASE_CONVERT_RATE + beeConvertSum) * swarmSynergyBonus;
  return Math.round(base * markRateMult * giftedHoneyBonus * gearConvertMult);
}

export function getInstantConversionRatio(
  state: GameSaveState,
  color: PollenColor,
  buffs?: ActiveBuffs,
  nowSec = 0,
  fieldId?: FieldId,
  nowMs = Date.now(),
): number {
  const gifted = getGiftedBonuses(state.bees);
  const amulet = getAmuletBonuses(state);
  const stickers = getStickerStackBonuses(state);
  const digital = getDigitalDriveBonuses(state);
  const windBonus = fieldId ? getFieldWindBonus(state, fieldId, nowMs).instantConvertBonus : 0;
  const festiveStacks = getActiveBuffStacks(buffs, 'festive_blessing', nowSec);
  const colorBonus =
    color === 'white'
      ? gifted.whiteInstantConvertBonus
      : color === 'blue'
        ? gifted.blueInstantConvertBonus
        : gifted.redInstantConvertBonus;
  return Math.min(
    0.75,
    gifted.instantConvertBonus +
      colorBonus +
      amulet.instantConvertRatio +
      stickers.instantConvertRatio +
      digital.instantConvertRatio +
      windBonus +
      (festiveStacks > 0 ? 0.15 : 0),
  );
}

export function getPlayerStatSummary(
  state: GameSaveState,
  buffs?: ActiveBuffs,
  nowSec = 0,
  fieldId?: FieldId | null,
  nowMs = Date.now(),
): PlayerStatSummary {
  const totalDefHp = getTotalDefenseAndHpBonuses(state);
  const gifted = getGiftedBonuses(state.bees);
  const hasteStacks = getActiveBuffStacks(buffs, 'haste', nowSec);
  const oilStacks = getActiveBuffStacks(buffs, 'oil_boost', nowSec);
  const smoothieStacks = getActiveBuffStacks(buffs, 'super_smoothie_boost', nowSec);
  const glitchedDriveStacks = getActiveBuffStacks(buffs, 'glitched_drive_boost', nowSec);
  const speedMult =
    (1 + getTotalSpeedBonus(state)) *
    (1 +
      hasteStacks * HASTE_PLAYER_SPEED_PER_STACK +
      (oilStacks > 0 ? 0.2 : 0) +
      (smoothieStacks > 0 ? 0.15 : 0) +
      (glitchedDriveStacks > 0 ? 0.2 : 0)) *
    (1 + gifted.playerSpeedBonus);
  const crit = getCritStats(buffs, state.bees, nowSec, state);
  return {
    capacity: getBackpackCapacity(state),
    convertRatePerSec: getConvertRatePerSec(state, buffs, nowSec),
    gatherCoeff: getGatherCoefficient(state),
    whiteMult: getColorPollenBuffMultiplier(buffs, 'white', nowSec, state, fieldId, nowMs),
    blueMult: getColorPollenBuffMultiplier(buffs, 'blue', nowSec, state, fieldId, nowMs),
    redMult: getColorPollenBuffMultiplier(buffs, 'red', nowSec, state, fieldId, nowMs),
    speedMult,
    attackMult: getSwarmAttackMultiplier(buffs, state.bees, nowSec, state),
    defenseRatio: totalDefHp.defenseBonus,
    maxHp: 100 + totalDefHp.maxHpBonus,
    critChance: crit.critChance,
    critMultiplier: crit.critMultiplier,
  };
}

export function getConversionMultiplier(
  state: GameSaveState,
  buffs?: ActiveBuffs,
  nowSec = 0,
): number {
  const activeSynergies = getActiveSynergies(state.bees);
  const gifted = getGiftedBonuses(state.bees);
  const goldenAlchemyBonus = activeSynergies.some((s) => s.id === 'golden_alchemy')
    ? 1.2
    : 1.0;
  const crimsonCobaltBonus = activeSynergies.some((s) => s.id === 'crimson_cobalt')
    ? 1.15
    : 1.0;
  const honeyMarkStacks = getActiveBuffStacks(buffs, 'honey_mark', nowSec);
  const gumdropsStacks = getActiveBuffStacks(buffs, 'gumdrops_boost', nowSec);
  const buffMult =
    (1 + honeyMarkStacks * HONEY_MARK_HONEY_BONUS_PER_STACK * (1 + gifted.markPowerBonus)) *
    (gumdropsStacks > 0 ? 1.2 : 1.0);
  return goldenAlchemyBonus * crimsonCobaltBonus * buffMult * (1 + gifted.honeyPerPollenBonus);
}

export function addPollen(
  state: GameSaveState,
  rawPollen: number,
  color: PollenColor = 'white',
  buffs?: ActiveBuffs,
  nowSec = 0,
): { state: GameSaveState; added: number; overflow: number; isFull: boolean } {
  const capacity = getBackpackCapacity(state, buffs, nowSec);
  const cleanRaw = Math.max(0, rawPollen);
  const spaceLeft = Math.max(0, capacity - state.pollen);
  if (cleanRaw <= 0 || spaceLeft <= 0) {
    return {
      state,
      added: 0,
      overflow: cleanRaw,
      isFull: state.pollen >= capacity,
    };
  }
  const added = Math.min(cleanRaw, spaceLeft);
  const nextPollen = Math.min(capacity, state.pollen + added);
  const overflow = Math.max(0, cleanRaw - added);
  const prevColors = state.stats.pollenByColor ?? { white: 0, blue: 0, red: 0 };
  return {
    state: {
      ...state,
      pollen: nextPollen,
      stats: {
        ...state.stats,
        totalPollen: state.stats.totalPollen + added,
        pollenByColor: {
          ...prevColors,
          [color]: prevColors[color] + added,
        },
      },
    },
    added,
    overflow,
    isFull: nextPollen >= capacity - 0.01,
  };
}

export function addColoredPollenBatch(
  state: GameSaveState,
  batch: Partial<PollenByColor>,
  buffs?: ActiveBuffs,
  nowSec = 0,
): {
  state: GameSaveState;
  added: number;
  addedByColor: PollenByColor;
  isFull: boolean;
} {
  const w = Math.max(0, batch.white ?? 0);
  const b = Math.max(0, batch.blue ?? 0);
  const r = Math.max(0, batch.red ?? 0);
  const rawTotal = w + b + r;
  const capacity = getBackpackCapacity(state, buffs, nowSec);
  const spaceLeft = Math.max(0, capacity - state.pollen);

  if (rawTotal <= 0 || spaceLeft <= 0) {
    return {
      state,
      added: 0,
      addedByColor: { white: 0, blue: 0, red: 0 },
      isFull: state.pollen >= capacity,
    };
  }

  const ratio = Math.min(1, spaceLeft / rawTotal);
  const addW = w * ratio;
  const addB = b * ratio;
  const addR = r * ratio;
  const added = addW + addB + addR;
  const nextPollen = Math.min(capacity, state.pollen + added);
  const prevColors = state.stats.pollenByColor ?? { white: 0, blue: 0, red: 0 };

  return {
    state: {
      ...state,
      pollen: nextPollen,
      stats: {
        ...state.stats,
        totalPollen: state.stats.totalPollen + added,
        pollenByColor: {
          white: prevColors.white + addW,
          blue: prevColors.blue + addB,
          red: prevColors.red + addR,
        },
      },
    },
    added,
    addedByColor: { white: addW, blue: addB, red: addR },
    isFull: nextPollen >= capacity - 0.01,
  };
}

export function addDirectHoney(
  state: GameSaveState,
  rawHoney: number,
): GameSaveState {
  const gained = Math.max(0, Math.round(rawHoney));
  if (gained <= 0) return state;
  return {
    ...state,
    honey: state.honey + gained,
    stats: {
      ...state.stats,
      totalHoney: state.stats.totalHoney + gained,
      runHoney: (state.stats.runHoney ?? 0) + gained,
    },
  };
}

export function convertPollenAmount(
  state: GameSaveState,
  pollenToConvert: number,
  buffs?: ActiveBuffs,
  nowSec = 0,
): { state: GameSaveState; honeyGained: number; pollenUsed: number } {
  const usable = Math.min(state.pollen, Math.max(0, pollenToConvert));
  if (usable <= 0) {
    return { state, honeyGained: 0, pollenUsed: 0 };
  }
  const mult = getConversionMultiplier(state, buffs, nowSec);
  const honeyGained = Math.max(1, Math.round(usable * mult));
  const remainingPollen = Math.max(0, state.pollen - usable);
  const nextState: GameSaveState = {
    ...state,
    pollen: remainingPollen < 0.05 ? 0 : remainingPollen,
    honey: state.honey + honeyGained,
    stats: {
      ...state.stats,
      totalHoney: state.stats.totalHoney + honeyGained,
      runHoney: (state.stats.runHoney ?? 0) + honeyGained,
      convertedHoney: (state.stats.convertedHoney ?? 0) + honeyGained,
    },
  };
  return {
    state: nextState,
    honeyGained,
    pollenUsed: usable,
  };
}

export function getTabBadgeCounts(state: GameSaveState): TabBadgeCounts {
  const canBuySlot =
    state.hiveSlots < MAX_HIVE_SLOTS && state.honey >= getHiveSlotCost(state.hiveSlots);
  const hasFreeEgg = Object.values(state.eggInventory ?? {}).some((v) => (v ?? 0) > 0);
  const canHatchInEmptySlot =
    state.bees.length < state.hiveSlots &&
    (hasFreeEgg || EGGS.some((e) => state.honey >= getEggPrice(state, e.id)));
  const canFeedBee =
    state.treats > 0 && state.bees.some((b) => b.level < MAX_BEE_LEVEL);

  const affordableTools = TOOLS.filter(
    (t) => !state.unlockedTools.includes(t.id) && state.honey >= t.cost,
  ).length;
  const affordableBackpacks = BACKPACKS.filter(
    (b) => !state.unlockedBackpacks.includes(b.id) && state.honey >= b.cost,
  ).length;
  const affordableSprinklers = SPRINKLERS.filter(
    (sp) => !state.unlockedSprinklers.includes(sp.id) && state.honey >= sp.cost,
  ).length;
  const affordableGear =
    MASKS.filter((m) => !state.unlockedMasks.includes(m.id) && state.honey >= m.cost).length +
    BOOTS.filter((b) => !state.unlockedBoots.includes(b.id) && state.honey >= b.cost).length +
    BELTS.filter((b) => !state.unlockedBelts.includes(b.id) && state.honey >= b.cost).length +
    GUARDS.filter((g) => !(state.unlockedGuards ?? []).includes(g.id) && state.honey >= g.cost)
      .length;
  const readyPlanters = (state.planters ?? []).filter(
    (p) => p.durationSec > 0 && p.progressSec >= p.durationSec,
  ).length;
  const readyBlender = isBlenderReady(state.blenderQueue) ? 1 : 0;

  const newLocations = getUnlockedFields(state).filter(
    (f) => !state.seenFields.includes(f.id),
  ).length;

  const claimableBadges = getClaimableBadgesCount(state);
  const claimableMilestones = getClaimableMetaMilestonesCount(state);
  const fullWithConverter =
    isBackpackFull(state) && getItemCount(state, 'micro_converter') > 0 ? 1 : 0;

  return {
    swarm: (canHatchInEmptySlot ? 1 : 0) + (canBuySlot ? 1 : 0) + (canFeedBee ? 1 : 0),
    shop:
      affordableTools +
      affordableBackpacks +
      affordableSprinklers +
      affordableGear +
      readyPlanters +
      readyBlender,
    inventory: fullWithConverter,
    map: newLocations,
    ranks: claimableBadges + claimableMilestones,
    newLocations,
  };
}
