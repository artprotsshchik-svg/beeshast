//! Загрузчик JSON-каталогов (`core/data/catalog/*.json`), производные индексы
//! и чистые функции каталогов (`get_sticker_ticket_price`, `get_moon_amulet_honey_cost`).

use std::collections::BTreeMap;
use std::sync::OnceLock;

use crate::error::{CoreError, CoreResult};
use crate::types::{
    AntMobVariantDef, AntMobVariantKind, BackpackDef, BackpackId, BadgeDef, BadgeId, BeeSpecies,
    BeeSpeciesId, BeequipDef, BeequipId, BeltDef, BeltId, BlenderRecipeDef, BlenderRecipeId,
    BootsDef, BootsId, BossDef, BossKind, EggDef, EggId, EquipmentSetDef, EquipmentSetId,
    EventBeeOfferDef, FieldDef, FieldId, GuardDef, GuardId, ItemId, MaskDef, MaskId,
    MemoryMatchTierDef, MemoryMatchTierId, MetaMilestoneDef, MetaMilestoneId, NectarDef,
    NectarKind, PlanterDef, PlanterId, RarityTier, RoboUpgradeDef, RoboUpgradeId, ShrineOfferingDef,
    SpecialShopItemDef, SprinklerDef, SprinklerId, SproutTierDef, SproutTierId, StickerDef,
    StickerId, ToolDef, ToolId, WaxItemId, WaxShopOfferDef,
};

use super::models::{
    AmuletsCatalog, BadgesCatalog, BeequipsCatalog, BeesCatalog, ConstantsCatalog, EntitiesCatalog,
    EquipmentCatalog, EventsCatalog, MetaCatalog, PlantersCatalog, RoadSegment,
    RoadSegmentsCatalog, RoboCatalog, StickersCatalog, WindShrineCatalog, WorldCatalog,
};

const CONSTANTS_JSON: &str = include_str!("../../data/catalog/constants.json");
const BEES_JSON: &str = include_str!("../../data/catalog/bees.json");
const EQUIPMENT_JSON: &str = include_str!("../../data/catalog/equipment.json");
const WORLD_JSON: &str = include_str!("../../data/catalog/world.json");
const ENTITIES_JSON: &str = include_str!("../../data/catalog/entities.json");
const PLANTERS_JSON: &str = include_str!("../../data/catalog/planters.json");
const EVENTS_JSON: &str = include_str!("../../data/catalog/events.json");
const BEEQUIPS_JSON: &str = include_str!("../../data/catalog/beequips.json");
const BADGES_JSON: &str = include_str!("../../data/catalog/badges.json");
const AMULETS_JSON: &str = include_str!("../../data/catalog/amulets.json");
const ROBO_JSON: &str = include_str!("../../data/catalog/robo.json");
const STICKERS_JSON: &str = include_str!("../../data/catalog/stickers.json");
const WIND_SHRINE_JSON: &str = include_str!("../../data/catalog/windShrine.json");
const ROAD_SEGMENTS_JSON: &str = include_str!("../../data/catalog/road_segments.json");
const META_JSON: &str = include_str!("../../data/catalog/meta.json");

fn parse_json<T: serde::de::DeserializeOwned>(
    file: &'static str,
    raw: &'static str,
) -> CoreResult<T> {
    serde_json::from_str(raw).map_err(|source| CoreError::CatalogDeserialize { file, source })
}

#[derive(Debug, Clone, PartialEq)]
pub struct GameCatalog {
    pub constants: ConstantsCatalog,
    pub bees: BeesCatalog,
    pub equipment: EquipmentCatalog,
    pub world: WorldCatalog,
    pub entities: EntitiesCatalog,
    pub planters: PlantersCatalog,
    pub events: EventsCatalog,
    pub beequips: BeequipsCatalog,
    pub badges: BadgesCatalog,
    pub amulets: AmuletsCatalog,
    pub robo: RoboCatalog,
    pub stickers: StickersCatalog,
    pub wind_shrine: WindShrineCatalog,
    pub road_segments: Vec<RoadSegment>,
    pub meta: MetaCatalog,

