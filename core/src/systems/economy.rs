//! Экономика экипировки, множителей пыльцы/атаки/крита, вместимости, конвертации, сбора пыльцы и бейджей (`src/game/systems/economy.ts`, части 1–3/3).

use crate::catalog::GameCatalog;
use crate::error::{CoreError, CoreResult};
use crate::math::js_round;
use crate::systems::amulets::get_amulet_bonuses;
use crate::systems::badges::{get_badge_bonuses, get_claimable_badges_count};
use crate::systems::beequips::{get_bee_beequip_multipliers, get_beequip_hive_bonuses};
use crate::systems::bees::{
    get_active_synergies, get_egg_price, get_gifted_bonuses, get_hive_slot_cost,
    get_tabby_love_multiplier,
};
use crate::systems::buffs::get_active_buff_stacks;
use crate::systems::crafting::is_blender_ready;
use crate::systems::items::get_item_count;
use crate::systems::meta::{get_claimable_meta_milestones_count, get_mastery_rank_summary};
use crate::systems::planters::{get_nectar_bonuses, get_planter_field_bonus_mult};
use crate::systems::robo_challenge::{get_digital_drive_bonuses, get_robo_active_run_bonuses};
use crate::systems::stickers::get_sticker_stack_bonuses;
use crate::systems::wind_shrine::get_field_wind_bonus;
use crate::systems::world::get_unlocked_fields;
use crate::types::{
    ActiveBuffs, BackpackDef, BackpackId, BeeMutationKind, BeeSpeciesId, BeltId, BootsId, BuffId,
    EquipmentSetDef, FieldId, GameSaveState, GuardId, ItemId, MaskId, OwnedBee,
    PartialEquipmentBonuses, PlayerStatSummary, PollenByColor, PollenColor,
    PollenMultiplierBreakdown, PollenMultiplierCategoryId, PollenMultiplierCategorySummary,
    PollenMultiplierPart, SprinklerDef, SprinklerId, SynergyId, TabBadgeCounts, ToolDef, ToolId,
    ToolZoneShape,
};

#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct EquipmentBonusesSummary {
    pub capacity_bonus: f64,
    pub pollen_bonus: f64,
    pub white_pollen_bonus: f64,
    pub blue_pollen_bonus: f64,
    pub red_pollen_bonus: f64,
    pub convert_bonus: f64,
    pub speed_bonus: f64,
    pub attack_bonus: f64,
    pub defense_bonus: f64,
    pub max_hp_bonus: f64,
}

#[derive(Debug, Clone, PartialEq)]
pub struct BuyOrEquipResult {
    pub ok: bool,
    pub bought: bool,
    pub state: GameSaveState,
}

#[derive(Debug, Clone, PartialEq)]
pub struct ConvertPollenResult {
    pub state: GameSaveState,
    pub honey_gained: f64,
    pub pollen_used: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct TotalDefenseAndHp {
    pub defense_bonus: f64,
    pub max_hp_bonus: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct CritStats {
    pub crit_chance: f64,
    pub crit_multiplier: f64,
}

#[derive(Debug, Clone, PartialEq)]
pub struct AddPollenResult {
    pub state: GameSaveState,
    pub added: f64,
    pub overflow: f64,
    pub is_full: bool,
}

#[derive(Debug, Clone, PartialEq)]
pub struct AddColoredPollenBatchResult {
    pub state: GameSaveState,
    pub added: f64,
    pub added_by_color: PollenByColor,
    pub is_full: bool,
}

/// Возвращает активные сеты экипировки для текущего снаряжения (1:1 `getActiveEquipmentSets`).
pub fn get_active_equipment_sets<'a>(
    catalog: &'a GameCatalog,
    state: Option<&GameSaveState>,
) -> Vec<&'a EquipmentSetDef> {
    let Some(state) = state else {
        return Vec::new();
    };
    catalog
        .equipment
        .equipment_sets
        .iter()
        .filter(|set_def| {
            if let Some(req_masks) = set_def.required_masks.as_ref() {
                if !state.mask_id.is_some_and(|m| req_masks.contains(&m)) {
                    return false;
                }
            }
            if let Some(req_boots) = set_def.required_boots.as_ref() {
                if !state.boots_id.is_some_and(|b| req_boots.contains(&b)) {
                    return false;
                }
            }
            if let Some(req_belts) = set_def.required_belts.as_ref() {
                if !state.belt_id.is_some_and(|b| req_belts.contains(&b)) {
                    return false;
                }
            }
            if let Some(req_guards) = set_def.required_guards.as_ref() {
                if !state.guard_id.is_some_and(|g| req_guards.contains(&g)) {
                    return false;
                }
            }
            true
        })
        .collect()
}

/// Суммирует бонусы маски, ботинок, пояса, гварда и активных сетов экипировки (1:1 `getEquipmentBonuses`).
pub fn get_equipment_bonuses(
    catalog: &GameCatalog,
    state: Option<&GameSaveState>,
) -> EquipmentBonusesSummary {
    let mask = state
        .and_then(|s| s.mask_id)
        .and_then(|id| catalog.mask_by_id.get(&id));
    let boots = state
        .and_then(|s| s.boots_id)
        .and_then(|id| catalog.boots_by_id.get(&id));
    let belt = state
        .and_then(|s| s.belt_id)
        .and_then(|id| catalog.belt_by_id.get(&id));
    let guard = state
        .and_then(|s| s.guard_id)
        .and_then(|id| catalog.guard_by_id.get(&id));

    let mut capacity_bonus = 0.0;
    let mut pollen_bonus = 0.0;
    let mut white_pollen_bonus = 0.0;
    let mut blue_pollen_bonus = 0.0;
    let mut red_pollen_bonus = 0.0;
    let mut convert_bonus = 0.0;
    let mut speed_bonus = 0.0;
    let mut attack_bonus = 0.0;
    let mut defense_bonus = 0.0;

    for bonuses in [
        mask.map(|m| &m.bonuses),
        boots.map(|b| &b.bonuses),
        belt.map(|b| &b.bonuses),
        guard.map(|g| &g.bonuses),
    ]
    .into_iter()
    .flatten()
    {
        capacity_bonus += bonuses.capacity_bonus;
        pollen_bonus += bonuses.pollen_bonus;
        white_pollen_bonus += bonuses.white_pollen_bonus;
        blue_pollen_bonus += bonuses.blue_pollen_bonus;
        red_pollen_bonus += bonuses.red_pollen_bonus;
        convert_bonus += bonuses.convert_bonus;
        speed_bonus += bonuses.speed_bonus;
        attack_bonus += bonuses.attack_bonus;
        defense_bonus += bonuses.defense_bonus;
    }

    for active_set in get_active_equipment_sets(catalog, state) {
        let p: &PartialEquipmentBonuses = &active_set.bonuses;
        capacity_bonus += p.capacity_bonus.unwrap_or(0.0);
        pollen_bonus += p.pollen_bonus.unwrap_or(0.0);
        white_pollen_bonus += p.white_pollen_bonus.unwrap_or(0.0);
        blue_pollen_bonus += p.blue_pollen_bonus.unwrap_or(0.0);
        red_pollen_bonus += p.red_pollen_bonus.unwrap_or(0.0);
        convert_bonus += p.convert_bonus.unwrap_or(0.0);
        speed_bonus += p.speed_bonus.unwrap_or(0.0);
        attack_bonus += p.attack_bonus.unwrap_or(0.0);
        defense_bonus += p.defense_bonus.unwrap_or(0.0);
    }

    let clamped_def = 0.68_f64.min(defense_bonus);
    EquipmentBonusesSummary {
        capacity_bonus,
        pollen_bonus,
        white_pollen_bonus,
        blue_pollen_bonus,
        red_pollen_bonus,
        convert_bonus,
        speed_bonus,
        attack_bonus,
        defense_bonus: clamped_def,
        max_hp_bonus: js_round(clamped_def * 120.0),
    }
}

/// Суммарная защита и бонус к максимальному HP из экипировки, биквипов и амулетов (1:1 `getTotalDefenseAndHpBonuses`).
pub fn get_total_defense_and_hp_bonuses(
    catalog: &GameCatalog,
    state: Option<&GameSaveState>,
) -> TotalDefenseAndHp {
    let gear = get_equipment_bonuses(catalog, state);
    let bq = get_beequip_hive_bonuses(catalog, state);
    let amulet = get_amulet_bonuses(catalog, state);
    let clamped_def = 0.72_f64.min(gear.defense_bonus + bq.defense_bonus + amulet.defense_bonus);
    TotalDefenseAndHp {
        defense_bonus: clamped_def,
        max_hp_bonus: js_round(clamped_def * 120.0),
    }
}

/// Суммарный постоянный бонус скорости передвижения игрока (1:1 `getTotalSpeedBonus`).
pub fn get_total_speed_bonus(catalog: &GameCatalog, state: Option<&GameSaveState>) -> f64 {
    let gear = get_equipment_bonuses(catalog, state);
    let bq = get_beequip_hive_bonuses(catalog, state);
    let badge = get_badge_bonuses(catalog, state);
    let amulet = get_amulet_bonuses(catalog, state);
    let stickers = get_sticker_stack_bonuses(catalog, state);
    let robo = get_robo_active_run_bonuses(catalog, state);
    gear.speed_bonus
        + bq.speed_bonus
        + badge.speed_bonus
        + amulet.speed_bonus
        + stickers.speed_bonus
        + robo.speed_bonus
}

fn apply_pollen_diminishing_returns(catalog: &GameCatalog, raw_total: f64) -> (f64, bool) {
    let soft_cap = catalog.constants.pollen_buff_soft_cap;
    let overall_cap = catalog.constants.pollen_buff_overall_cap;
    if raw_total <= soft_cap {
        return (raw_total, false);
    }
    let excess = raw_total - soft_cap;
    let headroom = overall_cap - soft_cap;
    let total = soft_cap + headroom * (excess / (excess + 4.0));
    (overall_cap.min(total), true)
}

