//! Система Ветреного святилища (Wind Shrine), благосклонности, ветров полей и приручения Windy Bee (`src/game/systems/windShrine.ts`).

use std::collections::BTreeMap;

use rand::RngExt;

use crate::catalog::GameCatalog;
use crate::math::js_round;
use crate::systems::bees::get_first_empty_hive_slot;
use crate::systems::economy::add_direct_honey;
use crate::systems::items::{add_inventory_item, consume_inventory_item, get_item_count};
use crate::systems::realtime::{get_remaining_seconds, is_cooldown_ready};
use crate::systems::stickers::{add_sticker, roll_sticker_drop, StickerDropSource};
use crate::types::{
    BeeSpeciesId, DominantColor, FieldDef, FieldId, FieldWindEntry, GameSaveState,
    HudActiveFieldWind, ItemId, OwnedBee, PollenColor, StickerDef, WindShrineDonationLog,
    WindShrineGrantedWind, WindShrineSaveState,
};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct WindShrineFavorTitle<'a> {
    pub title: &'a str,
    pub color: &'a str,
}

#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct FieldWindBonus {
    pub stacks: u32,
    pub pollen_bonus: f64,
    pub instant_convert_bonus: f64,
    pub remaining_sec: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WindShrineDonateFailReason {
    NotEnoughBees,
    Cooldown,
    InvalidItem,
    NotEnoughItems,
}

#[derive(Debug, Clone, PartialEq)]
pub struct WindShrineDonateResult<'a> {
    pub ok: bool,
    pub reason: Option<WindShrineDonateFailReason>,
    pub state: GameSaveState,
    pub log: Option<WindShrineDonationLog>,
    pub honey_gained: Option<f64>,
    pub tickets_gained: Option<f64>,
    pub summoned_wild_windy_field_id: Option<FieldId>,
    pub tamed_windy_bee: Option<bool>,
    pub placed_windy_in_hive: Option<bool>,
    pub sticker_dropped: Option<&'a StickerDef>,
}

/// Создаёт начальное состояние Ветреного святилища (1:1 `createInitialWindShrineState`).
pub fn create_initial_wind_shrine_state() -> WindShrineSaveState {
    WindShrineSaveState {
        favor: 0.0,
        total_donations: 0,
        cloud_vials_donated: 0,
        last_donation_at_ms: Some(0),
        active_winds: BTreeMap::new(),
        last_result: None,
    }
}

/// Проверяет, открыто ли Ветреное святилище по количеству пчёл в улье (1:1 `isWindShrineUnlocked`).
pub fn is_wind_shrine_unlocked(catalog: &GameCatalog, state: &GameSaveState) -> bool {
    (state.bees.len() as u32) >= catalog.wind_shrine.wind_shrine_required_bees
}

/// Оставшийся кулдаун пожертвований в святилище в секундах (1:1 `getWindShrineCooldownRemainingSec`).
pub fn get_wind_shrine_cooldown_remaining_sec(
    catalog: &GameCatalog,
    state: &GameSaveState,
    now_ms: u64,
) -> f64 {
    get_remaining_seconds(
        state
            .wind_shrine
            .as_ref()
            .and_then(|w| w.last_donation_at_ms),
        catalog.wind_shrine.wind_shrine_cooldown_sec,
        now_ms,
    )
}

/// Титул благосклонности духа ветра по накопленному `favor` (1:1 `getWindShrineFavorTitle`).
pub fn get_wind_shrine_favor_title<'a>(
    catalog: &'a GameCatalog,
    favor: f64,
) -> WindShrineFavorTitle<'a> {
    let mut picked = catalog.wind_shrine.wind_shrine_favor_titles.first();
    for tier in &catalog.wind_shrine.wind_shrine_favor_titles {
        if favor >= tier.min_favor {
            picked = Some(tier);
        }
    }
    picked
        .map(|t| WindShrineFavorTitle {
            title: t.title.as_str(),
            color: t.color.as_str(),
        })
        .unwrap_or(WindShrineFavorTitle {
            title: "",
            color: "",
        })
}