    // Производные индексы и выборки (построены из канонических списков)
    pub bee_species: BTreeMap<BeeSpeciesId, BeeSpecies>,
    pub regular_bee_species_list: Vec<BeeSpecies>,
    pub event_bee_species_list: Vec<BeeSpecies>,
    pub egg_by_id: BTreeMap<EggId, EggDef>,
    pub event_bee_offer_by_id: BTreeMap<BeeSpeciesId, EventBeeOfferDef>,

    pub backpack_by_id: BTreeMap<BackpackId, BackpackDef>,
    pub tool_by_id: BTreeMap<ToolId, ToolDef>,
    pub sprinkler_by_id: BTreeMap<SprinklerId, SprinklerDef>,
    pub mask_by_id: BTreeMap<MaskId, MaskDef>,
    pub boots_by_id: BTreeMap<BootsId, BootsDef>,
    pub belt_by_id: BTreeMap<BeltId, BeltDef>,
    pub guard_by_id: BTreeMap<GuardId, GuardDef>,
    pub equipment_set_by_id: BTreeMap<EquipmentSetId, EquipmentSetDef>,

    pub field_by_id: BTreeMap<FieldId, FieldDef>,
    pub boss_by_id: BTreeMap<BossKind, BossDef>,

    pub nectar_by_id: BTreeMap<NectarKind, NectarDef>,
    pub planter_by_id: BTreeMap<PlanterId, PlanterDef>,
    pub blender_recipe_by_id: BTreeMap<BlenderRecipeId, BlenderRecipeDef>,

    pub special_shop_by_id: BTreeMap<ItemId, SpecialShopItemDef>,
    pub sprout_tier_by_id: BTreeMap<SproutTierId, SproutTierDef>,
    pub memory_match_by_id: BTreeMap<MemoryMatchTierId, MemoryMatchTierDef>,
    pub ant_mob_by_kind: BTreeMap<AntMobVariantKind, AntMobVariantDef>,

    pub beequip_by_id: BTreeMap<BeequipId, BeequipDef>,
    pub wax_offer_by_id: BTreeMap<WaxItemId, WaxShopOfferDef>,
    pub badge_by_id: BTreeMap<BadgeId, BadgeDef>,
    pub robo_upgrade_by_id: BTreeMap<RoboUpgradeId, RoboUpgradeDef>,
    pub sticker_by_id: BTreeMap<StickerId, StickerDef>,
    pub shrine_offering_by_id: BTreeMap<ItemId, ShrineOfferingDef>,
    pub meta_milestone_by_id: BTreeMap<MetaMilestoneId, MetaMilestoneDef>,
}