/// Полная детализация множителя пыльцы по категориям с капами и soft-cap (1:1 `getPollenMultiplierBreakdown`).
pub fn get_pollen_multiplier_breakdown(
    catalog: &GameCatalog,
    state: Option<&GameSaveState>,
    buffs: Option<&ActiveBuffs>,
    color: PollenColor,
    now_sec: f64,
    field_id: Option<FieldId>,
    now_ms: u64,
) -> PollenMultiplierBreakdown {
    let bonuses = get_equipment_bonuses(catalog, state);
    let gifted = get_gifted_bonuses(state.map(|s| s.bees.as_slice()).unwrap_or(&[]));
    let nectar = get_nectar_bonuses(catalog, state);
    let bq = get_beequip_hive_bonuses(catalog, state);
    let badge = get_badge_bonuses(catalog, state);
    let amulet = get_amulet_bonuses(catalog, state);
    let stickers = get_sticker_stack_bonuses(catalog, state);
    let robo = get_robo_active_run_bonuses(catalog, state);
    let digital = get_digital_drive_bonuses(catalog, state);

    let mut color_parts: Vec<PollenMultiplierPart> = Vec::new();
    let push_color_part =
        |parts: &mut Vec<PollenMultiplierPart>, id: &str, label: String, bonus: f64, source: &str| {
            if bonus > 0.0 {
                parts.push(PollenMultiplierPart {
                    id: id.to_string(),
                    category: PollenMultiplierCategoryId::Color,
                    label,
                    bonus,
                    source: source.to_string(),
                });
            }
        };

    let pick_color = |w: f64, b: f64, r: f64| match color {
        PollenColor::Blue => b,
        PollenColor::Red => r,
        PollenColor::White => w,
    };

    let gear_bonus = pick_color(
        bonuses.white_pollen_bonus,
        bonuses.blue_pollen_bonus,
        bonuses.red_pollen_bonus,
    );
    let gifted_bonus = pick_color(
        gifted.white_pollen_bonus,
        gifted.blue_pollen_bonus,
        gifted.red_pollen_bonus,
    );
    let nectar_bonus = pick_color(nectar.white_bonus, nectar.blue_bonus, nectar.red_bonus);
    let bq_bonus = pick_color(
        bq.white_pollen_bonus,
        bq.blue_pollen_bonus,
        bq.red_pollen_bonus,
    );
    let badge_bonus = pick_color(
        badge.white_pollen_bonus,
        badge.blue_pollen_bonus,
        badge.red_pollen_bonus,
    );
    let amulet_bonus = pick_color(
        amulet.white_pollen_bonus,
        amulet.blue_pollen_bonus,
        amulet.red_pollen_bonus,
    );
    let sticker_bonus = pick_color(
        stickers.white_pollen_bonus,
        stickers.blue_pollen_bonus,
        stickers.red_pollen_bonus,
    );
    let robo_bonus = pick_color(
        robo.white_pollen_bonus,
        robo.blue_pollen_bonus,
        robo.red_pollen_bonus,
    );
    let digital_bonus = pick_color(
        digital.white_pollen_bonus,
        digital.blue_pollen_bonus,
        digital.red_pollen_bonus,
    );

    push_color_part(
        &mut color_parts,
        "equip_color",
        "Снаряжение и сеты".to_string(),
        gear_bonus,
        "Экипировка",
    );
    push_color_part(
        &mut color_parts,
        "gifted_color",
        "Одарённые пчёлы".to_string(),
        gifted_bonus,
        "Улей",
    );
    push_color_part(
        &mut color_parts,
        "nectar_color",
        "Нектары".to_string(),
        nectar_bonus,
        "Плантаторы",
    );
    push_color_part(
        &mut color_parts,
        "beequip_color",
        "Биквипы роя".to_string(),
        bq_bonus,
        "Биквипы",
    );
    push_color_part(
        &mut color_parts,
        "badge_color",
        "Значки пасеки".to_string(),
        badge_bonus,
        "Ранги",
    );
    push_color_part(
        &mut color_parts,
        "amulet_color",
        "Амулеты".to_string(),
        amulet_bonus,
        "Амулеты",
    );
    push_color_part(
        &mut color_parts,
        "sticker_color",
        "Стикеры".to_string(),
        sticker_bonus,
        "Коллекция",
    );
    push_color_part(
        &mut color_parts,
        "robo_color",
        "Робо-улучшения".to_string(),
        robo_bonus,
        "Робо-челлендж",
    );
    push_color_part(
        &mut color_parts,
        "drive_color",
        "Цифровые драйвы".to_string(),
        digital_bonus,
        "Цифровая пчела",
    );

    let mut marks_parts: Vec<PollenMultiplierPart> = Vec::new();
    let push_marks_part =
        |parts: &mut Vec<PollenMultiplierPart>, id: &str, label: String, bonus: f64, source: &str| {
            if bonus > 0.0 {
                parts.push(PollenMultiplierPart {
                    id: id.to_string(),
                    category: PollenMultiplierCategoryId::Marks,
                    label,
                    bonus,
                    source: source.to_string(),
                });
            }
        };

    if let Some(buffs) = buffs {
        let (boost_id, boost_id_str, boost_label) = match color {
            PollenColor::Blue => (BuffId::BlueBoost, "blue_boost", "Синий буст"),
            PollenColor::Red => (BuffId::RedBoost, "red_boost", "Красный буст"),
            PollenColor::White => (BuffId::WhiteBoost, "white_boost", "Белый буст"),
        };
        let boost_stacks = get_active_buff_stacks(Some(buffs), boost_id, now_sec);
        if boost_stacks > 0 {
            let blue_ability_factor = if color == PollenColor::Blue {
                1.0 + gifted.blue_ability_pollen_bonus
            } else {
                1.0
            };
            push_color_part(
                &mut color_parts,
                boost_id_str,
                format!("{boost_label} ×{boost_stacks}"),
                (boost_stacks as f64)
                    * catalog.constants.pollen_color_boost_per_stack
                    * blue_ability_factor,
                "Жетон",
            );
        }

        let (berry_id, berry_id_str, berry_label) = match color {
            PollenColor::Blue => (BuffId::BerryBlue, "berry_blue", "Черничный сок"),
            PollenColor::Red => (BuffId::BerryRed, "berry_red", "Клубничный сок"),
            PollenColor::White => (BuffId::BerryWhite, "berry_white", "Ананасовый сок"),
        };
        let berry_stacks = get_active_buff_stacks(Some(buffs), berry_id, now_sec);
        if berry_stacks > 0 {
            push_color_part(
                &mut color_parts,
                berry_id_str,
                berry_label.to_string(),
                (berry_stacks as f64) * catalog.constants.pollen_berry_bonus,
                "Ягода",
            );
        }

        if color == PollenColor::Red
            && get_active_buff_stacks(Some(buffs), BuffId::RedExtractBoost, now_sec) > 0
        {
            push_color_part(
                &mut color_parts,
                "red_extract_boost",
                "Красный экстракт".to_string(),
                catalog.constants.pollen_extract_bonus,
                "Блендер",
            );
        }
        if color == PollenColor::Blue
            && get_active_buff_stacks(Some(buffs), BuffId::BlueExtractBoost, now_sec) > 0
        {
            push_color_part(
                &mut color_parts,
                "blue_extract_boost",
                "Синий экстракт".to_string(),
                catalog.constants.pollen_extract_bonus,
                "Блендер",
            );
        }
        if color == PollenColor::White
            && get_active_buff_stacks(Some(buffs), BuffId::TropicalBoost, now_sec) > 0
        {
            push_color_part(
                &mut color_parts,
                "tropical_boost",
                "Троп. напиток".to_string(),
                catalog.constants.pollen_tropical_white_bonus,
                "Расходник",
            );
        }
        let glue_stacks = get_active_buff_stacks(Some(buffs), BuffId::GlueBoost, now_sec);
        if color == PollenColor::White && glue_stacks > 0 {
            push_color_part(
                &mut color_parts,
                "glue_boost_white",
                "Клей (белая)".to_string(),
                catalog.constants.pollen_glue_white_bonus,
                "Блендер",
            );
        }
        if color == PollenColor::Red
            && get_active_buff_stacks(Some(buffs), BuffId::RedDriveBoost, now_sec) > 0
        {
            push_color_part(
                &mut color_parts,
                "red_drive_boost",
                "Красный драйв".to_string(),
                catalog.constants.pollen_color_drive_bonus,
                "Драйв",
            );
        }
        if color == PollenColor::Blue
            && get_active_buff_stacks(Some(buffs), BuffId::BlueDriveBoost, now_sec) > 0
        {
            push_color_part(
                &mut color_parts,
                "blue_drive_boost",
                "Синий драйв".to_string(),
                catalog.constants.pollen_color_drive_bonus,
                "Драйв",
            );
        }
        if color == PollenColor::White
            && get_active_buff_stacks(Some(buffs), BuffId::WhiteDriveBoost, now_sec) > 0
        {
            push_color_part(
                &mut color_parts,
                "white_drive_boost",
                "Белый драйв".to_string(),
                catalog.constants.pollen_color_drive_bonus,
                "Драйв",
            );
        }

        let mark_stacks = get_active_buff_stacks(Some(buffs), BuffId::PollenMark, now_sec);
        if mark_stacks > 0 {
            push_marks_part(
                &mut marks_parts,
                "pollen_mark",
                format!("Метка пыльцы ×{mark_stacks}"),
                (mark_stacks as f64)
                    * catalog.constants.pollen_mark_per_stack
                    * (1.0 + gifted.mark_power_bonus),
                "Жетон",
            );
        }
        let seed_stacks = get_active_buff_stacks(Some(buffs), BuffId::SeedBoost, now_sec);
        if seed_stacks > 0 {
            push_marks_part(
                &mut marks_parts,
                "seed_boost",
                "Масло семечек".to_string(),
                (seed_stacks as f64) * catalog.constants.pollen_seed_boost_bonus,
                "Семечки",
            );
        }
        let inspire_stacks = get_active_buff_stacks(Some(buffs), BuffId::Inspire, now_sec);
        if inspire_stacks > 0 {
            push_marks_part(
                &mut marks_parts,
                "inspire",
                "Вдохновение".to_string(),
                catalog.constants.inspire_pollen_bonus,
                "Жетон",
            );
        }
        if get_active_buff_stacks(Some(buffs), BuffId::OilBoost, now_sec) > 0 {
            push_marks_part(
                &mut marks_parts,
                "oil_boost",
                "Масло".to_string(),
                catalog.constants.pollen_oil_bonus,
                "Блендер",
            );
        }
        if get_active_buff_stacks(Some(buffs), BuffId::EnzymesBoost, now_sec) > 0 {
            push_marks_part(
                &mut marks_parts,
                "enzymes_boost",
                "Энзимы".to_string(),
                catalog.constants.pollen_enzymes_bonus,
                "Блендер",
            );
        }
        if glue_stacks > 0 {
            push_marks_part(
                &mut marks_parts,
                "glue_boost_global",
                "Клей (сбор)".to_string(),
                catalog.constants.pollen_glue_global_bonus,
                "Блендер",
            );
        }
        if get_active_buff_stacks(Some(buffs), BuffId::CloudBoost, now_sec) > 0 {
            push_marks_part(
                &mut marks_parts,
                "cloud_boost",
                "Облачный дождь".to_string(),
                catalog.constants.pollen_cloud_bonus,
                "Облако",
            );
        }
        if get_active_buff_stacks(Some(buffs), BuffId::SuperSmoothieBoost, now_sec) > 0 {
            push_marks_part(
                &mut marks_parts,
                "super_smoothie_boost",
                "Супер-смузи".to_string(),
                catalog.constants.pollen_super_smoothie_bonus,
                "Блендер",
            );
        }
        if get_active_buff_stacks(Some(buffs), BuffId::GlitchedDriveBoost, now_sec) > 0 {
            push_marks_part(
                &mut marks_parts,
                "glitched_drive_boost",
                "Глючный драйв".to_string(),
                catalog.constants.pollen_glitched_drive_bonus,
                "Драйв",
            );
        }
    }

    let mut field_parts: Vec<PollenMultiplierPart> = Vec::new();
    if let (Some(field_id), Some(state)) = (field_id, state) {
        let is_boosted_field = state.field_booster_field_id == Some(field_id)
            || state.field_booster_extra_field_id == Some(field_id);
        if is_boosted_field && get_active_buff_stacks(buffs, BuffId::FieldBoost, now_sec) > 0 {
            let booster_mult = 1.0_f64.max(
                state
                    .field_booster_mult
                    .unwrap_or(catalog.constants.field_boost_default_mult),
            );
            if booster_mult > 1.0 {
                field_parts.push(PollenMultiplierPart {
                    id: "field_boost".to_string(),
                    category: PollenMultiplierCategoryId::Field,
                    label: format!("Бустер поля (×{booster_mult})"),
                    bonus: booster_mult - 1.0,
                    source: "Бустер".to_string(),
                });
            }
        }
        let wind_bonus = get_field_wind_bonus(catalog, Some(state), Some(field_id), now_ms);
        if wind_bonus.pollen_bonus > 0.0 {
            field_parts.push(PollenMultiplierPart {
                id: "wind_shrine".to_string(),
                category: PollenMultiplierCategoryId::Field,
                label: format!("Ветер святилища ×{}", wind_bonus.stacks),
                bonus: wind_bonus.pollen_bonus,
                source: "Святилище".to_string(),
            });
        }
        let planter_mult = get_planter_field_bonus_mult(catalog, Some(state), field_id);
        if planter_mult > 1.0 {
            field_parts.push(PollenMultiplierPart {
                id: "planter_field".to_string(),
                category: PollenMultiplierCategoryId::Field,
                label: "Плантатор на поле".to_string(),
                bonus: planter_mult - 1.0,
                source: "Плантатор".to_string(),
            });
        }
    }

    let mut all_parts =
        Vec::with_capacity(color_parts.len() + marks_parts.len() + field_parts.len());
    all_parts.extend(color_parts.iter().cloned());
    all_parts.extend(marks_parts.iter().cloned());
    all_parts.extend(field_parts.iter().cloned());

    let build_category = |id: PollenMultiplierCategoryId,
                          label: &str,
                          cap: f64,
                          cat_parts: Vec<PollenMultiplierPart>|
     -> PollenMultiplierCategorySummary {
        let raw_mult = 1.0 + cat_parts.iter().map(|p| p.bonus).sum::<f64>();
        let mult = cap.min(raw_mult);
        PollenMultiplierCategorySummary {
            id,
            label: label.to_string(),
            raw_mult,
            mult,
            cap,
            capped: raw_mult > cap + 1e-9,
            parts: cat_parts,
        }
    };

    let color_cat = build_category(
        PollenMultiplierCategoryId::Color,
        "Цвет и снаряжение",
        catalog.constants.pollen_color_category_cap,
        color_parts,
    );
    let marks_cat = build_category(
        PollenMultiplierCategoryId::Marks,
        "Метки и бусты",
        catalog.constants.pollen_marks_category_cap,
        marks_parts,
    );
    let field_cat = build_category(
        PollenMultiplierCategoryId::Field,
        "Поле и стихии",
        catalog.constants.pollen_field_category_cap,
        field_parts,
    );

    let raw_total = color_cat.mult * marks_cat.mult * field_cat.mult;
    let (total, diminishing_applied) = apply_pollen_diminishing_returns(catalog, raw_total);

    PollenMultiplierBreakdown {
        color,
        field_id,
        categories: vec![color_cat, marks_cat, field_cat],
        parts: all_parts,
        raw_total,
        total,
        soft_cap: catalog.constants.pollen_buff_soft_cap,
        overall_cap: catalog.constants.pollen_buff_overall_cap,
        diminishing_applied,
    }
}