/// Проверяет, приручена или получена ли уже Windy Bee (1:1 `hasWindyBeeUnlockedOrOwned`).
pub fn has_windy_bee_unlocked_or_owned(state: &GameSaveState) -> bool {
    state
        .bees
        .iter()
        .any(|b| b.species_id == BeeSpeciesId::Windy)
        || state
            .purchased_event_bees
            .as_deref()
            .unwrap_or(&[])
            .contains(&BeeSpeciesId::Windy)
}

/// Текущий шанс приручения Windy Bee при пожертвовании Cloud Vial (1:1 `getWindyTamingChance`).
pub fn get_windy_taming_chance(catalog: &GameCatalog, state: &GameSaveState) -> f64 {
    if has_windy_bee_unlocked_or_owned(state) {
        return 0.0;
    }
    let favor = 0.0_f64.max(state.wind_shrine.as_ref().map(|w| w.favor).unwrap_or(0.0));
    let vials = state
        .wind_shrine
        .as_ref()
        .map(|w| w.cloud_vials_donated)
        .unwrap_or(0) as f64;
    if favor >= catalog.wind_shrine.windy_taming_guaranteed_favor
        || vials >= (catalog.wind_shrine.windy_taming_guaranteed_vials as f64)
    {
        return 1.0;
    }
    let base = 0.04;
    let from_favor = (favor / catalog.wind_shrine.windy_taming_guaranteed_favor) * 0.48;
    let from_vials = vials * 0.035;
    0.04_f64.max(0.9_f64.min(base + from_favor + from_vials))
}

/// Возвращает активный бонус ветра на заданном поле на момент `now_ms` (1:1 `getFieldWindBonus`).
pub fn get_field_wind_bonus(
    catalog: &GameCatalog,
    state: Option<&GameSaveState>,
    field_id: Option<FieldId>,
    now_ms: u64,
) -> FieldWindBonus {
    let (Some(state), Some(field_id)) = (state, field_id) else {
        return FieldWindBonus::default();
    };
    let Some(entry) = state
        .wind_shrine
        .as_ref()
        .and_then(|w| w.active_winds.get(&field_id))
    else {
        return FieldWindBonus::default();
    };
    if entry.until_ms <= now_ms || entry.stacks == 0 {
        return FieldWindBonus::default();
    }
    let stacks = 1_u32.max(
        catalog
            .wind_shrine
            .field_wind_max_stacks
            .min(entry.stacks),
    );
    let remaining_sec = 1.0_f64.max((((entry.until_ms - now_ms) as f64) / 1000.0).ceil());
    FieldWindBonus {
        stacks,
        pollen_bonus: (stacks as f64) * catalog.wind_shrine.field_wind_pollen_per_stack,
        instant_convert_bonus: (stacks as f64) * catalog.wind_shrine.field_wind_instant_per_stack,
        remaining_sec,
    }
}

/// Список активных ветров на всех полях, отсортированный по убыванию стеков (1:1 `getActiveFieldWindsList`).
pub fn get_active_field_winds_list(
    catalog: &GameCatalog,
    state: Option<&GameSaveState>,
    now_ms: u64,
) -> Vec<HudActiveFieldWind> {
    let Some(state) = state else {
        return Vec::new();
    };
    if state.wind_shrine.is_none() {
        return Vec::new();
    }
    let mut list = Vec::new();
    for field in &catalog.world.fields {
        let bonus = get_field_wind_bonus(catalog, Some(state), Some(field.id), now_ms);
        if bonus.stacks > 0 {
            list.push(HudActiveFieldWind {
                field_id: field.id,
                field_name: field.short_name.clone(),
                stacks: bonus.stacks,
                pollen_bonus_pct: js_round(bonus.pollen_bonus * 100.0),
                instant_convert_pct: js_round(bonus.instant_convert_bonus * 1000.0) / 10.0,
                remaining_sec: bonus.remaining_sec,
            });
        }
    }
    list.sort_by(|a, b| b.stacks.cmp(&a.stacks));
    list
}

