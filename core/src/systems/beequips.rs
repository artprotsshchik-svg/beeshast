//! Система биквипов и восков (`src/game/systems/beequips.ts`).

use std::collections::HashSet;

use rand::RngExt;

use crate::catalog::GameCatalog;
use crate::math::js_round;
use crate::systems::items::{add_inventory_item, consume_inventory_item, item_id_as_str};
use crate::types::{
    BeeColor, BeequipDef, BeequipId, BeequipSaveEntry, BeequipStatKey, BeequipStatRoll,
    GameSaveState, ItemId, OwnedBee, WaxItemId,
};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BuyBeequipFailReason {
    Invalid,
    NoHoney,
    StorageFull,
}

#[derive(Debug, Clone, PartialEq)]
pub struct BuyBeequipResult {
    pub ok: bool,
    pub state: GameSaveState,
    pub entry: Option<BeequipSaveEntry>,
    pub reason: Option<BuyBeequipFailReason>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BuyWaxFailReason {
    Invalid,
    NoCurrency,
}

#[derive(Debug, Clone, PartialEq)]
pub struct BuyWaxResult {
    pub ok: bool,
    pub state: GameSaveState,
    pub reason: Option<BuyWaxFailReason>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BeequipCompatFailReason {
    Invalid,
    NeedLevel,
    WrongColor,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct BeequipCompatResult {
    pub ok: bool,
    pub reason: Option<BeequipCompatFailReason>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EquipBeequipFailReason {
    NotFound,
    BeeNotFound,
    NeedLevel,
    WrongColor,
}

#[derive(Debug, Clone, PartialEq)]
pub struct EquipBeequipResult {
    pub ok: bool,
    pub state: GameSaveState,
    pub reason: Option<EquipBeequipFailReason>,
}

#[derive(Debug, Clone, PartialEq)]
pub struct UnequipBeequipResult {
    pub ok: bool,
    pub state: GameSaveState,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WaxApplyFailReason {
    NotFound,
    NoWax,
    MaxLevel,
    AlreadyBase,
}

#[derive(Debug, Clone, PartialEq)]
pub struct WaxApplyResult {
    pub ok: bool,
    pub state: GameSaveState,
    pub upgraded: bool,
    pub reset: bool,
    pub old_level: u32,
    pub new_level: u32,
    pub refunded_soft_wax: u32,
    pub message: String,
    pub reason: Option<WaxApplyFailReason>,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct BeeBeequipMultipliers {
    pub gather_mult: f64,
    pub convert_mult: f64,
    pub attack_mult: f64,
    pub speed_mult: f64,
    pub ability_mult: f64,
}

impl Default for BeeBeequipMultipliers {
    fn default() -> Self {
        Self {
            gather_mult: 1.0,
            convert_mult: 1.0,
            attack_mult: 1.0,
            speed_mult: 1.0,
            ability_mult: 1.0,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct BeequipHiveBonuses {
    pub capacity_bonus: f64,
    pub pollen_bonus: f64,
    pub white_pollen_bonus: f64,
    pub blue_pollen_bonus: f64,
    pub red_pollen_bonus: f64,
    pub convert_bonus: f64,
    pub speed_bonus: f64,
    pub attack_bonus: f64,
    pub defense_bonus: f64,
    pub crit_chance_bonus: f64,
    pub crit_power_bonus: f64,
    pub equipped_count: u32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BeequipSortBy {
    Equipped,
    Level,
    Power,
    Cost,
}

pub fn beequip_id_as_str(id: BeequipId) -> &'static str {
    match id {
        BeequipId::Thimble => "thimble",
        BeequipId::Sweatband => "sweatband",
        BeequipId::PaperAngel => "paper_angel",
        BeequipId::ToyDrum => "toy_drum",
        BeequipId::SmileySticker => "smiley_sticker",
        BeequipId::RoseHeadband => "rose_headband",
        BeequipId::BubbleLight => "bubble_light",
        BeequipId::Icicle => "icicle",
    }
}

pub fn parse_beequip_id(raw: &str) -> Option<BeequipId> {
    match raw {
        "thimble" => Some(BeequipId::Thimble),
        "sweatband" => Some(BeequipId::Sweatband),
        "paper_angel" => Some(BeequipId::PaperAngel),
        "toy_drum" => Some(BeequipId::ToyDrum),
        "smiley_sticker" => Some(BeequipId::SmileySticker),
        "rose_headband" => Some(BeequipId::RoseHeadband),
        "bubble_light" => Some(BeequipId::BubbleLight),
        "icicle" => Some(BeequipId::Icicle),
        _ => None,
    }
}

fn beequip_stat_key_as_str(key: BeequipStatKey) -> &'static str {
    match key {
        BeequipStatKey::BeeGatherBonus => "beeGatherBonus",
        BeequipStatKey::BeeConvertBonus => "beeConvertBonus",
        BeequipStatKey::BeeAttackBonus => "beeAttackBonus",
        BeequipStatKey::BeeSpeedBonus => "beeSpeedBonus",
        BeequipStatKey::BeeAbilityBonus => "beeAbilityBonus",
        BeequipStatKey::PollenBonus => "pollenBonus",
        BeequipStatKey::WhitePollenBonus => "whitePollenBonus",
        BeequipStatKey::BluePollenBonus => "bluePollenBonus",
        BeequipStatKey::RedPollenBonus => "redPollenBonus",
        BeequipStatKey::CapacityBonus => "capacityBonus",
        BeequipStatKey::ConvertBonus => "convertBonus",
        BeequipStatKey::SpeedBonus => "speedBonus",
        BeequipStatKey::AttackBonus => "attackBonus",
        BeequipStatKey::DefenseBonus => "defenseBonus",
        BeequipStatKey::CritChanceBonus => "critChanceBonus",
        BeequipStatKey::CritPowerBonus => "critPowerBonus",
    }
}

/// Множитель характеристик биквипа по уровню (1:1 `getBeequipScale`).
pub fn get_beequip_scale(catalog: &GameCatalog, level: u32) -> f64 {
    let max_level = catalog.beequips.max_beequip_level.max(1);
    let effective_level = if level == 0 { 1 } else { level };
    let clamped = effective_level.min(max_level).max(1);
    1.0 + ((clamped - 1) as f64) * catalog.beequips.beequip_wax_level_scale
}

/// Детерминированная генерация 1–5 случайных роллов статов биквипа (1:1 `generateBeequipRolls`).
pub fn generate_beequip_rolls(
    catalog: &GameCatalog,
    def: &BeequipDef,
    rng_seed: f64,
) -> Vec<BeequipStatRoll> {
    let pool = &catalog.beequips.beequip_roll_pool;
    if pool.is_empty() {
        return Vec::new();
    }

    let mut seed = rng_seed.min(0.9999).max(0.0001);
    let mut next_rand = || -> f64 {
        seed = (seed * 9301.0 + 49297.0) % 233280.0;
        seed / 233280.0
    };

    let raw_count = ((rng_seed * 5.0).floor() as i64) % 5;
    let roll_count = 1 + (raw_count.max(0) as usize);
    let mut used: HashSet<BeequipStatKey> = HashSet::new();
    let mut rolls: Vec<BeequipStatRoll> = Vec::new();

    for i in 0..roll_count {
        if used.len() >= pool.len() {
            break;
        }
        let mut pick_idx = ((next_rand() * (pool.len() as f64)).floor() as usize) % pool.len();
        if i == 0 {
            if let Some(req_color) = def.required_color {
                let color_key = match req_color {
                    BeeColor::Red => BeequipStatKey::RedPollenBonus,
                    BeeColor::Blue => BeequipStatKey::BluePollenBonus,
                    BeeColor::White | BeeColor::Neutral => BeequipStatKey::WhitePollenBonus,
                };
                if let Some(affinity_idx) = pool.iter().position(|p| p.key == color_key) {
                    if next_rand() < 0.65 {
                        pick_idx = affinity_idx;
                    }
                }
            }
        }
        let mut guard = 0;
        while used.contains(&pool[pick_idx].key) && guard < pool.len() {
            pick_idx = (pick_idx + 1) % pool.len();
            guard += 1;
        }
        let spec = &pool[pick_idx];
        used.insert(spec.key);
        let val = js_round((spec.min + next_rand() * (spec.max - spec.min)) * 100.0) / 100.0;
        rolls.push(BeequipStatRoll {
            key: spec.key,
            value: val.max(0.01),
        });
    }
    rolls
}

/// Покупка биквипа за мёд (1:1 `buyBeequip`).
pub fn buy_beequip(
    catalog: &GameCatalog,
    state: &GameSaveState,
    beequip_id: BeequipId,
    now_ms: u64,
    rng_override: Option<f64>,
    rng: &mut impl RngExt,
) -> BuyBeequipResult {
    let Some(def) = catalog.beequip_by_id.get(&beequip_id) else {
        return BuyBeequipResult {
            ok: false,
            state: state.clone(),
            entry: None,
            reason: Some(BuyBeequipFailReason::Invalid),
        };
    };

    let existing = state.beequips.as_deref().unwrap_or(&[]);
    if existing.len() >= catalog.beequips.max_beequip_storage {
        return BuyBeequipResult {
            ok: false,
            state: state.clone(),
            entry: None,
            reason: Some(BuyBeequipFailReason::StorageFull),
        };
    }
    if state.honey < def.cost_honey {
        return BuyBeequipResult {
            ok: false,
            state: state.clone(),
            entry: None,
            reason: Some(BuyBeequipFailReason::NoHoney),
        };
    }

    let rng_val = rng_override.unwrap_or_else(|| rng.random::<f64>());
    let rng_part = (rng_val * 100_000.0).floor() as i64;
    let entry = BeequipSaveEntry {
        uid: format!("bq-{now_ms}-{rng_part}-{}", existing.len() + 1),
        beequip_id: beequip_id_as_str(beequip_id).to_string(),
        equipped_bee_uid: None,
        level: 1,
        rolls: Some(generate_beequip_rolls(catalog, def, rng_val)),
    };

    let mut next_list = existing.to_vec();
    next_list.push(entry.clone());

    let mut next_state = state.clone();
    next_state.honey -= def.cost_honey;
    next_state.beequips = Some(next_list);
    next_state.stats.upgrades_bought += 1;

    BuyBeequipResult {
        ok: true,
        state: next_state,
        entry: Some(entry),
        reason: None,
    }
}

/// Покупка воска за мёд или билеты (1:1 `buyWaxItem`).
pub fn buy_wax_item(
    catalog: &GameCatalog,
    state: &GameSaveState,
    wax_id: WaxItemId,
    amount: i64,
) -> BuyWaxResult {
    let clean_amt = amount.max(1);
    let Some(offer) = catalog.wax_offer_by_id.get(&wax_id) else {
        return BuyWaxResult {
            ok: false,
            state: state.clone(),
            reason: Some(BuyWaxFailReason::Invalid),
        };
    };

    let honey_need = offer.honey_cost.unwrap_or(0.0) * (clean_amt as f64);
    let tickets_need = offer.ticket_cost.unwrap_or(0.0) * (clean_amt as f64);
    if state.honey < honey_need || state.tickets < tickets_need {
        return BuyWaxResult {
            ok: false,
            state: state.clone(),
            reason: Some(BuyWaxFailReason::NoCurrency),
        };
    }

    let mut next = state.clone();
    next.honey -= honey_need;
    next.tickets -= tickets_need;
    next = add_inventory_item(catalog, &next, ItemId::from(wax_id), clean_amt);

    BuyWaxResult {
        ok: true,
        state: next,
        reason: None,
    }
}

/// Проверка совместимости биквипа с пчелой по уровню и цвету (1:1 `canEquipBeequipOnBee`).
pub fn can_equip_beequip_on_bee(
    catalog: &GameCatalog,
    beequip_id: &str,
    bee: &OwnedBee,
) -> BeequipCompatResult {
    let Some(def) = parse_beequip_id(beequip_id).and_then(|id| catalog.beequip_by_id.get(&id))
    else {
        return BeequipCompatResult {
            ok: false,
            reason: Some(BeequipCompatFailReason::Invalid),
        };
    };

    if bee.level < def.min_bee_level {
        return BeequipCompatResult {
            ok: false,
            reason: Some(BeequipCompatFailReason::NeedLevel),
        };
    }

    if let Some(req_color) = def.required_color {
        let Some(sp) = catalog.bee_species.get(&bee.species_id) else {
            return BeequipCompatResult {
                ok: false,
                reason: Some(BeequipCompatFailReason::Invalid),
            };
        };
        if req_color == BeeColor::White {
            if sp.color != BeeColor::White && sp.color != BeeColor::Neutral {
                return BeequipCompatResult {
                    ok: false,
                    reason: Some(BeequipCompatFailReason::WrongColor),
                };
            }
        } else if sp.color != req_color {
            return BeequipCompatResult {
                ok: false,
                reason: Some(BeequipCompatFailReason::WrongColor),
            };
        }
    }

    BeequipCompatResult {
        ok: true,
        reason: None,
    }
}

/// Надевает биквип на пчелу, снимая предыдущий биквип с этой же пчелы (1:1 `equipBeequip`).
pub fn equip_beequip(
    catalog: &GameCatalog,
    state: &GameSaveState,
    beequip_uid: &str,
    bee_uid: &str,
) -> EquipBeequipResult {
    let list = state.beequips.as_deref().unwrap_or(&[]);
    let Some(target) = list.iter().find(|e| e.uid == beequip_uid) else {
        return EquipBeequipResult {
            ok: false,
            state: state.clone(),
            reason: Some(EquipBeequipFailReason::NotFound),
        };
    };

    let Some(bee) = state.bees.iter().find(|b| b.uid == bee_uid) else {
        return EquipBeequipResult {
            ok: false,
            state: state.clone(),
            reason: Some(EquipBeequipFailReason::BeeNotFound),
        };
    };

    let compat = can_equip_beequip_on_bee(catalog, &target.beequip_id, bee);
    if !compat.ok {
        // TS-QUIRK: если `compat.reason === 'invalid'`, `equipBeequip` возвращает `'wrong_color'`.
        let reason = match compat.reason {
            Some(BeequipCompatFailReason::NeedLevel) => EquipBeequipFailReason::NeedLevel,
            _ => EquipBeequipFailReason::WrongColor,
        };
        return EquipBeequipResult {
            ok: false,
            state: state.clone(),
            reason: Some(reason),
        };
    }

    let next_list: Vec<BeequipSaveEntry> = list
        .iter()
        .map(|e| {
            let mut copy = e.clone();
            if copy.uid == beequip_uid {
                copy.equipped_bee_uid = Some(bee_uid.to_string());
            } else if copy.equipped_bee_uid.as_deref() == Some(bee_uid) {
                copy.equipped_bee_uid = None;
            }
            copy
        })
        .collect();

    let mut next_state = state.clone();
    next_state.beequips = Some(next_list);

    EquipBeequipResult {
        ok: true,
        state: next_state,
        reason: None,
    }
}

/// Снимает биквип с пчелы (1:1 `unequipBeequip`).
pub fn unequip_beequip(state: &GameSaveState, beequip_uid: &str) -> UnequipBeequipResult {
    let list = state.beequips.as_deref().unwrap_or(&[]);
    let Some(target) = list.iter().find(|e| e.uid == beequip_uid) else {
        return UnequipBeequipResult {
            ok: false,
            state: state.clone(),
        };
    };
    if target.equipped_bee_uid.is_none() {
        return UnequipBeequipResult {
            ok: false,
            state: state.clone(),
        };
    }

    let next_list: Vec<BeequipSaveEntry> = list
        .iter()
        .map(|e| {
            let mut copy = e.clone();
            if copy.uid == beequip_uid {
                copy.equipped_bee_uid = None;
            }
            copy
        })
        .collect();

    let mut next_state = state.clone();
    next_state.beequips = Some(next_list);

    UnequipBeequipResult {
        ok: true,
        state: next_state,
    }
}

/// Применяет воск к биквипу: апгрейд уровня, реролл статов, сброс или очистка (1:1 `applyWaxToBeequip`).
pub fn apply_wax_to_beequip(
    catalog: &GameCatalog,
    state: &GameSaveState,
    beequip_uid: &str,
    wax_id: WaxItemId,
    rng_override: Option<f64>,
    bonus_rng_override: Option<f64>,
    rng: &mut impl RngExt,
) -> WaxApplyResult {
    let list = state.beequips.as_deref().unwrap_or(&[]);
    let Some(target) = list.iter().find(|e| e.uid == beequip_uid) else {
        return WaxApplyResult {
            ok: false,
            state: state.clone(),
            upgraded: false,
            reset: false,
            old_level: 1,
            new_level: 1,
            refunded_soft_wax: 0,
            message: "Биквип не найден.".to_string(),
            reason: Some(WaxApplyFailReason::NotFound),
        };
    };

    let def = parse_beequip_id(&target.beequip_id).and_then(|id| catalog.beequip_by_id.get(&id));
    let def_name = def.map(|d| d.name.as_str()).unwrap_or("Биквип");
    let wax_item_id = ItemId::from(wax_id);
    let wax_name = catalog
        .equipment
        .unified_item_defs
        .get(&wax_item_id)
        .map(|d| d.name.as_str())
        .unwrap_or_else(|| item_id_as_str(wax_item_id));
    let max_level = catalog.beequips.max_beequip_level.max(1);
    let old_level = target.level.max(1).min(max_level);

    if wax_id == WaxItemId::Turpentine {
        if old_level <= 1 {
            return WaxApplyResult {
                ok: false,
                state: state.clone(),
                upgraded: false,
                reset: false,
                old_level,
                new_level: old_level,
                refunded_soft_wax: 0,
                message: "Биквип уже на базовом Ур. 1.".to_string(),
                reason: Some(WaxApplyFailReason::AlreadyBase),
            };
        }
        let consumed = consume_inventory_item(catalog, state, ItemId::Turpentine, 1);
        if !consumed.ok {
            return WaxApplyResult {
                ok: false,
                state: state.clone(),
                upgraded: false,
                reset: false,
                old_level,
                new_level: old_level,
                refunded_soft_wax: 0,
                message: format!("Нужен {wax_name}."),
                reason: Some(WaxApplyFailReason::NoWax),
            };
        }
        let refunded = old_level - 1;
        let mut next = add_inventory_item(catalog, &consumed.state, ItemId::SoftWax, refunded as i64);
        let next_beequips = next
            .beequips
            .take()
            .unwrap_or_default()
            .into_iter()
            .map(|mut e| {
                if e.uid == beequip_uid {
                    e.level = 1;
                }
                e
            })
            .collect();
        next.beequips = Some(next_beequips);

        return WaxApplyResult {
            ok: true,
            state: next,
            upgraded: false,
            reset: true,
            old_level,
            new_level: 1,
            refunded_soft_wax: refunded,
            message: format!("{def_name} очищен до Ур. 1 (+{refunded} Мягк. воска)!"),
            reason: None,
        };
    }

    if old_level >= max_level && wax_id != WaxItemId::SwirledWax {
        return WaxApplyResult {
            ok: false,
            state: state.clone(),
            upgraded: false,
            reset: false,
            old_level,
            new_level: old_level,
            refunded_soft_wax: 0,
            message: format!("{def_name} уже максимального Ур. {max_level}!"),
            reason: Some(WaxApplyFailReason::MaxLevel),
        };
    }

    let consumed = consume_inventory_item(catalog, state, wax_item_id, 1);
    if !consumed.ok {
        return WaxApplyResult {
            ok: false,
            state: state.clone(),
            upgraded: false,
            reset: false,
            old_level,
            new_level: old_level,
            refunded_soft_wax: 0,
            message: format!("Недостаточно: {wax_name}."),
            reason: Some(WaxApplyFailReason::NoWax),
        };
    }

    let mut new_level = old_level;
    let mut upgraded = false;
    let mut reset = false;
    let mut next_rolls = target.rolls.clone();
    let message: String;

    match wax_id {
        WaxItemId::SoftWax => {
            new_level = max_level.min(old_level + 1);
            upgraded = new_level > old_level;
            message = format!("{def_name}: Мягкий воск → Ур. {new_level}!");
        }
        WaxItemId::HardWax => {
            let rng_val = rng_override.unwrap_or_else(|| rng.random::<f64>());
            let bonus_rng_val = bonus_rng_override.unwrap_or_else(|| rng.random::<f64>());
            if rng_val < 0.75 {
                let jump = if bonus_rng_val < 0.25 { 2 } else { 1 };
                new_level = max_level.min(old_level + jump);
                upgraded = new_level > old_level;
                message = format!(
                    "{def_name}: Твёрдый воск сработал (+{} → Ур. {new_level})!",
                    new_level - old_level
                );
            } else {
                message = format!("{def_name}: Твёрдый воск не сработал (Ур. {old_level}).");
            }
        }
        WaxItemId::SwirledWax => {
            let rng_val = rng_override.unwrap_or_else(|| rng.random::<f64>());
            let bonus_rng_val = bonus_rng_override.unwrap_or_else(|| rng.random::<f64>());
            let jump = if bonus_rng_val < 0.4 { 2 } else { 1 };
            new_level = max_level.min(old_level + jump);
            upgraded = new_level > old_level;
            if let Some(d) = def {
                next_rolls = Some(generate_beequip_rolls(
                    catalog,
                    d,
                    (rng_val * 0.67 + bonus_rng_val * 0.33 + 0.13) % 1.0,
                ));
            }
            message = format!("{def_name}: Витой воск перероллил статы → Ур. {new_level}!");
        }
        WaxItemId::CausticWax => {
            let rng_val = rng_override.unwrap_or_else(|| rng.random::<f64>());
            if rng_val < 0.5 {
                new_level = max_level.min(old_level + 2);
                upgraded = new_level > old_level;
                message = format!("{def_name}: Едкий воск удался! Сразу Ур. {new_level}!");
            } else {
                new_level = 1;
                reset = true;
                message = format!("{def_name}: Едкий воск сжёг покрытие — сброс до Ур. 1.");
            }
        }
        WaxItemId::Turpentine => {
            // Обработано выше, ветка недостижима.
            message = String::new();
        }
    }

    let mut next_state = consumed.state;
    let updated_beequips = next_state
        .beequips
        .take()
        .unwrap_or_default()
        .into_iter()
        .map(|mut e| {
            if e.uid == beequip_uid {
                e.level = new_level;
                if next_rolls.is_some() {
                    e.rolls = next_rolls.clone();
                }
            }
            e
        })
        .collect();
    next_state.beequips = Some(updated_beequips);

    WaxApplyResult {
        ok: true,
        state: next_state,
        upgraded,
        reset,
        old_level,
        new_level,
        refunded_soft_wax: 0,
        message,
        reason: None,
    }
}

/// Возвращает биквип, надетый на указанную пчелу (1:1 `getEquippedBeequipForBee`).
pub fn get_equipped_beequip_for_bee<'a>(
    state: Option<&'a GameSaveState>,
    bee_uid: &str,
) -> Option<&'a BeequipSaveEntry> {
    state?
        .beequips
        .as_deref()?
        .iter()
        .find(|e| e.equipped_bee_uid.as_deref() == Some(bee_uid))
}

/// Личные множители пчелы от надетого биквипа (1:1 `getBeeBeequipMultipliers`).
pub fn get_bee_beequip_multipliers(
    catalog: &GameCatalog,
    state: Option<&GameSaveState>,
    bee_uid: &str,
) -> BeeBeequipMultipliers {
    let Some(entry) = get_equipped_beequip_for_bee(state, bee_uid) else {
        return BeeBeequipMultipliers::default();
    };
    let Some(def) = parse_beequip_id(&entry.beequip_id).and_then(|id| catalog.beequip_by_id.get(&id))
    else {
        return BeeBeequipMultipliers::default();
    };

    let scale = get_beequip_scale(catalog, entry.level);
    let mut gather_bonus = def.bee_gather_bonus.unwrap_or(0.0);
    let mut convert_bonus = def.bee_convert_bonus.unwrap_or(0.0);
    let mut attack_bonus = def.bee_attack_bonus.unwrap_or(0.0);
    let mut speed_bonus = def.bee_speed_bonus.unwrap_or(0.0);
    let mut ability_bonus = def.bee_ability_bonus.unwrap_or(0.0);

    for roll in entry.rolls.as_deref().unwrap_or(&[]) {
        match roll.key {
            BeequipStatKey::BeeGatherBonus => gather_bonus += roll.value,
            BeequipStatKey::BeeConvertBonus => convert_bonus += roll.value,
            BeequipStatKey::BeeAttackBonus => attack_bonus += roll.value,
            BeequipStatKey::BeeSpeedBonus => speed_bonus += roll.value,
            BeequipStatKey::BeeAbilityBonus => ability_bonus += roll.value,
            _ => {}
        }
    }

    BeeBeequipMultipliers {
        gather_mult: 1.0 + gather_bonus * scale,
        convert_mult: 1.0 + convert_bonus * scale,
        attack_mult: 1.0 + attack_bonus * scale,
        speed_mult: 1.0 + speed_bonus * scale,
        ability_mult: 1.0 + ability_bonus * scale,
    }
}

/// Суммарные бонусы улья от всех надетых биквипов (1:1 `getBeequipHiveBonuses`).
pub fn get_beequip_hive_bonuses(
    catalog: &GameCatalog,
    state: Option<&GameSaveState>,
) -> BeequipHiveBonuses {
    let mut out = BeequipHiveBonuses::default();
    let Some(state) = state else {
        return out;
    };
    let Some(beequips) = state.beequips.as_deref() else {
        return out;
    };
    if beequips.is_empty() {
        return out;
    }

    let bee_uid_set: HashSet<&str> = state.bees.iter().map(|b| b.uid.as_str()).collect();
    for entry in beequips {
        let Some(equipped_uid) = entry.equipped_bee_uid.as_deref() else {
            continue;
        };
        if !bee_uid_set.contains(equipped_uid) {
            continue;
        }
        let Some(def) =
            parse_beequip_id(&entry.beequip_id).and_then(|id| catalog.beequip_by_id.get(&id))
        else {
            continue;
        };
        let scale = get_beequip_scale(catalog, entry.level);
        out.equipped_count += 1;
        out.capacity_bonus += def.capacity_bonus.unwrap_or(0.0) * scale;
        out.pollen_bonus += def.pollen_bonus.unwrap_or(0.0) * scale;
        out.white_pollen_bonus += def.white_pollen_bonus.unwrap_or(0.0) * scale;
        out.blue_pollen_bonus += def.blue_pollen_bonus.unwrap_or(0.0) * scale;
        out.red_pollen_bonus += def.red_pollen_bonus.unwrap_or(0.0) * scale;
        out.convert_bonus += def.convert_bonus.unwrap_or(0.0) * scale;
        out.speed_bonus += def.speed_bonus.unwrap_or(0.0) * scale;
        out.attack_bonus += def.attack_bonus.unwrap_or(0.0) * scale;
        out.defense_bonus += def.defense_bonus.unwrap_or(0.0) * scale;
        out.crit_chance_bonus += def.crit_chance_bonus.unwrap_or(0.0) * scale;
        out.crit_power_bonus += def.crit_power_bonus.unwrap_or(0.0) * scale;

        for roll in entry.rolls.as_deref().unwrap_or(&[]) {
            let v = roll.value * scale;
            match roll.key {
                BeequipStatKey::CapacityBonus => out.capacity_bonus += v,
                BeequipStatKey::PollenBonus => out.pollen_bonus += v,
                BeequipStatKey::WhitePollenBonus => out.white_pollen_bonus += v,
                BeequipStatKey::BluePollenBonus => out.blue_pollen_bonus += v,
                BeequipStatKey::RedPollenBonus => out.red_pollen_bonus += v,
                BeequipStatKey::ConvertBonus => out.convert_bonus += v,
                BeequipStatKey::SpeedBonus => out.speed_bonus += v,
                BeequipStatKey::AttackBonus => out.attack_bonus += v,
                BeequipStatKey::DefenseBonus => out.defense_bonus += v,
                BeequipStatKey::CritChanceBonus => out.crit_chance_bonus += v,
                BeequipStatKey::CritPowerBonus => out.crit_power_bonus += v,
                BeequipStatKey::BeeGatherBonus
                | BeequipStatKey::BeeConvertBonus
                | BeequipStatKey::BeeAttackBonus
                | BeequipStatKey::BeeSpeedBonus
                | BeequipStatKey::BeeAbilityBonus => {}
            }
        }
    }
    out
}

/// Текстовая сводка бонусов биквипа и его роллов (1:1 `formatBeequipBonusSummary`).
pub fn format_beequip_bonus_summary(
    catalog: &GameCatalog,
    def: &BeequipDef,
    level: u32,
    rolls: Option<&[BeequipStatRoll]>,
) -> String {
    let scale = get_beequip_scale(catalog, level);
    let pct = |v: f64| -> f64 {
        let r = js_round(v * scale * 100.0);
        if r == 0.0 { 0.0 } else { r }
    };

    let mut parts: Vec<String> = Vec::new();
    let mut push_if = |opt: Option<f64>, label: &str| {
        if let Some(v) = opt {
            if v != 0.0 {
                parts.push(format!("+{}% {label}", pct(v)));
            }
        }
    };

    push_if(def.bee_gather_bonus, "сбор пчелы");
    push_if(def.bee_attack_bonus, "урон пчелы");
    push_if(def.bee_speed_bonus, "скорость пчелы");
    push_if(def.bee_convert_bonus, "конв. пчелы");
    push_if(def.bee_ability_bonus, "жетоны");
    push_if(def.capacity_bonus, "вместимость");
    push_if(def.pollen_bonus, "пыльца");
    push_if(def.white_pollen_bonus, "белая");
    push_if(def.blue_pollen_bonus, "синяя");
    push_if(def.red_pollen_bonus, "красная");
    push_if(def.convert_bonus, "конв. улья");
    push_if(def.speed_bonus, "бег");
    push_if(def.attack_bonus, "урон роя");
    push_if(def.defense_bonus, "защита");
    push_if(def.crit_chance_bonus, "крит");
    push_if(def.crit_power_bonus, "сила крита");

    if let Some(roll_list) = rolls {
        for r in roll_list {
            let label = catalog
                .beequips
                .beequip_stat_label
                .get(&r.key)
                .map(String::as_str)
                .unwrap_or_else(|| beequip_stat_key_as_str(r.key));
            parts.push(format!("+{}% {label}", pct(r.value)));
        }
    }

    parts.join(" · ")
}

/// Оценка силы биквипа для сортировки (1:1 `getBeequipPowerScore`).
pub fn get_beequip_power_score(catalog: &GameCatalog, entry: &BeequipSaveEntry) -> f64 {
    let def = parse_beequip_id(&entry.beequip_id).and_then(|id| catalog.beequip_by_id.get(&id));
    let scale = get_beequip_scale(catalog, entry.level);
    let roll_sum: f64 = entry
        .rolls
        .as_deref()
        .unwrap_or(&[])
        .iter()
        .map(|r| r.value)
        .sum();
    let base_sum = if let Some(d) = def {
        d.bee_gather_bonus.unwrap_or(0.0)
            + d.bee_attack_bonus.unwrap_or(0.0)
            + d.pollen_bonus.unwrap_or(0.0)
            + d.capacity_bonus.unwrap_or(0.0)
            + d.convert_bonus.unwrap_or(0.0)
            + d.red_pollen_bonus.unwrap_or(0.0)
            + d.blue_pollen_bonus.unwrap_or(0.0)
            + d.white_pollen_bonus.unwrap_or(0.0)
    } else {
        0.0
    };
    (base_sum + roll_sum) * scale
}

/// Сортировка списка биквипов без мутации исходного среза (1:1 `sortBeequips`).
pub fn sort_beequips(
    catalog: &GameCatalog,
    entries: &[BeequipSaveEntry],
    sort_by: BeequipSortBy,
) -> Vec<BeequipSaveEntry> {
    let mut sorted = entries.to_vec();
    sorted.sort_by(|a, b| match sort_by {
        BeequipSortBy::Equipped => {
            let ae = u8::from(a.equipped_bee_uid.is_some());
            let be = u8::from(b.equipped_bee_uid.is_some());
            if be != ae {
                be.cmp(&ae)
            } else {
                b.level.cmp(&a.level)
            }
        }
        BeequipSortBy::Level => {
            if b.level != a.level {
                b.level.cmp(&a.level)
            } else {
                get_beequip_power_score(catalog, b)
                    .total_cmp(&get_beequip_power_score(catalog, a))
            }
        }
        BeequipSortBy::Power => {
            get_beequip_power_score(catalog, b).total_cmp(&get_beequip_power_score(catalog, a))
        }
        BeequipSortBy::Cost => {
            let cost_a = parse_beequip_id(&a.beequip_id)
                .and_then(|id| catalog.beequip_by_id.get(&id))
                .map(|d| d.cost_honey)
                .unwrap_or(0.0);
            let cost_b = parse_beequip_id(&b.beequip_id)
                .and_then(|id| catalog.beequip_by_id.get(&id))
                .map(|d| d.cost_honey)
                .unwrap_or(0.0);
            cost_b.total_cmp(&cost_a)
        }
    });
    sorted
}

#[cfg(test)]
mod tests {
    use std::collections::BTreeMap;

    use rand::SeedableRng;
    use rand_chacha::ChaCha8Rng;

    use super::*;
    use crate::catalog::global_catalog;
    use crate::systems::items::{create_initial_consumable_items, create_initial_inventory, get_item_count};
    use crate::types::{
        BackpackId, BeeSpeciesId, FieldId, GameStats, PollenByColor, ToolId,
    };

    fn make_test_state() -> GameSaveState {
        GameSaveState {
            save_version: 10,
            last_saved_at_ms: Some(10_000),
            honey: 0.0,
            pollen: 0.0,
            tickets: 0.0,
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
            treats: 0,
            star_treats: 0,
            egg_inventory: BTreeMap::new(),
            items: create_initial_consumable_items(),
            inventory: create_initial_inventory(),
            bees: vec![
                OwnedBee {
                    uid: "b-basic".to_string(),
                    species_id: BeeSpeciesId::Basic,
                    level: 1,
                    xp: None,
                    hive_slot: Some(0),
                    gifted: None,
                    mutation: None,
                    radioactive: None,
                },
                OwnedBee {
                    uid: "b-rad".to_string(),
                    species_id: BeeSpeciesId::Rad,
                    level: 4,
                    xp: None,
                    hive_slot: Some(1),
                    gifted: None,
                    mutation: None,
                    radioactive: None,
                },
                OwnedBee {
                    uid: "b-cool".to_string(),
                    species_id: BeeSpeciesId::Cool,
                    level: 4,
                    xp: None,
                    hive_slot: Some(2),
                    gifted: None,
                    mutation: None,
                    radioactive: None,
                },
            ],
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
            nectars: None,
            events: None,
            beequips: Some(Vec::new()),
            achievements: None,
            cogs: Some(0),
            robo_challenge: None,
            stickers: None,
            wind_shrine: None,
            stats: GameStats {
                total_pollen: 0.0,
                pollen_by_color: PollenByColor::default(),
                total_honey: 0.0,
                run_honey: 0.0,
                converted_honey: Some(0.0),
                abilities_triggered: 0,
                upgrades_bought: 0,
                tool_swings: 0,
                synergies_triggered: 0,
                distance_walked: 0.0,
                bear_boss_defeats: 0,
                mobs_defeated: Some(0),
                bosses_defeated: Some(0),
                mobs_by_kind: Some(BTreeMap::new()),
                bosses_by_kind: Some(BTreeMap::new()),
                eggs_hatched: Some(0),
                treats_fed: Some(0),
            },
            muted: false,
            screen_shake: Some(true),
            click_to_move: Some(false),
        }
    }

    #[test]
    fn phase_4_beequips_purchase_compatibility_checks_equip_replacement_5_waxes_and_bonuses() {
        let cat = global_catalog().expect("catalog");
        let mut rng = ChaCha8Rng::seed_from_u64(42);

        assert_eq!(cat.beequips.beequips.len(), 8);
        assert_eq!(cat.beequips.wax_shop_offers.len(), 5);

        let mut s = make_test_state();
        assert!(!buy_beequip(cat, &s, BeequipId::Thimble, 10_000, Some(0.1), &mut rng).ok);

        s.honey = 120_000.0;
        s.tickets = 50.0;

        let b1 = buy_beequip(cat, &s, BeequipId::Thimble, 10_000, Some(0.11), &mut rng);
        assert!(b1.ok);
        let thimble_uid = b1.entry.as_ref().expect("entry").uid.clone();

        let b2 = buy_beequip(
            cat,
            &b1.state,
            BeequipId::Sweatband,
            10_001,
            Some(0.22),
            &mut rng,
        );
        assert!(b2.ok);
        let sweat_uid = b2.entry.as_ref().expect("entry").uid.clone();

        let b3 = buy_beequip(
            cat,
            &b2.state,
            BeequipId::RoseHeadband,
            10_002,
            Some(0.33),
            &mut rng,
        );
        assert!(b3.ok);
        let rose_uid = b3.entry.as_ref().expect("entry").uid.clone();
        s = b3.state;

        assert_eq!(
            can_equip_beequip_on_bee(cat, "sweatband", &s.bees[0]).reason,
            Some(BeequipCompatFailReason::NeedLevel)
        );
        assert_eq!(
            can_equip_beequip_on_bee(cat, "rose_headband", &s.bees[2]).reason,
            Some(BeequipCompatFailReason::WrongColor)
        );
        assert_eq!(
            equip_beequip(cat, &s, &rose_uid, "b-cool").reason,
            Some(EquipBeequipFailReason::WrongColor)
        );

        let eq1 = equip_beequip(cat, &s, &thimble_uid, "b-rad");
        assert!(eq1.ok);
        assert!(get_beequip_hive_bonuses(cat, Some(&eq1.state)).capacity_bonus > 0.0);
        assert!(get_beequip_hive_bonuses(cat, Some(&eq1.state)).defense_bonus > 0.0);
        assert!(get_bee_beequip_multipliers(cat, Some(&eq1.state), "b-rad").gather_mult > 1.0);

        let eq2 = equip_beequip(cat, &eq1.state, &rose_uid, "b-rad");
        assert!(eq2.ok);
        let eq2_list = eq2.state.beequips.as_ref().expect("beequips");
        assert_eq!(
            eq2_list
                .iter()
                .find(|e| e.uid == thimble_uid)
                .and_then(|e| e.equipped_bee_uid.as_ref()),
            None
        );
        assert_eq!(
            eq2_list
                .iter()
                .find(|e| e.uid == rose_uid)
                .and_then(|e| e.equipped_bee_uid.as_deref()),
            Some("b-rad")
        );
        assert!(get_beequip_hive_bonuses(cat, Some(&eq2.state)).red_pollen_bonus > 0.0);

        let eq3 = equip_beequip(cat, &eq2.state, &sweat_uid, "b-cool");
        assert!(eq3.ok);
        s = eq3.state;
        assert_eq!(get_beequip_hive_bonuses(cat, Some(&s)).equipped_count, 2);

        for offer in &cat.beequips.wax_shop_offers {
            let w_buy = buy_wax_item(cat, &s, offer.item_id, 1);
            assert!(w_buy.ok);
            s = w_buy.state;
        }

        let w_soft = apply_wax_to_beequip(
            cat,
            &s,
            &rose_uid,
            WaxItemId::SoftWax,
            None,
            None,
            &mut rng,
        );
        assert!(w_soft.ok);
        assert_eq!(w_soft.new_level, 2);

        let w_hard_miss = apply_wax_to_beequip(
            cat,
            &w_soft.state,
            &rose_uid,
            WaxItemId::HardWax,
            Some(0.9),
            Some(0.9),
            &mut rng,
        );
        assert!(w_hard_miss.ok);
        assert!(!w_hard_miss.upgraded);
        assert_eq!(w_hard_miss.new_level, 2);

        let w_swirled = apply_wax_to_beequip(
            cat,
            &w_hard_miss.state,
            &rose_uid,
            WaxItemId::SwirledWax,
            Some(0.1),
            Some(0.1),
            &mut rng,
        );
        assert!(w_swirled.ok);
        assert_eq!(w_swirled.new_level, 4);

        let prev_soft = get_item_count(cat, &w_swirled.state, ItemId::SoftWax);
        let w_turp = apply_wax_to_beequip(
            cat,
            &w_swirled.state,
            &rose_uid,
            WaxItemId::Turpentine,
            None,
            None,
            &mut rng,
        );
        assert!(w_turp.ok);
        assert_eq!(w_turp.new_level, 1);
        assert_eq!(w_turp.refunded_soft_wax, 3);
        assert_eq!(
            get_item_count(cat, &w_turp.state, ItemId::SoftWax),
            prev_soft + 3
        );
        assert_eq!(
            apply_wax_to_beequip(
                cat,
                &w_turp.state,
                &rose_uid,
                WaxItemId::Turpentine,
                None,
                None,
                &mut rng
            )
            .reason,
            Some(WaxApplyFailReason::AlreadyBase)
        );

        let s_extra_caustic = add_inventory_item(cat, &w_turp.state, ItemId::CausticWax, 1);
        let w_caustic_win = apply_wax_to_beequip(
            cat,
            &s_extra_caustic,
            &rose_uid,
            WaxItemId::CausticWax,
            Some(0.1),
            None,
            &mut rng,
        );
        assert!(w_caustic_win.ok);
        assert_eq!(w_caustic_win.new_level, 3);

        let w_caustic_burn = apply_wax_to_beequip(
            cat,
            &w_caustic_win.state,
            &rose_uid,
            WaxItemId::CausticWax,
            Some(0.9),
            None,
            &mut rng,
        );
        assert!(w_caustic_burn.ok);
        assert!(w_caustic_burn.reset);
        assert_eq!(w_caustic_burn.new_level, 1);

        let un_eq = unequip_beequip(&w_caustic_burn.state, &rose_uid);
        assert!(un_eq.ok);
        assert_eq!(get_beequip_hive_bonuses(cat, Some(&un_eq.state)).equipped_count, 1);
    }

    #[test]
    fn phase_5_beequip_rolls_swirled_reroll_capacity_24_and_sort_beequips() {
        let cat = global_catalog().expect("catalog");
        let mut rng = ChaCha8Rng::seed_from_u64(99);
        let max_storage = cat.beequips.max_beequip_storage;
        let max_level = cat.beequips.max_beequip_level;
        assert_eq!(max_storage, 24);

        let mut bq_state = make_test_state();
        bq_state.honey = 5_000_000.0;
        bq_state.tickets = 500.0;

        for i in 0..max_storage {
            let res = buy_beequip(
                cat,
                &bq_state,
                BeequipId::Thimble,
                30_000 + (i as u64),
                Some(((i as f64) + 0.37) / (max_storage as f64)),
                &mut rng,
            );
            assert!(res.ok);
            let roll_len = res
                .entry
                .as_ref()
                .and_then(|e| e.rolls.as_ref())
                .map(|r| r.len())
                .unwrap_or(0);
            assert!((1..=5).contains(&roll_len));
            bq_state = res.state;
        }

        let full_attempt = buy_beequip(
            cat,
            &bq_state,
            BeequipId::Thimble,
            40_000,
            Some(0.5),
            &mut rng,
        );
        assert!(!full_attempt.ok);
        assert_eq!(full_attempt.reason, Some(BuyBeequipFailReason::StorageFull));

        let target_uid = bq_state.beequips.as_ref().expect("beequips")[0].uid.clone();
        bq_state = add_inventory_item(cat, &bq_state, ItemId::SoftWax, 4);
        bq_state = add_inventory_item(cat, &bq_state, ItemId::SwirledWax, 2);
        for _ in 0..4 {
            bq_state = apply_wax_to_beequip(
                cat,
                &bq_state,
                &target_uid,
                WaxItemId::SoftWax,
                None,
                None,
                &mut rng,
            )
            .state;
        }

        let at_max = bq_state
            .beequips
            .as_ref()
            .expect("beequips")
            .iter()
            .find(|e| e.uid == target_uid)
            .expect("target")
            .clone();
        assert_eq!(at_max.level, max_level);
        let old_rolls = at_max.rolls.clone();

        assert_eq!(
            apply_wax_to_beequip(
                cat,
                &bq_state,
                &target_uid,
                WaxItemId::SoftWax,
                None,
                None,
                &mut rng,
            )
            .reason,
            Some(WaxApplyFailReason::MaxLevel)
        );

        let swirled_max = apply_wax_to_beequip(
            cat,
            &bq_state,
            &target_uid,
            WaxItemId::SwirledWax,
            Some(0.87),
            Some(0.19),
            &mut rng,
        );
        assert!(swirled_max.ok);
        assert_eq!(swirled_max.new_level, max_level);
        let after_reroll = swirled_max
            .state
            .beequips
            .as_ref()
            .expect("beequips")
            .iter()
            .find(|e| e.uid == target_uid)
            .expect("target");
        assert!(after_reroll.rolls.as_ref().map(|r| !r.is_empty()).unwrap_or(false));
        assert_ne!(after_reroll.rolls, old_rolls);

        let bee0_uid = swirled_max.state.bees[0].uid.clone();
        let eq_target = equip_beequip(cat, &swirled_max.state, &target_uid, &bee0_uid).state;
        let entries = eq_target.beequips.as_deref().unwrap_or(&[]);
        let sorted_by_level = sort_beequips(cat, entries, BeequipSortBy::Level);
        assert_eq!(sorted_by_level[0].level, max_level);
        let sorted_by_equip = sort_beequips(cat, entries, BeequipSortBy::Equipped);
        assert_eq!(sorted_by_equip[0].uid, target_uid);
    }
}