/// Итоговый множитель пыльцы заданного цвета (1:1 `getColorPollenBuffMultiplier`).
pub fn get_color_pollen_buff_multiplier(
    catalog: &GameCatalog,
    buffs: Option<&ActiveBuffs>,
    color: PollenColor,
    now_sec: f64,
    state: Option<&GameSaveState>,
    field_id: Option<FieldId>,
    now_ms: u64,
) -> f64 {
    get_pollen_multiplier_breakdown(catalog, state, buffs, color, now_sec, field_id, now_ms).total
}

/// Множитель атаки роя пчёл (1:1 `getSwarmAttackMultiplier`).
pub fn get_swarm_attack_multiplier(
    catalog: &GameCatalog,
    buffs: Option<&ActiveBuffs>,
    bees: &[OwnedBee],
    now_sec: f64,
    state: Option<&GameSaveState>,
) -> f64 {
    let stinger_stacks = get_active_buff_stacks(buffs, BuffId::StingerAttack, now_sec);
    let red_drive_stacks = get_active_buff_stacks(buffs, BuffId::RedDriveBoost, now_sec);
    let glitched_drive_stacks =
        get_active_buff_stacks(buffs, BuffId::GlitchedDriveBoost, now_sec);
    let gifted = get_gifted_bonuses(bees);
    let amulet = get_amulet_bonuses(catalog, state);
    let stickers = get_sticker_stack_bonuses(catalog, state);
    let robo = get_robo_active_run_bonuses(catalog, state);
    let digital = get_digital_drive_bonuses(catalog, state);
    let mastery = get_mastery_rank_summary(catalog, state)
        .map(|m| m.bonuses)
        .unwrap_or_default();
    let gear_mult = 1.0
        + get_equipment_bonuses(catalog, state).attack_bonus
        + get_beequip_hive_bonuses(catalog, state).attack_bonus
        + get_badge_bonuses(catalog, state).attack_bonus
        + amulet.attack_bonus
        + stickers.attack_bonus
        + robo.attack_bonus
        + digital.attack_bonus
        + mastery.attack_bonus
        + if red_drive_stacks > 0 { 0.25 } else { 0.0 }
        + if glitched_drive_stacks > 0 { 0.25 } else { 0.0 };
    let nectar_attack_mult = 1.0 + get_nectar_bonuses(catalog, state).attack_bonus;
    (if stinger_stacks > 0 { 1.5 } else { 1.0 })
        * (1.0 + gifted.bee_attack_bonus)
        * gear_mult
        * nectar_attack_mult
}

/// Шанс и множитель критического удара игрока и роя (1:1 `getCritStats`).
pub fn get_crit_stats(
    catalog: &GameCatalog,
    buffs: Option<&ActiveBuffs>,
    bees: &[OwnedBee],
    now_sec: f64,
    state: Option<&GameSaveState>,
) -> CritStats {
    let focus_stacks = get_active_buff_stacks(buffs, BuffId::Focus, now_sec);
    let melody_stacks = get_active_buff_stacks(buffs, BuffId::Melody, now_sec);
    let tropical_stacks = get_active_buff_stacks(buffs, BuffId::TropicalBoost, now_sec);
    let smoothie_stacks = get_active_buff_stacks(buffs, BuffId::SuperSmoothieBoost, now_sec);
    let glitched_drive_stacks =
        get_active_buff_stacks(buffs, BuffId::GlitchedDriveBoost, now_sec);
    let gifted = get_gifted_bonuses(bees);
    let bq = get_beequip_hive_bonuses(catalog, state);
    let badge = get_badge_bonuses(catalog, state);
    let amulet = get_amulet_bonuses(catalog, state);
    let stickers = get_sticker_stack_bonuses(catalog, state);
    let robo = get_robo_active_run_bonuses(catalog, state);
    let digital = get_digital_drive_bonuses(catalog, state);

    let crit_chance = catalog.constants.crit_chance_cap.min(
        0.03 + (focus_stacks as f64) * catalog.constants.focus_crit_chance_per_stack
            + gifted.crit_chance_bonus
            + bq.crit_chance_bonus
            + badge.crit_chance_bonus
            + amulet.crit_chance_bonus
            + stickers.crit_chance_bonus
            + robo.crit_chance_bonus
            + digital.crit_chance_bonus
            + if tropical_stacks > 0 { 0.08 } else { 0.0 }
            + if smoothie_stacks > 0 { 0.1 } else { 0.0 }
            + if glitched_drive_stacks > 0 { 0.08 } else { 0.0 },
    );
    let crit_multiplier = 1.5
        + if melody_stacks > 0 {
            catalog.constants.melody_crit_power_bonus
        } else {
            0.0
        }
        + gifted.crit_power_bonus
        + bq.crit_power_bonus
        + amulet.crit_power_bonus;

    CritStats {
        crit_chance,
        crit_multiplier,
    }
}

/// Описание рюкзака по ID (или первый рюкзак как fallback, 1:1 `getBackpack`).
pub fn get_backpack<'a>(
    catalog: &'a GameCatalog,
    id: BackpackId,
) -> CoreResult<&'a BackpackDef> {
    catalog
        .backpack_by_id
        .get(&id)
        .or_else(|| catalog.equipment.backpacks.first())
        .ok_or_else(|| CoreError::InvalidState("catalog.equipment.backpacks is empty".into()))
}

/// Текущий надетый рюкзак игрока (1:1 `getCurrentBackpack`).
pub fn get_current_backpack<'a>(
    catalog: &'a GameCatalog,
    state: &GameSaveState,
) -> CoreResult<&'a BackpackDef> {
    get_backpack(catalog, state.backpack_id)
}

/// Полная вместимость рюкзака с учётом снаряжения, одарённых, биквипов, значков, амулетов, стикеров, Robo/Drive, мастерства и баффа (1:1 `getBackpackCapacity`).
pub fn get_backpack_capacity(
    catalog: &GameCatalog,
    state: &GameSaveState,
    buffs: Option<&ActiveBuffs>,
    now_sec: f64,
) -> f64 {
    let base_cap = get_current_backpack(catalog, state)
        .map(|b| b.capacity)
        .unwrap_or(0.0);
    let gear_bonus = get_equipment_bonuses(catalog, Some(state)).capacity_bonus;
    let gifted = get_gifted_bonuses(&state.bees);
    let bq = get_beequip_hive_bonuses(catalog, Some(state));
    let badge = get_badge_bonuses(catalog, Some(state));
    let amulet = get_amulet_bonuses(catalog, Some(state));
    let stickers = get_sticker_stack_bonuses(catalog, Some(state));
    let robo = get_robo_active_run_bonuses(catalog, Some(state));
    let digital = get_digital_drive_bonuses(catalog, Some(state));
    let mastery = get_mastery_rank_summary(catalog, Some(state))
        .map(|m| m.bonuses)
        .unwrap_or_default();
    let blue_drive_stacks = get_active_buff_stacks(buffs, BuffId::BlueDriveBoost, now_sec);
    js_round(
        base_cap
            * (1.0
                + gear_bonus
                + gifted.capacity_bonus
                + bq.capacity_bonus
                + badge.capacity_bonus
                + amulet.capacity_bonus
                + stickers.capacity_bonus
                + robo.capacity_bonus
                + digital.capacity_bonus
                + mastery.capacity_bonus
                + if blue_drive_stacks > 0 { 0.25 } else { 0.0 }),
    )
}

/// Проверяет, заполнен ли рюкзак до текущей вместимости (1:1 `isBackpackFull`).
pub fn is_backpack_full(
    catalog: &GameCatalog,
    state: &GameSaveState,
    buffs: Option<&ActiveBuffs>,
    now_sec: f64,
) -> bool {
    state.pollen >= get_backpack_capacity(catalog, state, buffs, now_sec)
}

/// Покупает или надевает уже открытый рюкзак (1:1 `buyOrEquipBackpack`).
pub fn buy_or_equip_backpack(
    catalog: &GameCatalog,
    state: &GameSaveState,
    backpack_id: BackpackId,
) -> BuyOrEquipResult {
    let Some(def) = catalog.backpack_by_id.get(&backpack_id) else {
        return BuyOrEquipResult {
            ok: false,
            bought: false,
            state: state.clone(),
        };
    };

    if state.unlocked_backpacks.contains(&backpack_id) {
        if state.backpack_id == backpack_id {
            return BuyOrEquipResult {
                ok: false,
                bought: false,
                state: state.clone(),
            };
        }
        let mut next_state = state.clone();
        next_state.backpack_id = backpack_id;
        let next_cap = get_backpack_capacity(catalog, &next_state, None, 0.0);
        next_state.pollen = state.pollen.min(next_cap);
        return BuyOrEquipResult {
            ok: true,
            bought: false,
            state: next_state,
        };
    }

    if state.honey < def.cost {
        return BuyOrEquipResult {
            ok: false,
            bought: false,
            state: state.clone(),
        };
    }

    let mut next_state = state.clone();
    next_state.honey = state.honey - def.cost;
    next_state.backpack_id = backpack_id;
    next_state.unlocked_backpacks.push(backpack_id);
    next_state.stats.upgrades_bought = state.stats.upgrades_bought + 1;

    BuyOrEquipResult {
        ok: true,
        bought: true,
        state: next_state,
    }
}

/// Описание инструмента по ID (или первый инструмент как fallback, 1:1 `getTool`).
pub fn get_tool<'a>(catalog: &'a GameCatalog, id: ToolId) -> CoreResult<&'a ToolDef> {
    catalog
        .tool_by_id
        .get(&id)
        .or_else(|| catalog.equipment.tools.first())
        .ok_or_else(|| CoreError::InvalidState("catalog.equipment.tools is empty".into()))
}

/// Текущий экипированный инструмент игрока (1:1 `getCurrentTool`).
pub fn get_current_tool<'a>(
    catalog: &'a GameCatalog,
    state: &GameSaveState,
) -> CoreResult<&'a ToolDef> {
    get_tool(catalog, state.tool_id)
}

/// Покупает или надевает уже открытый инструмент (1:1 `buyOrEquipTool`).
pub fn buy_or_equip_tool(
    catalog: &GameCatalog,
    state: &GameSaveState,
    tool_id: ToolId,
) -> BuyOrEquipResult {
    let Some(def) = catalog.tool_by_id.get(&tool_id) else {
        return BuyOrEquipResult {
            ok: false,
            bought: false,
            state: state.clone(),
        };
    };

    if state.unlocked_tools.contains(&tool_id) {
        if state.tool_id == tool_id {
            return BuyOrEquipResult {
                ok: false,
                bought: false,
                state: state.clone(),
            };
        }
        let mut next_state = state.clone();
        next_state.tool_id = tool_id;
        return BuyOrEquipResult {
            ok: true,
            bought: false,
            state: next_state,
        };
    }

    if state.honey < def.cost {
        return BuyOrEquipResult {
            ok: false,
            bought: false,
            state: state.clone(),
        };
    }

    let mut next_state = state.clone();
    next_state.honey = state.honey - def.cost;
    next_state.tool_id = tool_id;
    next_state.unlocked_tools.push(tool_id);
    next_state.stats.upgrades_bought = state.stats.upgrades_bought + 1;

    BuyOrEquipResult {
        ok: true,
        bought: true,
        state: next_state,
    }
}

fn normalize_angle_diff(a: f64, b: f64) -> f64 {
    let mut d = a - b;
    if !d.is_finite() {
        return d.abs();
    }
    let two_pi = std::f64::consts::PI * 2.0;
    while d > std::f64::consts::PI {
        d -= two_pi;
    }
    while d < -std::f64::consts::PI {
        d += two_pi;
    }
    d.abs()
}