fn get_preferred_wind_color(item_id: ItemId) -> Option<PollenColor> {
    match item_id {
        ItemId::Strawberry | ItemId::RedExtract | ItemId::RedDrive => Some(PollenColor::Red),
        ItemId::Blueberry | ItemId::BlueExtract | ItemId::BlueDrive => Some(PollenColor::Blue),
        ItemId::Pineapple | ItemId::TropicalDrink | ItemId::WhiteDrive | ItemId::CloudVial => {
            Some(PollenColor::White)
        }
        _ => None,
    }
}

fn matches_preferred_color(dominant: DominantColor, preferred: PollenColor) -> bool {
    matches!(
        (dominant, preferred),
        (DominantColor::White, PollenColor::White)
            | (DominantColor::Blue, PollenColor::Blue)
            | (DominantColor::Red, PollenColor::Red)
    )
}

fn clamp_unit_seed(val: f64) -> f64 {
    if !val.is_finite() {
        return 0.0;
    }
    val.max(0.0).min(0.999999)
}

fn pick_distinct_wind_fields<'a>(
    catalog: &'a GameCatalog,
    unlocked: &[&'a FieldDef],
    count: usize,
    preferred_color: Option<PollenColor>,
    rng_a: f64,
    rng_b: f64,
) -> Vec<&'a FieldDef> {
    let mut pool: Vec<&'a FieldDef> = unlocked.to_vec();
    if pool.is_empty() {
        return catalog.world.fields.first().into_iter().collect();
    }
    let mut chosen = Vec::new();
    let seeds = [rng_a, rng_b, (rng_a + rng_b) * 0.5];

    for i in 0..count {
        if pool.is_empty() {
            break;
        }
        let seed = clamp_unit_seed(seeds[i % seeds.len()]);
        let matching: Vec<&'a FieldDef> = if i == 0 {
            if let Some(pref) = preferred_color {
                pool.iter()
                    .copied()
                    .filter(|f| matches_preferred_color(f.dominant_color, pref))
                    .collect()
            } else {
                Vec::new()
            }
        } else {
            Vec::new()
        };
        let target_pool = if matching.is_empty() {
            &pool
        } else {
            &matching
        };
        let idx = (target_pool.len() - 1).min((seed * (target_pool.len() as f64)).floor() as usize);
        let pick = target_pool[idx];
        chosen.push(pick);
        if let Some(pool_idx) = pool.iter().position(|p| p.id == pick.id) {
            pool.remove(pool_idx);
        }
    }
    chosen
}