impl GameCatalog {
    pub fn load_embedded() -> CoreResult<Self> {
        let constants: ConstantsCatalog = parse_json("constants.json", CONSTANTS_JSON)?;
        let bees: BeesCatalog = parse_json("bees.json", BEES_JSON)?;
        let equipment: EquipmentCatalog = parse_json("equipment.json", EQUIPMENT_JSON)?;
        let world: WorldCatalog = parse_json("world.json", WORLD_JSON)?;
        let entities: EntitiesCatalog = parse_json("entities.json", ENTITIES_JSON)?;
        let planters: PlantersCatalog = parse_json("planters.json", PLANTERS_JSON)?;
        let events: EventsCatalog = parse_json("events.json", EVENTS_JSON)?;
        let beequips: BeequipsCatalog = parse_json("beequips.json", BEEQUIPS_JSON)?;
        let badges: BadgesCatalog = parse_json("badges.json", BADGES_JSON)?;
        let amulets: AmuletsCatalog = parse_json("amulets.json", AMULETS_JSON)?;
        let robo: RoboCatalog = parse_json("robo.json", ROBO_JSON)?;
        let stickers: StickersCatalog = parse_json("stickers.json", STICKERS_JSON)?;
        let wind_shrine: WindShrineCatalog = parse_json("windShrine.json", WIND_SHRINE_JSON)?;
        let road_file: RoadSegmentsCatalog =
            parse_json("road_segments.json", ROAD_SEGMENTS_JSON)?;
        let meta: MetaCatalog = parse_json("meta.json", META_JSON)?;

        let bee_species = bees
            .bee_species_list
            .iter()
            .cloned()
            .map(|s| (s.id, s))
            .collect::<BTreeMap<_, _>>();
        let regular_bee_species_list = bees
            .bee_species_list
            .iter()
            .filter(|s| s.rarity != RarityTier::Event)
            .cloned()
            .collect();
        let event_bee_species_list = bees
            .bee_species_list
            .iter()
            .filter(|s| s.rarity == RarityTier::Event)
            .cloned()
            .collect();
        let egg_by_id = bees
            .eggs
            .iter()
            .cloned()
            .map(|e| (e.id, e))
            .collect();
        let event_bee_offer_by_id = bees
            .event_bee_offers
            .iter()
            .cloned()
            .map(|o| (o.species_id, o))
            .collect();

        let backpack_by_id = equipment
            .backpacks
            .iter()
            .cloned()
            .map(|b| (b.id, b))
            .collect();
        let tool_by_id = equipment
            .tools
            .iter()
            .cloned()
            .map(|t| (t.id, t))
            .collect();
        let sprinkler_by_id = equipment
            .sprinklers
            .iter()
            .cloned()
            .map(|s| (s.id, s))
            .collect();
        let mask_by_id = equipment
            .masks
            .iter()
            .cloned()
            .map(|m| (m.id, m))
            .collect();
        let boots_by_id = equipment
            .boots
            .iter()
            .cloned()
            .map(|b| (b.id, b))
            .collect();
        let belt_by_id = equipment
            .belts
            .iter()
            .cloned()
            .map(|b| (b.id, b))
            .collect();
        let guard_by_id = equipment
            .guards
            .iter()
            .cloned()
            .map(|g| (g.id, g))
            .collect();
        let equipment_set_by_id = equipment
            .equipment_sets
            .iter()
            .cloned()
            .map(|s| (s.id, s))
            .collect();

        let field_by_id = world
            .fields
            .iter()
            .cloned()
            .map(|f| (f.id, f))
            .collect();
        let boss_by_id = entities
            .bosses
            .iter()
            .cloned()
            .map(|b| (b.kind, b))
            .collect();

        let nectar_by_id = planters
            .nectars
            .iter()
            .cloned()
            .map(|n| (n.id, n))
            .collect();
        let planter_by_id = planters
            .planters
            .iter()
            .cloned()
            .map(|p| (p.id, p))
            .collect();
        let blender_recipe_by_id = planters
            .blender_recipes
            .iter()
            .cloned()
            .map(|r| (r.id, r))
            .collect();

        let special_shop_by_id = events
            .special_shop_items
            .iter()
            .cloned()
            .map(|i| (i.id, i))
            .collect();
        let sprout_tier_by_id = events
            .sprout_tiers
            .iter()
            .cloned()
            .map(|t| (t.id, t))
            .collect();
        let memory_match_by_id = events
            .memory_match_tiers
            .iter()
            .cloned()
            .map(|t| (t.id, t))
            .collect();
        let ant_mob_by_kind = events
            .ant_mob_variants
            .iter()
            .cloned()
            .map(|v| (v.kind, v))
            .collect();

        let beequip_by_id = beequips
            .beequips
            .iter()
            .cloned()
            .map(|b| (b.id, b))
            .collect();
        let wax_offer_by_id = beequips
            .wax_shop_offers
            .iter()
            .cloned()
            .map(|w| (w.item_id, w))
            .collect();
        let badge_by_id = badges
            .badges
            .iter()
            .cloned()
            .map(|b| (b.id, b))
            .collect();
        let robo_upgrade_by_id = robo
            .robo_upgrades
            .iter()
            .cloned()
            .map(|u| (u.id, u))
            .collect();
        let sticker_by_id = stickers
            .stickers
            .iter()
            .cloned()
            .map(|s| (s.id, s))
            .collect();
        let shrine_offering_by_id = wind_shrine
            .shrine_offerings
            .iter()
            .cloned()
            .map(|o| (o.item_id, o))
            .collect();
        let meta_milestone_by_id = meta
            .meta_milestones
            .iter()
            .cloned()
            .map(|m| (m.id, m))
            .collect();

        Ok(Self {
            constants,
            bees,
            equipment,
            world,
            entities,
            planters,
            events,
            beequips,
            badges,
            amulets,
            robo,
            stickers,
            wind_shrine,
            road_segments: road_file.road_segments,
            meta,
            bee_species,
            regular_bee_species_list,
            event_bee_species_list,
            egg_by_id,
            event_bee_offer_by_id,
            backpack_by_id,
            tool_by_id,
            sprinkler_by_id,
            mask_by_id,
            boots_by_id,
            belt_by_id,
            guard_by_id,
            equipment_set_by_id,
            field_by_id,
            boss_by_id,
            nectar_by_id,
            planter_by_id,
            blender_recipe_by_id,
            special_shop_by_id,
            sprout_tier_by_id,
            memory_match_by_id,
            ant_mob_by_kind,
            beequip_by_id,
            wax_offer_by_id,
            badge_by_id,
            robo_upgrade_by_id,
            sticker_by_id,
            shrine_offering_by_id,
            meta_milestone_by_id,
        })
    }