/// Проверяет попадание цветка `(fx, fy)` в геометрическую зону взмаха инструмента (1:1 `isPointInToolZone`).
pub fn is_point_in_tool_zone(
    px: f64,
    py: f64,
    look_angle: f64,
    tool: &ToolDef,
    fx: f64,
    fy: f64,
) -> bool {
    let dx = fx - px;
    let dy = fy - py;
    let dist_sq = dx * dx + dy * dy;
    let max_r = tool.range;
    if dist_sq > max_r * max_r {
        return false;
    }

    if tool.shape == ToolZoneShape::MagnetCircle
        || tool.shape == ToolZoneShape::PulseRing
        || tool.arc_deg >= 360.0
    {
        return true;
    }

    let dist = dist_sq.sqrt();
    let cos_l = look_angle.cos();
    let sin_l = look_angle.sin();
    // Локальные координаты относительно взгляда (forward >= 0 — перед героем, side — боковое смещение)
    let forward = dx * cos_l + dy * sin_l;
    let side = -dx * sin_l + dy * cos_l;

    if tool.id == ToolId::Rake {
        // 4 параллельные полосы зубьев граблей с выносом вперёд + ближний захват
        if dist <= 26.0 {
            return true;
        }
        if forward < 10.0 || forward > max_r {
            return false;
        }
        let lane_spacing = 34.0;
        let mut i = -1.5_f64;
        while i <= 1.5 {
            if (side - i * lane_spacing).abs() <= 13.0 {
                return true;
            }
            i += 1.0;
        }
        return false;
    }

    if tool.id == ToolId::Clippers {
        // Узкие двойные лезвия садовых ножниц
        if dist <= 24.0 {
            return true;
        }
        return forward >= 0.0 && forward <= max_r && side.abs() <= 30.0 + forward * 0.22;
    }

    if tool.id == ToolId::HoneyDipper {
        // Круглая чаша черпака, вынесенная вперёд
        if dist <= 26.0 {
            return true;
        }
        let bowl_cx = cos_l * (max_r * 0.48);
        let bowl_cy = sin_l * (max_r * 0.48);
        let bowl_r = max_r * 0.56;
        return (dx - bowl_cx).hypot(dy - bowl_cy) <= bowl_r;
    }

    if tool.id == ToolId::BubbleWand || tool.id == ToolId::TidePopper {
        // Направленный поток + расширяющаяся гребневая дуга на конце
        if dist <= 26.0 {
            return true;
        }
        let angle_diff = normalize_angle_diff(dy.atan2(dx), look_angle);
        let half_arc_rad = (tool.arc_deg * 0.5).to_radians();
        if angle_diff <= half_arc_rad * 0.72 {
            return true;
        }
        return dist >= max_r * 0.58 && angle_diff <= half_arc_rad * 1.2;
    }

    if tool.shape == ToolZoneShape::ScytheArc {
        // Широкий серп: тонкий у рукояти, широкий дуговой срез на внешней дуге
        if dist <= 28.0 {
            return true;
        }
        let angle_diff = normalize_angle_diff(dy.atan2(dx), look_angle);
        let half_arc_rad = (tool.arc_deg * 0.5).to_radians();
        return dist >= max_r * 0.34 && angle_diff <= half_arc_rad;
    }

    if tool.shape == ToolZoneShape::PetalWave {
        // 5-лепестковый волновой узор вокруг фронта
        if dist <= 30.0 {
            return true;
        }
        let angle_diff = normalize_angle_diff(dy.atan2(dx), look_angle);
        let half_arc_rad = (tool.arc_deg * 0.5).to_radians();
        if angle_diff > half_arc_rad {
            return false;
        }
        let lobe_scale = 0.72 + 0.28 * (angle_diff * 2.5).cos().abs();
        return dist <= max_r * lobe_scale;
    }

    if tool.id == ToolId::Gummyballer {
        // Мармеладный сектор + шаровой удар впереди
        if dist <= 32.0 {
            return true;
        }
        let orb_cx = cos_l * (max_r * 0.62);
        let orb_cy = sin_l * (max_r * 0.62);
        if (dx - orb_cx).hypot(dy - orb_cy) <= max_r * 0.45 {
            return true;
        }
        let angle_diff = normalize_angle_diff(dy.atan2(dx), look_angle);
        let half_arc_rad = (tool.arc_deg * 0.5).to_radians();
        return angle_diff <= half_arc_rad;
    }

    if dist_sq <= 24.0 * 24.0 {
        return true;
    }

    let angle_to_flower = dy.atan2(dx);
    let half_arc_rad = (tool.arc_deg * 0.5).to_radians();
    normalize_angle_diff(angle_to_flower, look_angle) <= half_arc_rad
}

/// Итоговый коэффициент сбора пыльцы от инструмента и постоянных бонусов (1:1 `getGatherCoefficient`).
pub fn get_gather_coefficient(catalog: &GameCatalog, state: &GameSaveState) -> f64 {
    let first_tool_power = catalog.equipment.tools.first().map(|t| t.power).unwrap_or(0.0);
    let tool_power = get_current_tool(catalog, state)
        .map(|t| t.power)
        .unwrap_or(first_tool_power);
    let tool_factor =
        1.0 + (tool_power - first_tool_power) * catalog.constants.tool_coeff_per_power;
    let gifted = get_gifted_bonuses(&state.bees);
    let nectar = get_nectar_bonuses(catalog, Some(state));
    let bq = get_beequip_hive_bonuses(catalog, Some(state));
    let badge = get_badge_bonuses(catalog, Some(state));
    let amulet = get_amulet_bonuses(catalog, Some(state));
    let stickers = get_sticker_stack_bonuses(catalog, Some(state));
    let robo = get_robo_active_run_bonuses(catalog, Some(state));
    let digital = get_digital_drive_bonuses(catalog, Some(state));
    let mastery = get_mastery_rank_summary(catalog, Some(state))
        .map(|m| m.bonuses)
        .unwrap_or_default();
    let gifted_swarm_bonus =
        1.0 + gifted.swarm_unique_gather_bonus + gifted.pollen_bonus + nectar.gather_bonus;
    let gear_bonus = 1.0
        + get_equipment_bonuses(catalog, Some(state)).pollen_bonus
        + bq.pollen_bonus
        + badge.pollen_bonus
        + amulet.pollen_bonus
        + stickers.pollen_bonus
        + robo.pollen_bonus
        + digital.pollen_bonus
        + mastery.pollen_bonus;
    js_round(catalog.constants.base_gather_coeff * tool_factor * gifted_swarm_bonus * gear_bonus * 100.0)
        / 100.0
}

/// Сила одного взмаха инструментом с учётом множителя поля (1:1 `computeToolSwingPower`).
pub fn compute_tool_swing_power(
    catalog: &GameCatalog,
    tool_power: f64,
    gather_coeff: f64,
    field_pollen_mult: f64,
) -> f64 {
    tool_power * gather_coeff * field_pollen_mult * catalog.constants.player_swing_yield_mult
}

/// Описание спринклера по ID (1:1 `getSprinkler`).
pub fn get_sprinkler<'a>(
    catalog: &'a GameCatalog,
    id: Option<SprinklerId>,
) -> Option<&'a SprinklerDef> {
    id.and_then(|sid| catalog.sprinkler_by_id.get(&sid))
}

/// Текущий экипированный спринклер игрока (1:1 `getCurrentSprinkler`).
pub fn get_current_sprinkler<'a>(
    catalog: &'a GameCatalog,
    state: &GameSaveState,
) -> Option<&'a SprinklerDef> {
    get_sprinkler(catalog, state.sprinkler_id)
}

/// Покупает или надевает уже открытый спринклер (1:1 `buyOrEquipSprinkler`).
pub fn buy_or_equip_sprinkler(
    catalog: &GameCatalog,
    state: &GameSaveState,
    sprinkler_id: SprinklerId,
) -> BuyOrEquipResult {
    let Some(def) = catalog.sprinkler_by_id.get(&sprinkler_id) else {
        return BuyOrEquipResult {
            ok: false,
            bought: false,
            state: state.clone(),
        };
    };

    if state.unlocked_sprinklers.contains(&sprinkler_id) {
        if state.sprinkler_id == Some(sprinkler_id) {
            return BuyOrEquipResult {
                ok: false,
                bought: false,
                state: state.clone(),
            };
        }
        let mut next_state = state.clone();
        next_state.sprinkler_id = Some(sprinkler_id);
        return BuyOrEquipResult {
            ok: true,
            bought: false,
            state: next_state,
        };
    }

    if state.honey < def.cost {
        return BuyOrEquipResult {
            ok: false,
            bought: false,
            state: state.clone(),
        };
    }

    let mut next_state = state.clone();
    next_state.honey = state.honey - def.cost;
    next_state.sprinkler_id = Some(sprinkler_id);
    next_state.unlocked_sprinklers.push(sprinkler_id);
    next_state.stats.upgrades_bought = state.stats.upgrades_bought + 1;

    BuyOrEquipResult {
        ok: true,
        bought: true,
        state: next_state,
    }
}

/// Покупает или надевает маску (1:1 `buyOrEquipMask`).
pub fn buy_or_equip_mask(
    catalog: &GameCatalog,
    state: &GameSaveState,
    mask_id: MaskId,
) -> BuyOrEquipResult {
    let Some(def) = catalog.mask_by_id.get(&mask_id) else {
        return BuyOrEquipResult {
            ok: false,
            bought: false,
            state: state.clone(),
        };
    };

    if state.unlocked_masks.contains(&mask_id) {
        if state.mask_id == Some(mask_id) {
            return BuyOrEquipResult {
                ok: false,
                bought: false,
                state: state.clone(),
            };
        }
        let mut next_state = state.clone();
        next_state.mask_id = Some(mask_id);
        return BuyOrEquipResult {
            ok: true,
            bought: false,
            state: next_state,
        };
    }

    if state.honey < def.cost {
        return BuyOrEquipResult {
            ok: false,
            bought: false,
            state: state.clone(),
        };
    }

    let mut next_state = state.clone();
    next_state.honey = state.honey - def.cost;
    next_state.mask_id = Some(mask_id);
    next_state.unlocked_masks.push(mask_id);
    next_state.stats.upgrades_bought = state.stats.upgrades_bought + 1;

    BuyOrEquipResult {
        ok: true,
        bought: true,
        state: next_state,
    }
}

/// Покупает или надевает ботинки (1:1 `buyOrEquipBoots`).
pub fn buy_or_equip_boots(
    catalog: &GameCatalog,
    state: &GameSaveState,
    boots_id: BootsId,
) -> BuyOrEquipResult {
    let Some(def) = catalog.boots_by_id.get(&boots_id) else {
        return BuyOrEquipResult {
            ok: false,
            bought: false,
            state: state.clone(),
        };
    };

    if state.unlocked_boots.contains(&boots_id) {
        if state.boots_id == Some(boots_id) {
            return BuyOrEquipResult {
                ok: false,
                bought: false,
                state: state.clone(),
            };
        }
        let mut next_state = state.clone();
        next_state.boots_id = Some(boots_id);
        return BuyOrEquipResult {
            ok: true,
            bought: false,
            state: next_state,
        };
    }

    if state.honey < def.cost {
        return BuyOrEquipResult {
            ok: false,
            bought: false,
            state: state.clone(),
        };
    }

    let mut next_state = state.clone();
    next_state.honey = state.honey - def.cost;
    next_state.boots_id = Some(boots_id);
    next_state.unlocked_boots.push(boots_id);
    next_state.stats.upgrades_bought = state.stats.upgrades_bought + 1;

    BuyOrEquipResult {
        ok: true,
        bought: true,
        state: next_state,
    }
}

/// Покупает или надевает пояс (1:1 `buyOrEquipBelt`).
pub fn buy_or_equip_belt(
    catalog: &GameCatalog,
    state: &GameSaveState,
    belt_id: BeltId,
) -> BuyOrEquipResult {
    let Some(def) = catalog.belt_by_id.get(&belt_id) else {
        return BuyOrEquipResult {
            ok: false,
            bought: false,
            state: state.clone(),
        };
    };

    if state.unlocked_belts.contains(&belt_id) {
        if state.belt_id == Some(belt_id) {
            return BuyOrEquipResult {
                ok: false,
                bought: false,
                state: state.clone(),
            };
        }
        let mut next_state = state.clone();
        next_state.belt_id = Some(belt_id);
        return BuyOrEquipResult {
            ok: true,
            bought: false,
            state: next_state,
        };
    }

    if state.honey < def.cost {
        return BuyOrEquipResult {
            ok: false,
            bought: false,
            state: state.clone(),
        };
    }

    let mut next_state = state.clone();
    next_state.honey = state.honey - def.cost;
    next_state.belt_id = Some(belt_id);
    next_state.unlocked_belts.push(belt_id);
    next_state.stats.upgrades_bought = state.stats.upgrades_bought + 1;

    BuyOrEquipResult {
        ok: true,
        bought: true,
        state: next_state,
    }
}

