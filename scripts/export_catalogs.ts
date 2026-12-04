/**
 * Exports all static game catalog data from `src/game/catalog/*` and `ROAD_SEGMENTS`
 * from `src/game/render/world.ts` into deterministic JSON files under `core/data/catalog/`.
 *
 * Run with: npx tsx scripts/export_catalogs.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import * as amuletsMod from '../src/game/catalog/amulets';
import * as badgesMod from '../src/game/catalog/badges';
import * as beequipsMod from '../src/game/catalog/beequips';
import * as beesMod from '../src/game/catalog/bees';
import * as constantsMod from '../src/game/catalog/constants';
import * as entitiesMod from '../src/game/catalog/entities';
import * as equipmentMod from '../src/game/catalog/equipment';
import * as eventsMod from '../src/game/catalog/events';
import * as metaMod from '../src/game/catalog/meta';
import * as plantersMod from '../src/game/catalog/planters';
import * as roboMod from '../src/game/catalog/robo';
import * as stickersMod from '../src/game/catalog/stickers';
import * as windShrineMod from '../src/game/catalog/windShrine';
import * as worldMod from '../src/game/catalog/world';
import { ROAD_SEGMENTS } from '../src/game/render/world';

interface ModuleExportSpec {
  fileName: string;
  namespace: Record<string, unknown>;
  /** Canonical keys to export directly. */
  includeKeys: readonly string[];
  /** Derived lookup maps / filtered views intentionally omitted from JSON. */
  omitDerivedKeys: readonly string[];
  /** Pure functions inside catalog modules ported directly in Rust (`CAT-RUST`). */
  omitFunctionKeys: readonly string[];
}