    pub fn bee_species_by_id(&self, id: BeeSpeciesId) -> CoreResult<&BeeSpecies> {
        self.bee_species.get(&id).ok_or_else(|| CoreError::UnknownId {
            kind: "BeeSpeciesId",
            id: format!("{id:?}"),
        })
    }

    pub fn field(&self, id: FieldId) -> CoreResult<&FieldDef> {
        self.field_by_id.get(&id).ok_or_else(|| CoreError::UnknownId {
            kind: "FieldId",
            id: format!("{id:?}"),
        })
    }

    pub fn sticker(&self, id: StickerId) -> CoreResult<&StickerDef> {
        self.sticker_by_id.get(&id).ok_or_else(|| CoreError::UnknownId {
            kind: "StickerId",
            id: format!("{id:?}"),
        })
    }
}

static GLOBAL_CATALOG: OnceLock<GameCatalog> = OnceLock::new();

pub fn global_catalog() -> CoreResult<&'static GameCatalog> {
    if let Some(cat) = GLOBAL_CATALOG.get() {
        return Ok(cat);
    }
    let loaded = GameCatalog::load_embedded()?;
    let _ = GLOBAL_CATALOG.set(loaded);
    GLOBAL_CATALOG
        .get()
        .ok_or_else(|| CoreError::InvalidState("failed to initialize global catalog".into()))
}

/// Порт `getStickerTicketPrice(sticker: StickerDef | StickerId)` из `src/game/catalog/stickers.ts`.
pub fn get_sticker_def_ticket_price(catalog: &GameCatalog, sticker: &StickerDef) -> f64 {
    if let Some(cost) = sticker.ticket_cost {
        return cost;
    }
    catalog
        .stickers
        .sticker_ticket_cost_by_rarity
        .get(&sticker.rarity)
        .copied()
        .unwrap_or(999.0)
}

/// Порт `getStickerTicketPrice(stickerId)` из `src/game/catalog/stickers.ts`.
pub fn get_sticker_ticket_price(catalog: &GameCatalog, sticker_id: StickerId) -> f64 {
    let Some(def) = catalog.sticker_by_id.get(&sticker_id) else {
        return 999.0;
    };
    get_sticker_def_ticket_price(catalog, def)
}

/// Порт `getMoonAmuletHoneyCost(currentRolls)` из `src/game/catalog/amulets.ts`.
pub fn get_moon_amulet_honey_cost(current_rolls: f64) -> f64 {
    (500.0 + current_rolls.max(0.0) * 300.0).min(3500.0)
}