/// Покупает или надевает наплечник-гвард (1:1 `buyOrEquipGuard`).
pub fn buy_or_equip_guard(
    catalog: &GameCatalog,
    state: &GameSaveState,
    guard_id: GuardId,
) -> BuyOrEquipResult {
    let Some(def) = catalog.guard_by_id.get(&guard_id) else {
        return BuyOrEquipResult {
            ok: false,
            bought: false,
            state: state.clone(),
        };
    };

    let unlocked_guards = state.unlocked_guards.as_deref().unwrap_or(&[]);
    if unlocked_guards.contains(&guard_id) {
        if state.guard_id == Some(guard_id) {
            return BuyOrEquipResult {
                ok: false,
                bought: false,
                state: state.clone(),
            };
        }
        let mut next_state = state.clone();
        next_state.guard_id = Some(guard_id);
        return BuyOrEquipResult {
            ok: true,
            bought: false,
            state: next_state,
        };
    }

    if state.honey < def.cost {
        return BuyOrEquipResult {
            ok: false,
            bought: false,
            state: state.clone(),
        };
    }

    let mut next_guards = unlocked_guards.to_vec();
    next_guards.push(guard_id);

    let mut next_state = state.clone();
    next_state.honey = state.honey - def.cost;
    next_state.guard_id = Some(guard_id);
    next_state.unlocked_guards = Some(next_guards);
    next_state.stats.upgrades_bought = state.stats.upgrades_bought + 1;

    BuyOrEquipResult {
        ok: true,
        bought: true,
        state: next_state,
    }
}

/// Множитель мёда при конвертации пыльцы (1:1 `getConversionMultiplier`).
pub fn get_conversion_multiplier(
    catalog: &GameCatalog,
    state: &GameSaveState,
    buffs: Option<&ActiveBuffs>,
    now_sec: f64,
) -> f64 {
    let active_synergies = get_active_synergies(catalog, &state.bees);
    let gifted = get_gifted_bonuses(&state.bees);
    let golden_alchemy_bonus = if active_synergies
        .iter()
        .any(|s| s.id == SynergyId::GoldenAlchemy)
    {
        1.2
    } else {
        1.0
    };
    let crimson_cobalt_bonus = if active_synergies
        .iter()
        .any(|s| s.id == SynergyId::CrimsonCobalt)
    {
        1.15
    } else {
        1.0
    };
    let honey_mark_stacks = get_active_buff_stacks(buffs, BuffId::HoneyMark, now_sec);
    let gumdrops_stacks = get_active_buff_stacks(buffs, BuffId::GumdropsBoost, now_sec);
    let buff_mult = (1.0
        + (honey_mark_stacks as f64)
            * catalog.constants.honey_mark_honey_bonus_per_stack
            * (1.0 + gifted.mark_power_bonus))
        * if gumdrops_stacks > 0 { 1.2 } else { 1.0 };
    golden_alchemy_bonus * crimson_cobalt_bonus * buff_mult * (1.0 + gifted.honey_per_pollen_bonus)
}

/// Напрямую начисляет мёд игроку и в статистику (1:1 `addDirectHoney`).
pub fn add_direct_honey(state: &GameSaveState, raw_honey: f64) -> GameSaveState {
    let gained = 0.0_f64.max(js_round(raw_honey));
    if !(gained > 0.0) {
        return state.clone();
    }
    let mut next_state = state.clone();
    next_state.honey = state.honey + gained;
    next_state.stats.total_honey = state.stats.total_honey + gained;
    next_state.stats.run_honey = state.stats.run_honey + gained;
    next_state
}

/// Конвертирует указанное количество пыльцы в мёд (1:1 `convertPollenAmount`).
pub fn convert_pollen_amount(
    catalog: &GameCatalog,
    state: &GameSaveState,
    pollen_to_convert: f64,
    buffs: Option<&ActiveBuffs>,
    now_sec: f64,
) -> ConvertPollenResult {
    let usable = state.pollen.min(0.0_f64.max(pollen_to_convert));
    if usable <= 0.0 {
        return ConvertPollenResult {
            state: state.clone(),
            honey_gained: 0.0,
            pollen_used: 0.0,
        };
    }
    let mult = get_conversion_multiplier(catalog, state, buffs, now_sec);
    let honey_gained = 1.0_f64.max(js_round(usable * mult));
    let remaining_pollen = 0.0_f64.max(state.pollen - usable);

    let mut next_state = state.clone();
    next_state.pollen = if remaining_pollen < 0.05 {
        0.0
    } else {
        remaining_pollen
    };
    next_state.honey = state.honey + honey_gained;
    next_state.stats.total_honey = state.stats.total_honey + honey_gained;
    next_state.stats.run_honey = state.stats.run_honey + honey_gained;
    next_state.stats.converted_honey =
        Some(state.stats.converted_honey.unwrap_or(0.0) + honey_gained);

    ConvertPollenResult {
        state: next_state,
        honey_gained,
        pollen_used: usable,
    }
}

/// Скорость конвертации пыльцы в мёд у улья в единицах в секунду (1:1 `getConvertRatePerSec`).
pub fn get_convert_rate_per_sec(
    catalog: &GameCatalog,
    state: &GameSaveState,
    buffs: Option<&ActiveBuffs>,
    now_sec: f64,
) -> f64 {
    let mut bee_convert_sum = 0.0;
    for b in &state.bees {
        let bee_base = catalog.constants.bee_convert_base
            + (b.level.saturating_sub(1) as f64) * catalog.constants.bee_convert_per_level
            + if b.species_id == BeeSpeciesId::Honey {
                24.0
            } else {
                0.0
            };
        let mut_mult = match &b.mutation {
            Some(m) if m.kind == BeeMutationKind::Convert => 1.0 + m.value_pct / 100.0,
            _ => 1.0,
        };
        let bq_bee_mult = get_bee_beequip_multipliers(catalog, Some(state), &b.uid).convert_mult;
        let tabby_mult = get_tabby_love_multiplier(catalog, b.species_id, Some(state));
        bee_convert_sum += bee_base * mut_mult * bq_bee_mult * tabby_mult;
    }

    let swarm_synergy_bonus =
        1.0 + (state.bees.len() as f64) * catalog.constants.bee_convert_swarm_bonus_per_bee;
    let gifted = get_gifted_bonuses(&state.bees);
    let nectar = get_nectar_bonuses(catalog, Some(state));
    let bq = get_beequip_hive_bonuses(catalog, Some(state));
    let badge = get_badge_bonuses(catalog, Some(state));
    let amulet = get_amulet_bonuses(catalog, Some(state));
    let stickers = get_sticker_stack_bonuses(catalog, Some(state));
    let robo = get_robo_active_run_bonuses(catalog, Some(state));
    let digital = get_digital_drive_bonuses(catalog, Some(state));
    let mastery = get_mastery_rank_summary(catalog, Some(state))
        .map(|m| m.bonuses)
        .unwrap_or_default();
    let gifted_honey_bonus = 1.0 + gifted.convert_rate_bonus + nectar.convert_bonus;

    let honey_mark_stacks = get_active_buff_stacks(buffs, BuffId::HoneyMark, now_sec);
    let seed_stacks = get_active_buff_stacks(buffs, BuffId::SeedBoost, now_sec);
    let enzymes_stacks = get_active_buff_stacks(buffs, BuffId::EnzymesBoost, now_sec);
    let festive_stacks = get_active_buff_stacks(buffs, BuffId::FestiveBlessing, now_sec);
    let smoothie_stacks = get_active_buff_stacks(buffs, BuffId::SuperSmoothieBoost, now_sec);
    let white_drive_stacks = get_active_buff_stacks(buffs, BuffId::WhiteDriveBoost, now_sec);

    let mark_rate_mult = 1.0
        + (honey_mark_stacks as f64)
            * catalog.constants.honey_mark_convert_speed_per_stack
            * (1.0 + gifted.mark_power_bonus)
        + (seed_stacks as f64) * 0.25
        + if enzymes_stacks > 0 { 0.25 } else { 0.0 }
        + if festive_stacks > 0 { 1.0 } else { 0.0 }
        + if smoothie_stacks > 0 { 0.4 } else { 0.0 }
        + if white_drive_stacks > 0 { 0.25 } else { 0.0 };

    let gear_convert_mult = 1.0
        + get_equipment_bonuses(catalog, Some(state)).convert_bonus
        + bq.convert_bonus
        + badge.convert_bonus
        + amulet.convert_bonus
        + stickers.convert_bonus
        + robo.convert_bonus
        + digital.convert_bonus
        + mastery.convert_bonus;

    let base = (catalog.constants.base_convert_rate + bee_convert_sum) * swarm_synergy_bonus;
    js_round(base * mark_rate_mult * gifted_honey_bonus * gear_convert_mult)
}

/// Доля мгновенной конвертации пыльцы заданного цвета (с капом `0.75`, 1:1 `getInstantConversionRatio`).
pub fn get_instant_conversion_ratio(
    catalog: &GameCatalog,
    state: &GameSaveState,
    color: PollenColor,
    buffs: Option<&ActiveBuffs>,
    now_sec: f64,
    field_id: Option<FieldId>,
    now_ms: u64,
) -> f64 {
    let gifted = get_gifted_bonuses(&state.bees);
    let amulet = get_amulet_bonuses(catalog, Some(state));
    let stickers = get_sticker_stack_bonuses(catalog, Some(state));
    let digital = get_digital_drive_bonuses(catalog, Some(state));
    let wind_bonus = field_id
        .map(|fid| get_field_wind_bonus(catalog, Some(state), Some(fid), now_ms).instant_convert_bonus)
        .unwrap_or(0.0);
    let festive_stacks = get_active_buff_stacks(buffs, BuffId::FestiveBlessing, now_sec);
    let color_bonus = match color {
        PollenColor::White => gifted.white_instant_convert_bonus,
        PollenColor::Blue => gifted.blue_instant_convert_bonus,
        PollenColor::Red => gifted.red_instant_convert_bonus,
    };
    0.75_f64.min(
        gifted.instant_convert_bonus
            + color_bonus
            + amulet.instant_convert_ratio
            + stickers.instant_convert_ratio
            + digital.instant_convert_ratio
            + wind_bonus
            + if festive_stacks > 0 { 0.15 } else { 0.0 },
    )
}

/// Сводка боевых и экономических характеристик игрока для HUD и тестов (1:1 `getPlayerStatSummary`).
pub fn get_player_stat_summary(
    catalog: &GameCatalog,
    state: &GameSaveState,
    buffs: Option<&ActiveBuffs>,
    now_sec: f64,
    field_id: Option<FieldId>,
    now_ms: u64,
) -> PlayerStatSummary {
    let total_def_hp = get_total_defense_and_hp_bonuses(catalog, Some(state));
    let gifted = get_gifted_bonuses(&state.bees);
    let haste_stacks = get_active_buff_stacks(buffs, BuffId::Haste, now_sec);
    let oil_stacks = get_active_buff_stacks(buffs, BuffId::OilBoost, now_sec);
    let smoothie_stacks = get_active_buff_stacks(buffs, BuffId::SuperSmoothieBoost, now_sec);
    let glitched_drive_stacks =
        get_active_buff_stacks(buffs, BuffId::GlitchedDriveBoost, now_sec);
    let speed_mult = (1.0 + get_total_speed_bonus(catalog, Some(state)))
        * (1.0
            + (haste_stacks as f64) * catalog.constants.haste_player_speed_per_stack
            + if oil_stacks > 0 { 0.2 } else { 0.0 }
            + if smoothie_stacks > 0 { 0.15 } else { 0.0 }
            + if glitched_drive_stacks > 0 { 0.2 } else { 0.0 })
        * (1.0 + gifted.player_speed_bonus);
    let crit = get_crit_stats(catalog, buffs, &state.bees, now_sec, Some(state));

    // TS-QUIRK: getPlayerStatSummary вызывает getBackpackCapacity(state) без buffs и nowSec.
    let capacity = get_backpack_capacity(catalog, state, None, 0.0);

    PlayerStatSummary {
        capacity,
        convert_rate_per_sec: get_convert_rate_per_sec(catalog, state, buffs, now_sec),
        gather_coeff: get_gather_coefficient(catalog, state),
        white_mult: get_color_pollen_buff_multiplier(
            catalog,
            buffs,
            PollenColor::White,
            now_sec,
            Some(state),
            field_id,
            now_ms,
        ),
        blue_mult: get_color_pollen_buff_multiplier(
            catalog,
            buffs,
            PollenColor::Blue,
            now_sec,
            Some(state),
            field_id,
            now_ms,
        ),
        red_mult: get_color_pollen_buff_multiplier(
            catalog,
            buffs,
            PollenColor::Red,
            now_sec,
            Some(state),
            field_id,
            now_ms,
        ),
        speed_mult,
        attack_mult: get_swarm_attack_multiplier(catalog, buffs, &state.bees, now_sec, Some(state)),
        defense_ratio: total_def_hp.defense_bonus,
        max_hp: 100.0 + total_def_hp.max_hp_bonus,
        crit_chance: crit.crit_chance,
        crit_multiplier: crit.crit_multiplier,
    }
}