const MODULE_SPECS: readonly ModuleExportSpec[] = [
  {
    fileName: 'constants.json',
    namespace: constantsMod,
    includeKeys: [
      'INITIAL_HIVE_SLOTS',
      'MAX_HIVE_SLOTS',
      'MAX_BEE_LEVEL',
      'TREAT_COST_HONEY',
      'TREAT_XP_VALUE',
      'STAR_TREAT_COST_HONEY',
      'PLAYER_BASE_SPEED',
      'PLAYER_CLICK_SPEED_MULT',
      'PLAYER_SWING_YIELD_MULT',
      'BEE_BASE_SPEED',
      'BEE_CONVERT_SPEED_MULT',
      'BEE_BASE_ATTACK_COOLDOWN',
      'TREAT_PACKS',
      'WORLD_HALF_SIZE',
      'HIVE_PLAZA',
      'BLENDER_STATION_POS',
      'POLLEN_COLOR_META',
      'FIELD_GATES',
      'POLLEN_COLOR_BOOST_PER_STACK',
      'POLLEN_BERRY_BONUS',
      'POLLEN_EXTRACT_BONUS',
      'POLLEN_TROPICAL_WHITE_BONUS',
      'POLLEN_GLUE_WHITE_BONUS',
      'POLLEN_COLOR_DRIVE_BONUS',
      'POLLEN_MARK_PER_STACK',
      'POLLEN_SEED_BOOST_BONUS',
      'INSPIRE_POLLEN_MULT',
      'INSPIRE_POLLEN_BONUS',
      'POLLEN_OIL_BONUS',
      'POLLEN_ENZYMES_BONUS',
      'POLLEN_GLUE_GLOBAL_BONUS',
      'POLLEN_CLOUD_BONUS',
      'POLLEN_SUPER_SMOOTHIE_BONUS',
      'POLLEN_GLITCHED_DRIVE_BONUS',
      'FIELD_BOOST_DEFAULT_MULT',
      'POLLEN_COLOR_CATEGORY_CAP',
      'POLLEN_MARKS_CATEGORY_CAP',
      'POLLEN_FIELD_CATEGORY_CAP',
      'POLLEN_BUFF_SOFT_CAP',
      'POLLEN_BUFF_OVERALL_CAP',
      'HASTE_PLAYER_SPEED_PER_STACK',
      'HASTE_PLAYER_SWING_PER_STACK',
      'HASTE_BEE_BONUS_PER_STACK',
      'HASTE_MAX_STACKS',
      'HASTE_DURATION_SEC',
      'FOCUS_CRIT_CHANCE_PER_STACK',
      'CRIT_CHANCE_CAP',
      'MELODY_CRIT_POWER_BONUS',
      'HONEY_MARK_CONVERT_SPEED_PER_STACK',
      'HONEY_MARK_HONEY_BONUS_PER_STACK',
      'INSPIRE_DURATION_SEC',
      'INSPIRE_MAX_STACKS',
      'INSPIRE_MAX_DURATION_SEC',
      'BASE_GATHER_COEFF',
      'TOOL_COEFF_PER_POWER',
      'BASE_CONVERT_RATE',
      'BEE_CONVERT_BASE',
      'BEE_CONVERT_PER_LEVEL',
      'BEE_CONVERT_SWARM_BONUS_PER_BEE',
      'HIVE_SLOT_BASE_COST',
      'HIVE_SLOT_COST_SCALE',
    ],
    omitDerivedKeys: [],
    omitFunctionKeys: [],
  },
  {
    fileName: 'bees.json',
    namespace: beesMod,
    includeKeys: [
      'TOKEN_META',
      'EGGS',
      'BEE_SPECIES_LIST',
      'MAX_TABBY_LOVE_STACKS',
      'EVENT_BEE_OFFERS',
      'SWARM_SYNERGIES',
      'BUFF_META',
    ],
    omitDerivedKeys: [
      'EGG_BY_ID',
      'BEE_SPECIES',
      'REGULAR_BEE_SPECIES_LIST',
      'EVENT_BEE_SPECIES_LIST',
      'EVENT_BEE_OFFER_BY_ID',
    ],
    omitFunctionKeys: [],
  },
  {
    fileName: 'equipment.json',
    namespace: equipmentMod,
    includeKeys: [
      'BACKPACKS',
      'TOOLS',
      'SPRINKLERS',
      'HOTBAR_ITEMS',
      'CONSUMABLE_ITEMS',
      'DEFAULT_HOTBAR_SLOTS',
      'HOTBAR_ASSIGNABLE_ITEMS',
      'UNIFIED_ITEM_DEFS',
      'MASKS',
      'BOOTS',
      'BELTS',
      'GUARDS',
      'EQUIPMENT_SETS',
    ],
    omitDerivedKeys: [
      'BACKPACK_BY_ID',
      'TOOL_BY_ID',
      'SPRINKLER_BY_ID',
      'MASK_BY_ID',
      'BOOTS_BY_ID',
      'BELT_BY_ID',
      'GUARD_BY_ID',
      'EQUIPMENT_SET_BY_ID',
    ],
    omitFunctionKeys: [],
  },
  {
    fileName: 'world.json',
    namespace: worldMod,
    includeKeys: ['FIELDS', 'MOUNTAIN_ZONE_TIERS'],
    omitDerivedKeys: ['FIELD_BY_ID'],
    omitFunctionKeys: [],
  },
  {
    fileName: 'entities.json',
    namespace: entitiesMod,
    includeKeys: ['MOBS', 'FIELD_MOB_SPAWNS', 'BOSSES'],
    omitDerivedKeys: ['BOSS_BY_ID'],
    omitFunctionKeys: [],
  },
  {
    fileName: 'planters.json',
    namespace: plantersMod,
    includeKeys: [
      'MAX_ACTIVE_PLANTERS',
      'NECTAR_CAP_SEC',
      'NECTAR_DECAY_PER_SEC',
      'NECTARS',
      'FIELD_NECTAR_MAP',
      'PLANTERS',
      'BLENDER_RECIPES',
    ],
    omitDerivedKeys: ['NECTAR_BY_ID', 'PLANTER_BY_ID', 'BLENDER_RECIPE_BY_ID'],
    omitFunctionKeys: [],
  },
  {
    fileName: 'events.json',
    namespace: eventsMod,
    includeKeys: [
      'BEE_MUTATION_KINDS',
      'BEE_MUTATION_META',
      'JELLY_TRANSFORM_CONFIG',
      'NEONBERRY_RAD_XP',
      'BITTERBERRY_XP',
      'BITTERBERRY_MUTATION_CHANCE',
      'BITTERBERRY_RAD_MUTATION_CHANCE',
      'SPECIAL_SHOP_ITEMS',
      'SPROUT_SPAWN_INTERVAL_SEC',
      'SPROUT_LIFETIME_SEC',
      'SPROUT_TIERS',
      'HONEYSTORM_REQUIRED_BEES',
      'HONEYSTORM_COOLDOWN_SEC',
      'HONEYSTORM_DURATION_SEC',
      'HONEYSTORM_DROP_INTERVAL_SEC',
      'STICK_BUG_REQUIRED_BEES',
      'STICK_BUG_COOLDOWN_SEC',
      'STICK_BUG_DURATION_SEC',
      'STICK_BUG_BASE_HP',
      'STICK_BUG_RELOCATE_INTERVAL_SEC',
      'METEOR_SHOWER_REQUIRED_BEES',
      'METEOR_SHOWER_COOLDOWN_SEC',
      'METEOR_SHOWER_DURATION_SEC',
      'METEOR_DROP_INTERVAL_SEC',
      'GUMDROP_RAIN_REQUIRED_BEES',
      'GUMDROP_RAIN_COOLDOWN_SEC',
      'GUMDROP_RAIN_DURATION_SEC',
      'GUMDROP_DROP_INTERVAL_SEC',
      'MONDO_CHICK_SCHEDULER_SEC',
      'MEMORY_MATCH_TIERS',
      'ANT_CHALLENGE_REQUIRED_BEES',
      'ANT_CHALLENGE_DURATION_SEC',
      'ANT_PASS_FREE_COOLDOWN_SEC',
      'ANT_PASS_TICKET_COST',
      'ANT_PASS_HONEY_COST',
      'ANT_MOB_VARIANTS',
    ],
    omitDerivedKeys: [
      'SPECIAL_SHOP_BY_ID',
      'SPROUT_TIER_BY_ID',
      'MEMORY_MATCH_BY_ID',
      'ANT_MOB_BY_KIND',
    ],
    omitFunctionKeys: [],
  },
  {
    fileName: 'beequips.json',
    namespace: beequipsMod,
    includeKeys: [
      'MAX_BEEQUIP_LEVEL',
      'BEEQUIP_WAX_LEVEL_SCALE',
      'MAX_BEEQUIP_STORAGE',
      'BEEQUIP_ROLL_POOL',
      'BEEQUIP_STAT_LABEL',
      'BEEQUIPS',
      'WAX_SHOP_OFFERS',
    ],
    omitDerivedKeys: ['BEEQUIP_BY_ID', 'WAX_OFFER_BY_ID'],
    omitFunctionKeys: [],
  },
  {
    fileName: 'badges.json',
    namespace: badgesMod,
    includeKeys: ['BADGE_TIER_NAMES', 'BADGES'],
    omitDerivedKeys: ['BADGE_BY_ID'],
    omitFunctionKeys: [],
  },
  {
    fileName: 'amulets.json',
    namespace: amuletsMod,
    includeKeys: [
      'AMULET_META',
      'AMULET_KINDS',
      'STAR_AMULET_TIERS',
      'MOON_AMULET_CHARM_COST',
      'MOON_AMULET_MAX_SCALE_ROLLS',
      'KING_BEETLE_AMULET_TIERS',
      'STICK_BUG_AMULET_TIERS',
      'COG_AMULET_TIERS',
      'ANT_AMULET_TIERS',
      'SHELL_AMULET_TIERS',
    ],
    omitDerivedKeys: [],
    omitFunctionKeys: ['getMoonAmuletHoneyCost'],
  },
  {
    fileName: 'robo.json',
    namespace: roboMod,
    includeKeys: [
      'ROBO_REQUIRED_BEES',
      'ROBO_MAX_ROUNDS',
      'ROBO_PASS_COOLDOWN_SEC',
      'ROBO_PASS_TICKET_COST',
      'ROBO_PASS_HONEY_COST',
      'ROBO_REROLL_BASE_COGS',
      'DIGITAL_BEE_UNLOCK_REQUIREMENT',
      'DIGITAL_BEE_MAX_DRIVES_PER_COLOR',
      'ROBO_DRIVE_OFFERS',
      'ROBO_ARENA_FIELDS',
      'ROBO_MOBS',
      'ROBO_UPGRADES',
    ],
    omitDerivedKeys: ['ROBO_UPGRADE_BY_ID'],
    omitFunctionKeys: [],
  },
  {
    fileName: 'stickers.json',
    namespace: stickersMod,
    includeKeys: ['STICKERS', 'STICKER_TICKET_COST_BY_RARITY'],
    omitDerivedKeys: ['STICKER_BY_ID'],
    omitFunctionKeys: ['getStickerTicketPrice'],
  },
  {
    fileName: 'windShrine.json',
    namespace: windShrineMod,
    includeKeys: [
      'WIND_SHRINE_POS',
      'WIND_SHRINE_REQUIRED_BEES',
      'WIND_SHRINE_COOLDOWN_SEC',
      'FIELD_WIND_DURATION_SEC',
      'FIELD_WIND_MAX_STACKS',
      'FIELD_WIND_POLLEN_PER_STACK',
      'FIELD_WIND_INSTANT_PER_STACK',
      'WINDY_TAMING_GUARANTEED_FAVOR',
      'WINDY_TAMING_GUARANTEED_VIALS',
      'SHRINE_OFFERINGS',
      'WIND_SHRINE_FAVOR_TITLES',
      'WIND_SHRINE_SPIRIT_QUOTES',
    ],
    omitDerivedKeys: ['SHRINE_OFFERING_BY_ID'],
    omitFunctionKeys: [],
  },
  {
    fileName: 'meta.json',
    namespace: metaMod,
    includeKeys: ['MASTERY_RANKS', 'META_MILESTONES'],
    omitDerivedKeys: ['META_MILESTONE_BY_ID'],
    omitFunctionKeys: [],
  },
];