/// Совершает пожертвование в Ветреное святилище (1:1 `donateToWindShrine`).
#[allow(clippy::too_many_arguments)]
pub fn donate_to_wind_shrine<'a>(
    catalog: &'a GameCatalog,
    state: &GameSaveState,
    item_id: ItemId,
    raw_amount: i64,
    rng_field: Option<f64>,
    rng_bonus: Option<f64>,
    rng_wild: Option<f64>,
    now_ms: u64,
    rng: &mut impl RngExt,
) -> WindShrineDonateResult<'a> {
    if !is_wind_shrine_unlocked(catalog, state) {
        return WindShrineDonateResult {
            ok: false,
            reason: Some(WindShrineDonateFailReason::NotEnoughBees),
            state: state.clone(),
            log: None,
            honey_gained: None,
            tickets_gained: None,
            summoned_wild_windy_field_id: None,
            tamed_windy_bee: None,
            placed_windy_in_hive: None,
            sticker_dropped: None,
        };
    }

    let last_donation = state
        .wind_shrine
        .as_ref()
        .and_then(|w| w.last_donation_at_ms);
    if !is_cooldown_ready(
        last_donation,
        catalog.wind_shrine.wind_shrine_cooldown_sec,
        now_ms,
    ) {
        return WindShrineDonateResult {
            ok: false,
            reason: Some(WindShrineDonateFailReason::Cooldown),
            state: state.clone(),
            log: None,
            honey_gained: None,
            tickets_gained: None,
            summoned_wild_windy_field_id: None,
            tamed_windy_bee: None,
            placed_windy_in_hive: None,
            sticker_dropped: None,
        };
    }

    let Some(offering) = catalog.shrine_offering_by_id.get(&item_id) else {
        return WindShrineDonateResult {
            ok: false,
            reason: Some(WindShrineDonateFailReason::InvalidItem),
            state: state.clone(),
            log: None,
            honey_gained: None,
            tickets_gained: None,
            summoned_wild_windy_field_id: None,
            tamed_windy_bee: None,
            placed_windy_in_hive: None,
            sticker_dropped: None,
        };
    };

    let amount = raw_amount
        .min(offering.max_per_donation as i64)
        .max(1) as u32;
    if get_item_count(catalog, state, item_id) < (amount as u64) {
        return WindShrineDonateResult {
            ok: false,
            reason: Some(WindShrineDonateFailReason::NotEnoughItems),
            state: state.clone(),
            log: None,
            honey_gained: None,
            tickets_gained: None,
            summoned_wild_windy_field_id: None,
            tamed_windy_bee: None,
            placed_windy_in_hive: None,
            sticker_dropped: None,
        };
    }

    let consumed = consume_inventory_item(catalog, state, item_id, amount as i64);
    if !consumed.ok {
        return WindShrineDonateResult {
            ok: false,
            reason: Some(WindShrineDonateFailReason::NotEnoughItems),
            state: state.clone(),
            log: None,
            honey_gained: None,
            tickets_gained: None,
            summoned_wild_windy_field_id: None,
            tamed_windy_bee: None,
            placed_windy_in_hive: None,
            sticker_dropped: None,
        };
    }

    let r_field = rng_field.unwrap_or_else(|| rng.random::<f64>());
    let r_bonus = rng_bonus.unwrap_or_else(|| rng.random::<f64>());
    let r_wild = rng_wild.unwrap_or_else(|| rng.random::<f64>());

    let mut next = consumed.state;
    let stamp = now_ms;
    let prev_shrine = next
        .wind_shrine
        .clone()
        .unwrap_or_else(create_initial_wind_shrine_state);

    let bulk_bonus_mult = if amount >= 10 {
        1.1
    } else if amount >= 5 {
        1.05
    } else {
        1.0
    };
    let favor_gained =
        1.0_f64.max(js_round(offering.favor_per_unit * (amount as f64) * bulk_bonus_mult));
    let next_favor = prev_shrine.favor + favor_gained;
    let next_vials =
        prev_shrine.cloud_vials_donated + if item_id == ItemId::CloudVial { amount as u64 } else { 0 };

    // Количество полей и сила ветра
    let qty_ratio =
        1.0_f64.min((amount as f64) / 1.0_f64.max((offering.max_per_donation as f64) * 0.6));
    let favor_stack_bonus = 3.0_f64.min((next_favor / 15000.0).floor());
    let field_count: usize = if offering.wind_tier == 4 {
        3
    } else if offering.wind_tier == 3 {
        if r_bonus < 0.55 {
            3
        } else {
            2
        }
    } else if offering.wind_tier == 2 || qty_ratio >= 0.6 {
        2
    } else {
        1
    };

    let base_stacks: f64 = match offering.wind_tier {
        4 => 8.0,
        3 => 6.0,
        2 => 4.0,
        _ => 2.0,
    };
    let extra_stacks = js_round(qty_ratio * 3.0 + r_bonus * 2.0) + favor_stack_bonus;

    let unlocked: Vec<&FieldDef> = catalog
        .world
        .fields
        .iter()
        .filter(|f| (next.bees.len() as u32) >= f.required_bees)
        .collect();
    let chosen_fields = pick_distinct_wind_fields(
        catalog,
        &unlocked,
        field_count,
        get_preferred_wind_color(item_id),
        r_field,
        r_bonus,
    );

    // Очищаем истёкшие ветры и накладываем новые
    let mut next_active_winds: BTreeMap<FieldId, FieldWindEntry> = BTreeMap::new();
    for (&f_id, entry) in &prev_shrine.active_winds {
        if entry.until_ms > stamp && entry.stacks > 0 && catalog.field_by_id.contains_key(&f_id) {
            next_active_winds.insert(f_id, entry.clone());
        }
    }

    let wind_until_ms = stamp.saturating_add((catalog.wind_shrine.field_wind_duration_sec * 1000.0) as u64);
    let mut winds_granted: Vec<WindShrineGrantedWind> = Vec::with_capacity(chosen_fields.len());
    for (idx, fld) in chosen_fields.iter().enumerate() {
        let stacks = 2.0_f64.max(
            (catalog.wind_shrine.field_wind_max_stacks as f64)
                .min(base_stacks + extra_stacks - (idx as f64)),
        ) as u32;
        let prev_stacks = next_active_winds
            .get(&fld.id)
            .map(|e| e.stacks)
            .unwrap_or(0);
        let final_stacks = prev_stacks.max(stacks);
        next_active_winds.insert(
            fld.id,
            FieldWindEntry {
                field_id: fld.id,
                stacks: final_stacks,
                until_ms: wind_until_ms,
            },
        );
        winds_granted.push(WindShrineGrantedWind {
            field_id: fld.id,
            stacks: final_stacks,
        });
    }

    // Бонусный мёд, билеты и редкие предметы
    let bee_scale = 1.0 + (next.bees.len() as f64) * 0.05;
    let honey_gained = 150.0_f64.max(js_round((220.0 + favor_gained * 0.55) * bee_scale));
    next = add_direct_honey(&next, honey_gained);

    let mut tickets_gained = if offering.wind_tier >= 4 {
        5.0 + (r_bonus * 4.0).floor()
    } else if offering.wind_tier == 3 {
        2.0 + (r_bonus * 3.0).floor()
    } else if offering.wind_tier == 2 && r_bonus < 0.65 {
        1.0 + (r_bonus * 2.0).floor()
    } else {
        0.0
    };

    let mut bonus_loot_label = format!("+{honey_gained} мёда");
    if tickets_gained > 0.0 {
        next.tickets += tickets_gained;
        bonus_loot_label.push_str(&format!(", +{tickets_gained} бил."));
    }

    if offering.wind_tier >= 3 && item_id != ItemId::CloudVial && r_bonus < 0.45 {
        next = add_inventory_item(catalog, &next, ItemId::CloudVial, 1);
        bonus_loot_label.push_str(", +1 Флакон облака");
    } else if offering.wind_tier >= 2 && r_bonus >= 0.72 {
        next = add_inventory_item(catalog, &next, ItemId::RoyalJelly, 1);
        bonus_loot_label.push_str(", +1 Корол. желе");
    }

    let mut sticker_dropped: Option<&'a StickerDef> = None;
    if offering.wind_tier >= 2 {
        let source = if offering.wind_tier >= 3 {
            StickerDropSource::Boss
        } else {
            StickerDropSource::Field
        };
        if let Some(sticker_roll) = roll_sticker_drop(catalog, source, r_bonus * 0.45, r_wild) {
            sticker_dropped = Some(sticker_roll);
            next = add_sticker(catalog, &next, sticker_roll.id, 1);
            bonus_loot_label.push_str(&format!(", стикер «{}»", sticker_roll.name));
        }
    }

    // TS-QUIRK: в TS `wildWindyFieldId` жёстко задан как `null` и не выбирается.
    let wild_windy_field_id: Option<FieldId> = None;

    // Попытка приручить Windy Bee при пожертвовании Cloud Vial
    let mut tamed_windy_bee = false;
    let mut placed_windy_in_hive = false;
    let mut candidate_for_tame = next.clone();
    candidate_for_tame.wind_shrine = Some(WindShrineSaveState {
        favor: next_favor,
        cloud_vials_donated: next_vials,
        ..prev_shrine.clone()
    });

    if item_id == ItemId::CloudVial && !has_windy_bee_unlocked_or_owned(&next) {
        let tame_chance = get_windy_taming_chance(catalog, &candidate_for_tame);
        if r_wild < tame_chance || tame_chance >= 1.0 {
            tamed_windy_bee = true;
            let mut purchased = next.purchased_event_bees.clone().unwrap_or_default();
            if !purchased.contains(&BeeSpeciesId::Windy) {
                purchased.push(BeeSpeciesId::Windy);
            }
            next.purchased_event_bees = Some(purchased);

            if (next.bees.len() as u32) < next.hive_slots {
                let sum_levels: f64 = next.bees.iter().map(|b| b.level as f64).sum();
                let avg_level = 1.0_f64.max(js_round(
                    sum_levels / (next.bees.len().max(1) as f64),
                )) as u32;
                let hive_slot = get_first_empty_hive_slot(catalog, &next.bees, next.hive_slots)
                    .unwrap_or(next.bees.len() as u32);
                let new_bee = OwnedBee {
                    uid: format!("bee-windy-{stamp}-{}", next.bees.len() + 1),
                    species_id: BeeSpeciesId::Windy,
                    level: avg_level,
                    xp: Some(0.0),
                    hive_slot: Some(hive_slot),
                    gifted: None,
                    mutation: None,
                    radioactive: None,
                };
                next.bees.push(new_bee);
                placed_windy_in_hive = true;
            }
            // TS-QUIRK: в TS присутствует холостой `ticketsGained += 0;`
            tickets_gained += 0.0;
            bonus_loot_label.push_str(if placed_windy_in_hive {
                ", Ветреная пчела в улье!"
            } else {
                ", Ветреная пчела приручена!"
            });
        }
    }

    let quotes = &catalog.wind_shrine.wind_shrine_spirit_quotes;
    let quote_pool = if tamed_windy_bee {
        &quotes.tamed
    } else if offering.wind_tier >= 3 {
        &quotes.high
    } else if offering.wind_tier == 2 {
        &quotes.mid
    } else {
        &quotes.low
    };
    let quote_idx = if quote_pool.is_empty() {
        0
    } else {
        (quote_pool.len() - 1)
            .min((clamp_unit_seed(r_bonus) * (quote_pool.len() as f64)).floor() as usize)
    };
    let spirit_message = quote_pool
        .get(quote_idx)
        .or_else(|| quote_pool.first())
        .cloned()
        .unwrap_or_default();

    let log = WindShrineDonationLog {
        item_id,
        amount,
        favor_gained,
        winds_granted,
        wild_windy_field_id,
        tamed_windy_bee,
        bonus_loot_label: Some(bonus_loot_label),
        spirit_message,
        at_ms: stamp,
    };

    next.wind_shrine = Some(WindShrineSaveState {
        favor: next_favor,
        total_donations: prev_shrine.total_donations + 1,
        cloud_vials_donated: next_vials,
        last_donation_at_ms: Some(stamp),
        active_winds: next_active_winds,
        last_result: Some(log.clone()),
    });

    WindShrineDonateResult {
        ok: true,
        reason: None,
        state: next,
        log: Some(log),
        honey_gained: Some(honey_gained),
        tickets_gained: Some(tickets_gained),
        summoned_wild_windy_field_id: wild_windy_field_id,
        tamed_windy_bee: Some(tamed_windy_bee),
        placed_windy_in_hive: Some(placed_windy_in_hive),
        sticker_dropped,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use rand::SeedableRng;
    use rand_chacha::ChaCha8Rng;

    use crate::catalog::global_catalog;
    use crate::systems::items::{create_initial_consumable_items, create_initial_inventory};
    use crate::types::{BackpackId, GameStats, PollenByColor, ToolId};

    fn make_test_state(bee_count: usize) -> GameSaveState {
        let bees = (0..bee_count)
            .map(|idx| OwnedBee {
                uid: format!("b-{idx}"),
                species_id: BeeSpeciesId::Basic,
                level: 5,
                xp: Some(0.0),
                hive_slot: Some(idx as u32),
                gifted: None,
                mutation: None,
                radioactive: None,
            })
            .collect();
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
            hive_slots: 36, // запас слота, иначе Windy Bee не помещается в заполненный улей
            treats: 5,
            star_treats: 0,
            egg_inventory: BTreeMap::new(),
            items: create_initial_consumable_items(),
            inventory: create_initial_inventory(),
            bees,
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
    fn wind_shrine_requires_bees_and_applies_cooldown_winds_and_windy_taming() {
        let cat = global_catalog().expect("catalog");
        let mut rng = ChaCha8Rng::seed_from_u64(42);

        let locked = make_test_state(cat.wind_shrine.wind_shrine_required_bees as usize - 1);
        assert!(!is_wind_shrine_unlocked(cat, &locked));
        let denied = donate_to_wind_shrine(
            cat,
            &locked,
            ItemId::Strawberry,
            1,
            Some(0.1),
            Some(0.1),
            Some(0.9),
            50_000,
            &mut rng,
        );
        assert!(!denied.ok);
        assert_eq!(denied.reason, Some(WindShrineDonateFailReason::NotEnoughBees));

        let mut s = make_test_state(cat.wind_shrine.wind_shrine_required_bees as usize);
        s = add_inventory_item(cat, &s, ItemId::Strawberry, 10);
        s = add_inventory_item(cat, &s, ItemId::CloudVial, 2);

        // Red offering should prioritize a red field first
        let res1 = donate_to_wind_shrine(
            cat,
            &s,
            ItemId::Strawberry,
            5,
            Some(0.0),
            Some(0.1),
            Some(0.95),
            100_000,
            &mut rng,
        );
        assert!(res1.ok);
        let log1 = res1.log.as_ref().expect("log");
        let first_field_id = log1.winds_granted[0].field_id;
        assert_eq!(
            cat.field_by_id.get(&first_field_id).map(|f| f.dominant_color),
            Some(DominantColor::Red)
        );
        assert!(res1.honey_gained.unwrap_or(0.0) >= 150.0);

        let winds = get_active_field_winds_list(cat, Some(&res1.state), 100_500);
        assert!(!winds.is_empty());

        // Cooldown blocks immediate second donation
        assert!(get_wind_shrine_cooldown_remaining_sec(cat, &res1.state, 100_500) > 0.0);
        let cd_fail = donate_to_wind_shrine(
            cat,
            &res1.state,
            ItemId::CloudVial,
            1,
            Some(0.0),
            Some(0.0),
            Some(0.0),
            100_500,
            &mut rng,
        );
        assert!(!cd_fail.ok);
        assert_eq!(cd_fail.reason, Some(WindShrineDonateFailReason::Cooldown));

        // After cooldown, donating Cloud Vial with rng_wild = 0.0 tames and places Windy Bee
        let after_cd_ms =
            100_000 + (cat.wind_shrine.wind_shrine_cooldown_sec as u64) * 1000;
        let tame_res = donate_to_wind_shrine(
            cat,
            &res1.state,
            ItemId::CloudVial,
            1,
            Some(0.2),
            Some(0.3),
            Some(0.0),
            after_cd_ms,
            &mut rng,
        );
        assert!(tame_res.ok);
        assert_eq!(tame_res.tamed_windy_bee, Some(true));
        assert_eq!(tame_res.placed_windy_in_hive, Some(true));
        assert!(has_windy_bee_unlocked_or_owned(&tame_res.state));
        assert_eq!(get_windy_taming_chance(cat, &tame_res.state), 0.0);
    }

    #[test]
    fn wind_shrine_favor_titles_and_guaranteed_taming_thresholds() {
        let cat = global_catalog().expect("catalog");
        let base_title = get_wind_shrine_favor_title(cat, 0.0);
        assert!(!base_title.title.is_empty());

        let mut s = make_test_state(15);
        s.wind_shrine = Some(WindShrineSaveState {
            favor: cat.wind_shrine.windy_taming_guaranteed_favor,
            total_donations: 10,
            cloud_vials_donated: 0,
            last_donation_at_ms: Some(0),
            active_winds: BTreeMap::new(),
            last_result: None,
        });
        assert_eq!(get_windy_taming_chance(cat, &s), 1.0);
    }
}