/// Добавляет пыльцу одного цвета в рюкзак с учётом вместимости и переполнения (1:1 `addPollen`).
pub fn add_pollen(
    catalog: &GameCatalog,
    state: &GameSaveState,
    raw_pollen: f64,
    color: PollenColor,
    buffs: Option<&ActiveBuffs>,
    now_sec: f64,
) -> AddPollenResult {
    let capacity = get_backpack_capacity(catalog, state, buffs, now_sec);
    let clean_raw = 0.0_f64.max(raw_pollen);
    let space_left = 0.0_f64.max(capacity - state.pollen);
    if clean_raw <= 0.0 || space_left <= 0.0 {
        return AddPollenResult {
            state: state.clone(),
            added: 0.0,
            overflow: clean_raw,
            is_full: state.pollen >= capacity,
        };
    }

    let added = clean_raw.min(space_left);
    let next_pollen = capacity.min(state.pollen + added);
    let overflow = 0.0_f64.max(clean_raw - added);

    let mut next_state = state.clone();
    next_state.pollen = next_pollen;
    next_state.stats.total_pollen = state.stats.total_pollen + added;
    match color {
        PollenColor::White => {
            next_state.stats.pollen_by_color.white = state.stats.pollen_by_color.white + added;
        }
        PollenColor::Blue => {
            next_state.stats.pollen_by_color.blue = state.stats.pollen_by_color.blue + added;
        }
        PollenColor::Red => {
            next_state.stats.pollen_by_color.red = state.stats.pollen_by_color.red + added;
        }
    }

    AddPollenResult {
        state: next_state,
        added,
        overflow,
        is_full: next_pollen >= capacity - 0.01,
    }
}

/// Добавляет пакет разноцветной пыльцы в рюкзак, пропорционально урезая при нехватке места (1:1 `addColoredPollenBatch`).
pub fn add_colored_pollen_batch(
    catalog: &GameCatalog,
    state: &GameSaveState,
    batch: &PollenByColor,
    buffs: Option<&ActiveBuffs>,
    now_sec: f64,
) -> AddColoredPollenBatchResult {
    let w = 0.0_f64.max(batch.white);
    let b = 0.0_f64.max(batch.blue);
    let r = 0.0_f64.max(batch.red);
    let raw_total = w + b + r;
    let capacity = get_backpack_capacity(catalog, state, buffs, now_sec);
    let space_left = 0.0_f64.max(capacity - state.pollen);

    if raw_total <= 0.0 || space_left <= 0.0 {
        return AddColoredPollenBatchResult {
            state: state.clone(),
            added: 0.0,
            added_by_color: PollenByColor::default(),
            is_full: state.pollen >= capacity,
        };
    }

    let ratio = 1.0_f64.min(space_left / raw_total);
    let add_w = w * ratio;
    let add_b = b * ratio;
    let add_r = r * ratio;
    let added = add_w + add_b + add_r;
    let next_pollen = capacity.min(state.pollen + added);

    let mut next_state = state.clone();
    next_state.pollen = next_pollen;
    next_state.stats.total_pollen = state.stats.total_pollen + added;
    next_state.stats.pollen_by_color = PollenByColor {
        white: state.stats.pollen_by_color.white + add_w,
        blue: state.stats.pollen_by_color.blue + add_b,
        red: state.stats.pollen_by_color.red + add_r,
    };

    AddColoredPollenBatchResult {
        state: next_state,
        added,
        added_by_color: PollenByColor {
            white: add_w,
            blue: add_b,
            red: add_r,
        },
        is_full: next_pollen >= capacity - 0.01,
    }
}