function assertValidJsonValue(value: unknown, trail: string): void {
  if (value === null) return;
  const kind = typeof value;
  if (kind === 'boolean' || kind === 'string') return;
  if (kind === 'number') {
    if (!Number.isFinite(value as number)) {
      throw new Error(`Non-finite number at ${trail}: ${String(value)}`);
    }
    return;
  }
  if (kind === 'undefined' || kind === 'function' || kind === 'symbol' || kind === 'bigint') {
    throw new Error(`Unsupported JSON value (${kind}) at ${trail}`);
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      assertValidJsonValue(value[i], `${trail}[${i}]`);
    }
    return;
  }
  if (value instanceof Set || value instanceof Map || value instanceof RegExp) {
    throw new Error(`Unsupported built-in collection at ${trail}`);
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    const child = obj[key];
    // Optional fields explicitly undefined in TS are omitted cleanly by JSON.stringify,
    // so only reject undefined if it's inside an array.
    if (child !== undefined) {
      assertValidJsonValue(child, `${trail}.${key}`);
    }
  }
}

export function exportCatalogs(outDir = path.resolve(process.cwd(), 'core/data/catalog')): {
  files: Array<{ fileName: string; keys: string[]; bytes: number }>;
  omittedDerivedKeys: string[];
  omittedFunctionKeys: string[];
} {
  fs.mkdirSync(outDir, { recursive: true });

  const files: Array<{ fileName: string; keys: string[]; bytes: number }> = [];
  const omittedDerivedKeys: string[] = [];
  const omittedFunctionKeys: string[] = [];

  for (const spec of MODULE_SPECS) {
    const actualExports = Object.keys(spec.namespace).filter((k) => k !== 'default' && k !== '__esModule');
    const accounted = new Set([
      ...spec.includeKeys,
      ...spec.omitDerivedKeys,
      ...spec.omitFunctionKeys,
    ]);

    for (const key of actualExports) {
      if (!accounted.has(key)) {
        throw new Error(
          `Unaccounted export "${key}" in ${spec.fileName}. Add it to includeKeys, omitDerivedKeys, or omitFunctionKeys.`,
        );
      }
    }

    const payload: Record<string, unknown> = {};
    for (const key of spec.includeKeys) {
      if (!(key in spec.namespace)) {
        throw new Error(`Missing expected export "${key}" for ${spec.fileName}`);
      }
      const val = spec.namespace[key];
      if (typeof val === 'function') {
        throw new Error(`Unexpected function "${key}" in includeKeys for ${spec.fileName}`);
      }
      assertValidJsonValue(val, `${spec.fileName}:${key}`);
      payload[key] = val;
    }

    for (const key of spec.omitDerivedKeys) {
      if (!(key in spec.namespace)) {
        throw new Error(`Missing omitted derived export "${key}" in ${spec.fileName}`);
      }
      omittedDerivedKeys.push(`${spec.fileName}:${key}`);
    }

    for (const key of spec.omitFunctionKeys) {
      if (typeof spec.namespace[key] !== 'function') {
        throw new Error(`Expected function "${key}" in ${spec.fileName}`);
      }
      omittedFunctionKeys.push(`${spec.fileName}:${key}`);
    }

    const jsonText = `${JSON.stringify(payload, null, 2)}\n`;
    const outPath = path.join(outDir, spec.fileName);
    fs.writeFileSync(outPath, jsonText, 'utf8');
    files.push({
      fileName: spec.fileName,
      keys: [...spec.includeKeys],
      bytes: Buffer.byteLength(jsonText, 'utf8'),
    });
  }

  // Export road geometry needed by E1 world bounds invariant tests
  assertValidJsonValue(ROAD_SEGMENTS, 'road_segments.json:ROAD_SEGMENTS');
  const roadJson = `${JSON.stringify({ ROAD_SEGMENTS }, null, 2)}\n`;
  fs.writeFileSync(path.join(outDir, 'road_segments.json'), roadJson, 'utf8');
  files.push({
    fileName: 'road_segments.json',
    keys: ['ROAD_SEGMENTS'],
    bytes: Buffer.byteLength(roadJson, 'utf8'),
  });

  const manifest = {
    schemaVersion: 1,
    files,
    omittedDerivedKeys,
    omittedFunctionKeys,
  };
  const manifestJson = `${JSON.stringify(manifest, null, 2)}\n`;
  fs.writeFileSync(path.join(outDir, 'manifest.json'), manifestJson, 'utf8');

  return { files, omittedDerivedKeys, omittedFunctionKeys };
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(import.meta.filename);

if (isDirectRun) {
  const result = exportCatalogs();
  const totalBytes = result.files.reduce((sum, f) => sum + f.bytes, 0);
  console.log(
    `Exported ${result.files.length} catalog JSON files (${totalBytes} bytes) to core/data/catalog/`,
  );
}