/// Счётчики уведомлений-бейджей на вкладках мастерской и HUD (1:1 `getTabBadgeCounts`).
pub fn get_tab_badge_counts(catalog: &GameCatalog, state: &GameSaveState) -> TabBadgeCounts {
    let can_buy_slot = state.hive_slots < catalog.constants.max_hive_slots
        && state.honey >= get_hive_slot_cost(catalog, state.hive_slots);
    let has_free_egg = state.egg_inventory.values().any(|&v| v > 0);
    let can_hatch_in_empty_slot = (state.bees.len() as u32) < state.hive_slots
        && (has_free_egg
            || catalog
                .bees
                .eggs
                .iter()
                .any(|e| state.honey >= get_egg_price(catalog, state, e.id)));
    let can_feed_bee = state.treats > 0
        && state
            .bees
            .iter()
            .any(|b| b.level < catalog.constants.max_bee_level);

    let affordable_tools = catalog
        .equipment
        .tools
        .iter()
        .filter(|t| !state.unlocked_tools.contains(&t.id) && state.honey >= t.cost)
        .count() as u32;
    let affordable_backpacks = catalog
        .equipment
        .backpacks
        .iter()
        .filter(|b| !state.unlocked_backpacks.contains(&b.id) && state.honey >= b.cost)
        .count() as u32;
    let affordable_sprinklers = catalog
        .equipment
        .sprinklers
        .iter()
        .filter(|sp| !state.unlocked_sprinklers.contains(&sp.id) && state.honey >= sp.cost)
        .count() as u32;

    let unlocked_guards = state.unlocked_guards.as_deref().unwrap_or(&[]);
    let affordable_gear = (catalog
        .equipment
        .masks
        .iter()
        .filter(|m| !state.unlocked_masks.contains(&m.id) && state.honey >= m.cost)
        .count()
        + catalog
            .equipment
            .boots
            .iter()
            .filter(|b| !state.unlocked_boots.contains(&b.id) && state.honey >= b.cost)
            .count()
        + catalog
            .equipment
            .belts
            .iter()
            .filter(|b| !state.unlocked_belts.contains(&b.id) && state.honey >= b.cost)
            .count()
        + catalog
            .equipment
            .guards
            .iter()
            .filter(|g| !unlocked_guards.contains(&g.id) && state.honey >= g.cost)
            .count()) as u32;

    let ready_planters = state
        .planters
        .as_deref()
        .unwrap_or(&[])
        .iter()
        .filter(|p| p.duration_sec > 0.0 && p.progress_sec >= p.duration_sec)
        .count() as u32;
    let ready_blender = if is_blender_ready(state.blender_queue.as_ref()) {
        1
    } else {
        0
    };

    let new_locations = get_unlocked_fields(catalog, state)
        .into_iter()
        .filter(|f| !state.seen_fields.contains(&f.id))
        .count() as u32;

    let claimable_badges = get_claimable_badges_count(catalog, Some(state));
    let claimable_milestones =
        get_claimable_meta_milestones_count(catalog, Some(state)).unwrap_or(0) as u32;
    let full_with_converter = if is_backpack_full(catalog, state, None, 0.0)
        && get_item_count(catalog, state, ItemId::MicroConverter) > 0
    {
        1
    } else {
        0
    };

    TabBadgeCounts {
        swarm: (if can_hatch_in_empty_slot { 1 } else { 0 })
            + (if can_buy_slot { 1 } else { 0 })
            + (if can_feed_bee { 1 } else { 0 }),
        shop: affordable_tools
            + affordable_backpacks
            + affordable_sprinklers
            + affordable_gear
            + ready_planters
            + ready_blender,
        inventory: full_with_converter,
        map: new_locations,
        ranks: claimable_badges + claimable_milestones,
        new_locations,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::BTreeMap;

    use crate::catalog::global_catalog;
    use crate::systems::buffs::{
        apply_buff_stack, create_initial_active_buffs, get_buff_hud_entries,
    };
    use crate::systems::items::{create_initial_consumable_items, create_initial_inventory};
    use crate::types::{
        AmuletKind, BeeSpeciesId, EquipmentSetId, EquippedAmuletEntry, FieldId, GameStats,
        NectarKind, OwnedBee, PartialAmuletBonuses, PollenByColor,
    };

    fn make_test_state() -> GameSaveState {
        GameSaveState {
            save_version: 10,
            last_saved_at_ms: Some(10_000),
            honey: 0.0,
            pollen: 0.0,
            tickets: 5.0,
            backpack_id: BackpackId::Pouch,
            unlocked_backpacks: vec![BackpackId::Pouch],
            tool_id: ToolId::Scoop,
            unlocked_tools: vec![ToolId::Scoop],
            sprinkler_id: None,
            unlocked_sprinklers: Vec::new(),
            mask_id: None,
            unlocked_masks: Vec::new(),
            boots_id: None,
            unlocked_boots: Vec::new(),
            belt_id: None,
            unlocked_belts: Vec::new(),
            guard_id: None,
            unlocked_guards: Some(Vec::new()),
            hive_slots: 10,
            treats: 5,
            star_treats: 0,
            egg_inventory: BTreeMap::new(),
            items: create_initial_consumable_items(),
            inventory: create_initial_inventory(),
            bees: vec![OwnedBee {
                uid: "b-0".to_string(),
                species_id: BeeSpeciesId::Basic,
                level: 1,
                xp: Some(0.0),
                hive_slot: Some(0),
                gifted: None,
                mutation: None,
                radioactive: None,
            }],
            purchased_event_bees: Some(Vec::new()),
            tabby_love_stacks: Some(0),
            amulets: Some(BTreeMap::new()),
            field_id: FieldId::Dandelion,
            discovered_fields: vec![FieldId::Dandelion, FieldId::Sunflower],
            seen_fields: vec![FieldId::Dandelion, FieldId::Sunflower],
            field_booster_field_id: None,
            field_booster_extra_field_id: None,
            field_booster_mult: None,
            hotbar_slots: None,
            blender_queue: None,
            planters: Some(Vec::new()),
            nectars: Some(BTreeMap::new()),
            events: None,
            beequips: Some(Vec::new()),
            achievements: None,
            cogs: Some(0),
            robo_challenge: None,
            stickers: None,
            wind_shrine: None,
            stats: GameStats {
                pollen_by_color: PollenByColor::default(),
                ..GameStats::default()
            },
            muted: false,
            screen_shake: Some(true),
            click_to_move: Some(false),
        }
    }

    #[test]
    fn buying_and_equipping_backpacks_scales_capacity_x3_5_per_tier() {
        // Из `src/game/logic.test.ts` L351-373
        let cat = global_catalog().expect("catalog");
        let mut s = make_test_state();
        s.honey = 200_000_000.0;

        for i in 1..cat.equipment.backpacks.len() {
            let prev_cap = cat.equipment.backpacks[i - 1].capacity;
            let cur = &cat.equipment.backpacks[i];
            let ratio = cur.capacity / prev_cap;
            assert!(
                (3.5..=4.5).contains(&ratio),
                "{:?} ratio should be x3.5..4.5, got {ratio}",
                cur.id
            );
            let res = buy_or_equip_backpack(cat, &s, cur.id);
            assert!(res.ok);
            assert!(res.bought);
            s = res.state;
            assert_eq!(get_backpack_capacity(cat, &s, None, 0.0), cur.capacity);
        }

        let equip_jar = buy_or_equip_backpack(cat, &s, BackpackId::Jar);
        assert!(equip_jar.ok);
        assert!(!equip_jar.bought);
        assert_eq!(
            get_backpack_capacity(cat, &equip_jar.state, None, 0.0),
            750.0
        );
    }

    #[test]
    fn tools_buy_equip_scale_gather_coefficient_and_match_directional_shapes() {
        // Из `src/game/logic.test.ts` L375-389
        let cat = global_catalog().expect("catalog");
        let mut s = make_test_state();
        s.honey = 5000.0;

        let rake_res = buy_or_equip_tool(cat, &s, ToolId::Rake);
        assert!(rake_res.ok);
        assert!(rake_res.bought);
        assert!(get_gather_coefficient(cat, &rake_res.state) > get_gather_coefficient(cat, &s));

        let scoop = &cat.equipment.tools[0];
        assert!(is_point_in_tool_zone(0.0, 0.0, 0.0, scoop, 60.0, 0.0));
        assert!(!is_point_in_tool_zone(0.0, 0.0, 0.0, scoop, -60.0, 0.0));

        let magnet = cat
            .equipment
            .tools
            .iter()
            .find(|t| t.id == ToolId::Magnet)
            .expect("magnet");
        assert!(is_point_in_tool_zone(0.0, 0.0, 0.0, magnet, -90.0, 0.0));
        assert!(is_point_in_tool_zone(0.0, 0.0, 0.0, magnet, 0.0, 100.0));
    }

    #[test]
    fn sprinklers_buy_equip_and_increase_placed_limit_across_4_tiers() {
        // Из `src/game/logic.test.ts` L681-697
        let cat = global_catalog().expect("catalog");
        let mut s = make_test_state();
        s.honey = 500_000.0;
        assert_eq!(get_current_sprinkler(cat, &s), None);

        for sp in &cat.equipment.sprinklers {
            let res = buy_or_equip_sprinkler(cat, &s, sp.id);
            assert!(res.ok);
            assert!(res.bought);
            s = res.state;
            assert_eq!(get_current_sprinkler(cat, &s).map(|x| x.id), Some(sp.id));
        }

        let equip_basic = buy_or_equip_sprinkler(cat, &s, SprinklerId::BasicSprinkler);
        assert!(equip_basic.ok);
        assert!(!equip_basic.bought);
        assert_eq!(
            get_current_sprinkler(cat, &equip_basic.state).map(|x| x.max_placed),
            Some(1)
        );
    }

    #[test]
    fn phase_5_gear_buy_equip_clamps_defense_and_scales_gather_and_capacity() {
        // Из `src/game/logic.test.ts` L822-875 (часть SYS-ECONOMY-1)
        let cat = global_catalog().expect("catalog");
        let mut s = make_test_state();
        s.honey = 1_000_000.0;

        let base_cap = get_backpack_capacity(cat, &s, None, 0.0);
        let base_gather = get_gather_coefficient(cat, &s);

        let broke = buy_or_equip_mask(cat, &make_test_state(), MaskId::GummyMask);
        assert!(!broke.ok);

        let mask_res = buy_or_equip_mask(cat, &s, MaskId::GummyMask);
        assert!(mask_res.ok && mask_res.bought);
        s = mask_res.state;

        let boots_res = buy_or_equip_boots(cat, &s, BootsId::CoconutClogs);
        assert!(boots_res.ok && boots_res.bought);
        s = boots_res.state;

        let belt_res = buy_or_equip_belt(cat, &s, BeltId::PetalBelt);
        assert!(belt_res.ok && belt_res.bought);
        s = belt_res.state;

        assert_eq!(s.stats.upgrades_bought, 3);

        let fire_res = buy_or_equip_mask(cat, &s, MaskId::FireMask);
        assert!(fire_res.ok && fire_res.bought);
        s = fire_res.state;
        let honey_before_switch = s.honey;

        let switch_back = buy_or_equip_mask(cat, &s, MaskId::GummyMask);
        assert!(switch_back.ok && !switch_back.bought);
        assert_eq!(switch_back.state.honey, honey_before_switch);
        s = switch_back.state;

        let bonuses = get_equipment_bonuses(cat, Some(&s));
        assert!(bonuses.capacity_bonus > 0.0);
        assert!(bonuses.defense_bonus > 0.0 && bonuses.defense_bonus <= 0.68);
        assert_eq!(
            bonuses.max_hp_bonus,
            js_round(bonuses.defense_bonus * 120.0)
        );
        assert!(get_backpack_capacity(cat, &s, None, 0.0) > base_cap);
        assert!(get_gather_coefficient(cat, &s) > base_gather);
    }

    #[test]
    fn custom_per_tool_farming_patterns_match_all_shapes() {
        // Из `src/game/logic.test.ts` L2672-2698
        let cat = global_catalog().expect("catalog");
        let find_tool = |id: ToolId| {
            cat.equipment
                .tools
                .iter()
                .find(|t| t.id == id)
                .expect("tool")
        };

        let rake = find_tool(ToolId::Rake);
        assert!(is_point_in_tool_zone(0.0, 0.0, 0.0, rake, 60.0, 17.0));
        assert!(!is_point_in_tool_zone(0.0, 0.0, 0.0, rake, 60.0, 0.0));
        assert!(!is_point_in_tool_zone(0.0, 0.0, 0.0, rake, -60.0, 0.0));

        let clippers = find_tool(ToolId::Clippers);
        assert!(is_point_in_tool_zone(0.0, 0.0, 0.0, clippers, 55.0, 10.0));
        assert!(!is_point_in_tool_zone(0.0, 0.0, 0.0, clippers, 55.0, 80.0));

        let dipper = find_tool(ToolId::HoneyDipper);
        assert!(is_point_in_tool_zone(
            0.0,
            0.0,
            0.0,
            dipper,
            dipper.range * 0.5,
            0.0
        ));
        assert!(!is_point_in_tool_zone(
            0.0,
            0.0,
            0.0,
            dipper,
            -dipper.range * 0.5,
            0.0
        ));

        let scythe = find_tool(ToolId::Scythe);
        assert!(is_point_in_tool_zone(
            0.0,
            0.0,
            0.0,
            scythe,
            scythe.range * 0.75,
            0.0
        ));
        assert!(!is_point_in_tool_zone(
            0.0,
            0.0,
            0.0,
            scythe,
            scythe.range * 0.25,
            0.0
        ));

        let petal = find_tool(ToolId::PetalWand);
        assert!(is_point_in_tool_zone(
            0.0,
            0.0,
            0.0,
            petal,
            petal.range * 0.85,
            0.0
        ));

        let pulsar = find_tool(ToolId::Pulsar);
        assert!(is_point_in_tool_zone(
            0.0,
            0.0,
            0.0,
            pulsar,
            -pulsar.range * 0.8,
            0.0
        ));
        assert!(is_point_in_tool_zone(
            0.0,
            0.0,
            0.0,
            pulsar,
            0.0,
            pulsar.range * 0.8
        ));
    }

    #[test]
    fn all_9_stacking_buff_tokens_and_crit_stats_compute_cleanly() {
        // Из `src/game/logic.test.ts` L523-542
        let cat = global_catalog().expect("catalog");
        let mut buffs = create_initial_active_buffs(cat);
        buffs = apply_buff_stack(cat, &buffs, BuffId::Focus, 10.0, None);
        buffs = apply_buff_stack(cat, &buffs, BuffId::Focus, 11.0, None);
        buffs = apply_buff_stack(cat, &buffs, BuffId::Melody, 11.0, None);
        buffs = apply_buff_stack(cat, &buffs, BuffId::BlueBoost, 11.0, None);
        buffs = apply_buff_stack(cat, &buffs, BuffId::PollenMark, 11.0, None);
        buffs = apply_buff_stack(cat, &buffs, BuffId::Inspire, 11.0, None);

        let entries = get_buff_hud_entries(cat, &buffs, 12.0);
        assert_eq!(entries.len(), 5);

        let state = make_test_state();
        let crit = get_crit_stats(cat, Some(&buffs), &state.bees, 12.0, None);
        assert!(crit.crit_chance > 0.1);
        assert!(crit.crit_multiplier >= 2.5);

        let blue_mult =
            get_color_pollen_buff_multiplier(cat, Some(&buffs), PollenColor::Blue, 12.0, None, None, 10_000);
        let red_mult =
            get_color_pollen_buff_multiplier(cat, Some(&buffs), PollenColor::Red, 12.0, None, None, 10_000);
        assert!(blue_mult > red_mult);
    }

    #[test]
    fn phase_5_equipment_set_bonuses_and_nectar_economy_multipliers() {
        // Из `src/game/logic.test.ts` L1891-1896 и L1293-1298
        let cat = global_catalog().expect("catalog");
        let mut s = make_test_state();
        s.honey = 500_000_000.0;
        s = buy_or_equip_mask(cat, &s, MaskId::DemonMask).state;
        s = buy_or_equip_guard(cat, &s, GuardId::CrimsonGuard).state;
        s = buy_or_equip_boots(cat, &s, BootsId::GummyBoots).state;
        s = buy_or_equip_belt(cat, &s, BeltId::CoconutBelt).state;

        let active_sets = get_active_equipment_sets(cat, Some(&s));
        assert!(active_sets
            .iter()
            .any(|set_def| set_def.id == EquipmentSetId::FireSet));
        let bonuses_with_set = get_equipment_bonuses(cat, Some(&s));
        assert!(bonuses_with_set.red_pollen_bonus >= 0.9 + 0.6 + 0.25);
        assert!(get_total_speed_bonus(cat, Some(&s)) > 0.0);
        let def_hp = get_total_defense_and_hp_bonuses(cat, Some(&s));
        assert!(def_hp.defense_bonus > 0.0 && def_hp.defense_bonus <= 0.72);
        assert_eq!(def_hp.max_hp_bonus, js_round(def_hp.defense_bonus * 120.0));

        let base = make_test_state();
        let mut nectar_state = make_test_state();
        let mut nectars = BTreeMap::new();
        nectars.insert(NectarKind::Comforting, cat.planters.nectar_cap_sec);
        nectars.insert(NectarKind::Refreshing, 1800.0);
        nectars.insert(NectarKind::Satisfying, cat.planters.nectar_cap_sec);
        nectars.insert(NectarKind::Motivating, cat.planters.nectar_cap_sec);
        nectars.insert(NectarKind::Invigorating, cat.planters.nectar_cap_sec);
        nectar_state.nectars = Some(nectars);

        assert!(
            get_color_pollen_buff_multiplier(cat, None, PollenColor::Red, 0.0, Some(&nectar_state), None, 0)
                > get_color_pollen_buff_multiplier(cat, None, PollenColor::Red, 0.0, Some(&base), None, 0)
        );
        assert!(
            get_color_pollen_buff_multiplier(cat, None, PollenColor::Blue, 0.0, Some(&nectar_state), None, 0)
                > get_color_pollen_buff_multiplier(cat, None, PollenColor::Blue, 0.0, Some(&base), None, 0)
        );
        assert!(
            get_color_pollen_buff_multiplier(cat, None, PollenColor::White, 0.0, Some(&nectar_state), None, 0)
                > get_color_pollen_buff_multiplier(cat, None, PollenColor::White, 0.0, Some(&base), None, 0)
        );
        assert!(
            get_swarm_attack_multiplier(cat, None, &nectar_state.bees, 0.0, Some(&nectar_state))
                > get_swarm_attack_multiplier(cat, None, &base.bees, 0.0, Some(&base))
        );
    }

    #[test]
    fn k1_k4_unified_pollen_multiplier_breakdown_enforces_caps_and_locality() {
        // Из `src/game/logic.test.ts` L3101-3170 и L3203-3221
        let cat = global_catalog().expect("catalog");
        let base_state = make_test_state();
        let empty_bd = get_pollen_multiplier_breakdown(
            cat,
            Some(&base_state),
            None,
            PollenColor::Red,
            100.0,
            Some(FieldId::Mushroom),
            10_000,
        );
        assert_eq!(empty_bd.total, 1.0);
        assert_eq!(empty_bd.categories.len(), 3);
        assert!(!empty_bd.diminishing_applied);

        let mut buffs = create_initial_active_buffs(cat);
        buffs = apply_buff_stack(cat, &buffs, BuffId::FieldBoost, 100.0, Some(120.0));
        let mut boosted_state = base_state.clone();
        boosted_state.mask_id = Some(MaskId::DemonMask);
        boosted_state.unlocked_masks = vec![MaskId::DemonMask];
        boosted_state.field_booster_field_id = Some(FieldId::Rose);
        boosted_state.field_booster_mult = Some(3.0);

        let rose_bd = get_pollen_multiplier_breakdown(
            cat,
            Some(&boosted_state),
            Some(&buffs),
            PollenColor::Red,
            110.0,
            Some(FieldId::Rose),
            10_000,
        );
        let mush_bd = get_pollen_multiplier_breakdown(
            cat,
            Some(&boosted_state),
            Some(&buffs),
            PollenColor::Red,
            110.0,
            Some(FieldId::Mushroom),
            10_000,
        );
        assert!(rose_bd.total > mush_bd.total);
        assert_eq!(
            rose_bd.total,
            get_color_pollen_buff_multiplier(
                cat,
                Some(&buffs),
                PollenColor::Red,
                110.0,
                Some(&boosted_state),
                Some(FieldId::Rose),
                10_000,
            )
        );
        assert!(rose_bd
            .categories
            .iter()
            .find(|c| c.id == PollenMultiplierCategoryId::Field)
            .expect("field cat")
            .parts
            .iter()
            .any(|p| p.id == "field_boost"));
        assert!(!mush_bd
            .categories
            .iter()
            .find(|c| c.id == PollenMultiplierCategoryId::Field)
            .expect("field cat")
            .parts
            .iter()
            .any(|p| p.id == "field_boost"));

        for i in 0..10 {
            buffs = apply_buff_stack(cat, &buffs, BuffId::RedBoost, 100.0 + (i as f64), None);
        }
        for i in 0..5 {
            buffs = apply_buff_stack(cat, &buffs, BuffId::PollenMark, 105.0 + (i as f64), None);
        }
        buffs = apply_buff_stack(cat, &buffs, BuffId::Inspire, 109.0, None);
        buffs = apply_buff_stack(cat, &buffs, BuffId::RedExtractBoost, 109.0, None);
        buffs = apply_buff_stack(cat, &buffs, BuffId::OilBoost, 109.0, None);
        buffs = apply_buff_stack(cat, &buffs, BuffId::EnzymesBoost, 109.0, None);
        buffs = apply_buff_stack(cat, &buffs, BuffId::SuperSmoothieBoost, 109.0, None);
        buffs = apply_buff_stack(cat, &buffs, BuffId::GlitchedDriveBoost, 109.0, None);
        buffs = apply_buff_stack(cat, &buffs, BuffId::RedDriveBoost, 109.0, None);

        let mut maxed_state = boosted_state.clone();
        let mut nectars = BTreeMap::new();
        nectars.insert(NectarKind::Invigorating, cat.planters.nectar_cap_sec);
        nectars.insert(NectarKind::Motivating, cat.planters.nectar_cap_sec);
        maxed_state.nectars = Some(nectars);
        let mut amulets = BTreeMap::new();
        amulets.insert(
            AmuletKind::Ant,
            EquippedAmuletEntry {
                kind: AmuletKind::Ant,
                tier: 5,
                tier_name: "Supreme".to_string(),
                rolls: 1,
                bonuses: PartialAmuletBonuses {
                    red_pollen_bonus: Some(1.5),
                    crit_chance_bonus: Some(0.05),
                    ..PartialAmuletBonuses::default()
                },
            },
        );
        maxed_state.amulets = Some(amulets);

        let maxed_bd = get_pollen_multiplier_breakdown(
            cat,
            Some(&maxed_state),
            Some(&buffs),
            PollenColor::Red,
            110.0,
            Some(FieldId::Rose),
            10_000,
        );
        let color_cat = maxed_bd
            .categories
            .iter()
            .find(|c| c.id == PollenMultiplierCategoryId::Color)
            .expect("color cat");
        let marks_cat = maxed_bd
            .categories
            .iter()
            .find(|c| c.id == PollenMultiplierCategoryId::Marks)
            .expect("marks cat");
        assert!(color_cat.mult <= cat.constants.pollen_color_category_cap + 1e-9);
        assert!(marks_cat.mult <= cat.constants.pollen_marks_category_cap + 1e-9);
        assert!(maxed_bd.raw_total > cat.constants.pollen_buff_soft_cap);
        assert!(maxed_bd.diminishing_applied);
        assert!(
            maxed_bd.total > cat.constants.pollen_buff_soft_cap
                && maxed_bd.total < cat.constants.pollen_buff_overall_cap
        );

        // Crit chance cap honored even with stacked focus + gifted looker + amulet (L3203-3221)
        let mut crit_buffs = create_initial_active_buffs(cat);
        for i in 0..10 {
            crit_buffs = apply_buff_stack(cat, &crit_buffs, BuffId::Focus, 50.0 + (i as f64), None);
        }
        let mut crit_state = make_test_state();
        let mut crit_amulets = BTreeMap::new();
        crit_amulets.insert(
            AmuletKind::Ant,
            EquippedAmuletEntry {
                kind: AmuletKind::Ant,
                tier: 5,
                tier_name: "Supreme".to_string(),
                rolls: 1,
                bonuses: PartialAmuletBonuses {
                    crit_chance_bonus: Some(0.5),
                    ..PartialAmuletBonuses::default()
                },
            },
        );
        crit_state.amulets = Some(crit_amulets);
        let full_crit = get_crit_stats(
            cat,
            Some(&crit_buffs),
            &[OwnedBee {
                uid: "lk".to_string(),
                species_id: BeeSpeciesId::Looker,
                level: 10,
                xp: Some(0.0),
                hive_slot: Some(0),
                gifted: Some(true),
                mutation: None,
                radioactive: None,
            }],
            55.0,
            Some(&crit_state),
        );
        assert!(full_crit.crit_chance <= cat.constants.crit_chance_cap + 1e-9);
    }

    #[test]
    fn backpack_capacity_starts_at_200_and_stops_gathering_when_full() {
        // Из `src/game/logic.test.ts` L315-337
        let cat = global_catalog().expect("catalog");
        let s = make_test_state();
        assert_eq!(get_backpack_capacity(cat, &s, None, 0.0), 200.0);
        assert!(!is_backpack_full(cat, &s, None, 0.0));

        let r1 = add_pollen(cat, &s, 140.0, PollenColor::White, None, 0.0);
        assert_eq!(r1.added, 140.0);
        assert_eq!(r1.state.pollen, 140.0);
        assert_eq!(r1.state.stats.pollen_by_color.white, 140.0);
        assert!(!r1.is_full);

        let r2 = add_pollen(cat, &r1.state, 100.0, PollenColor::Blue, None, 0.0);
        assert_eq!(r2.added, 60.0);
        assert_eq!(r2.overflow, 40.0);
        assert_eq!(r2.state.pollen, 200.0);
        assert_eq!(r2.state.stats.pollen_by_color.blue, 60.0);
        assert!(r2.is_full);
        assert!(is_backpack_full(cat, &r2.state, None, 0.0));

        let r3 = add_pollen(cat, &r2.state, 50.0, PollenColor::Red, None, 0.0);
        assert_eq!(r3.added, 0.0);
        assert_eq!(r3.state.pollen, 200.0);
    }

    #[test]
    fn colored_pollen_batch_tracks_white_blue_red_accurately_and_clamps_proportionally_at_capacity()
    {
        // Из `src/game/logic.test.ts` L339-349
        let cat = global_catalog().expect("catalog");
        let mut s = make_test_state();
        s.pollen = 150.0;

        let res = add_colored_pollen_batch(
            cat,
            &s,
            &PollenByColor {
                white: 40.0,
                blue: 40.0,
                red: 20.0,
            },
            None,
            0.0,
        );
        assert_eq!(js_round(res.added), 50.0);
        assert_eq!(js_round(res.added_by_color.white), 20.0);
        assert_eq!(js_round(res.added_by_color.blue), 20.0);
        assert_eq!(js_round(res.added_by_color.red), 10.0);
        assert!(res.is_full);
    }

    #[test]
    fn hive_conversion_rate_and_pollen_to_honey_conversion_scale_with_bees_and_honey_mark_stacks()
    {
        // Из `src/game/logic.test.ts` L391-413
        let cat = global_catalog().expect("catalog");
        let mut s = make_test_state();
        s.pollen = 120.0;
        s.honey = 5000.0;
        s.bees.push(OwnedBee {
            uid: "b-honey".to_string(),
            species_id: BeeSpeciesId::Honey,
            level: 1,
            xp: Some(0.0),
            hive_slot: Some(1),
            gifted: None,
            mutation: None,
            radioactive: None,
        });

        let mut buffs = create_initial_active_buffs(cat);
        buffs = apply_buff_stack(cat, &buffs, BuffId::HoneyMark, 10.0, None);
        buffs = apply_buff_stack(cat, &buffs, BuffId::HoneyMark, 11.0, None);
        assert_eq!(
            crate::systems::buffs::get_active_buff_stacks(Some(&buffs), BuffId::HoneyMark, 12.0),
            2
        );
        assert!(
            get_convert_rate_per_sec(cat, &s, Some(&buffs), 12.0)
                > get_convert_rate_per_sec(cat, &s, None, 0.0)
        );

        let conv = convert_pollen_amount(cat, &s, 50.0, Some(&buffs), 12.0);
        assert_eq!(conv.pollen_used, 50.0);
        assert!(conv.honey_gained >= 75.0);
        assert_eq!(conv.state.pollen, 70.0);
    }

    #[test]
    fn phase_5_stat_summary_convert_rate_and_tab_badges_update_with_gear() {
        // Из `src/game/logic.test.ts` L828-890 (часть SYS-ECONOMY-3)
        let cat = global_catalog().expect("catalog");
        let base_s = make_test_state();
        let base_convert = get_convert_rate_per_sec(cat, &base_s, None, 0.0);
        let base_summary = get_player_stat_summary(cat, &base_s, None, 0.0, None, 10_000);

        let mut s = base_s.clone();
        s.honey = 1_000_000.0;
        s = buy_or_equip_mask(cat, &s, MaskId::GummyMask).state;
        s = buy_or_equip_boots(cat, &s, BootsId::CoconutClogs).state;
        s = buy_or_equip_belt(cat, &s, BeltId::PetalBelt).state;

        assert!(get_convert_rate_per_sec(cat, &s, None, 0.0) > base_convert);

        let buffs = create_initial_active_buffs(cat);
        let summary = get_player_stat_summary(cat, &s, Some(&buffs), 0.0, None, 10_000);
        assert!(summary.speed_mult > base_summary.speed_mult);
        assert!(summary.max_hp > 100.0);
        assert!(summary.attack_mult > base_summary.attack_mult);
        assert!(summary.white_mult > base_summary.white_mult);

        let mut affordable_state = make_test_state();
        affordable_state.honey = 25_000.0;
        let affordable = get_tab_badge_counts(cat, &affordable_state);
        assert!(affordable.shop > 0);
    }

    #[test]
    fn get_backpack_capacity_is_backpack_full_add_pollen_and_add_colored_pollen_batch_agree_with_active_capacity_buffs(
    ) {
        // Из `src/game/logic.test.ts` L2770-2795
        let cat = global_catalog().expect("catalog");
        let s = make_test_state();
        let base_cap = get_backpack_capacity(cat, &s, None, 0.0);
        assert_eq!(base_cap, 200.0);

        let mut buffs = create_initial_active_buffs(cat);
        buffs = apply_buff_stack(cat, &buffs, BuffId::BlueDriveBoost, 10.0, None);
        let buffed_cap = get_backpack_capacity(cat, &s, Some(&buffs), 10.0);
        assert_eq!(buffed_cap, 250.0);

        let mut near_base = s.clone();
        near_base.pollen = 200.0;
        assert!(is_backpack_full(cat, &near_base, None, 0.0));
        assert!(!is_backpack_full(cat, &near_base, Some(&buffs), 10.0));

        let batch_res = add_colored_pollen_batch(
            cat,
            &near_base,
            &PollenByColor {
                white: 30.0,
                blue: 10.0,
                red: 0.0,
            },
            Some(&buffs),
            10.0,
        );
        assert_eq!(batch_res.added, 40.0);
        assert_eq!(batch_res.state.pollen, 240.0);
        assert!(!batch_res.is_full);

        let single_res = add_pollen(
            cat,
            &batch_res.state,
            20.0,
            PollenColor::Blue,
            Some(&buffs),
            10.0,
        );
        assert_eq!(single_res.added, 10.0);
        assert_eq!(single_res.overflow, 10.0);
        assert_eq!(single_res.state.pollen, buffed_cap);
        assert!(single_res.is_full);
        assert!(is_backpack_full(cat, &single_res.state, Some(&buffs), 10.0));
    }
}
