//! Плантаторы, нектары и оффлайн-прогресс (`src/game/systems/planters.ts`).

use std::collections::{BTreeMap, BTreeSet};

use crate::catalog::GameCatalog;
use crate::math::js_round;
use crate::systems::crafting::advance_blender_queue;
use crate::systems::items::{add_inventory_item, consume_inventory_item, get_item_count};
use crate::systems::realtime::compute_offline_elapsed_seconds;
use crate::types::{
    DominantColor, FieldId, GameSaveState, ItemId, NectarHudEntry, NectarKind, NectarLevelsSave,
    OfflineSummary, PlanterId, PlanterSaveEntry, PollenColor,
};

#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct NectarBonuses {
    pub white_bonus: f64,
    pub blue_bonus: f64,
    pub red_bonus: f64,
    pub convert_bonus: f64,
    pub attack_bonus: f64,
    pub gather_bonus: f64,
    pub active_count: u32,
}

#[derive(Debug, Clone, PartialEq)]
pub struct BuyPlanterResult {
    pub ok: bool,
    pub state: GameSaveState,
    pub message: String,
}

#[derive(Debug, Clone, PartialEq)]
pub struct PlantPlanterResult {
    pub ok: bool,
    pub state: GameSaveState,
    pub entry: Option<PlanterSaveEntry>,
    pub message: String,
}

#[derive(Debug, Clone, PartialEq)]
pub struct ReclaimPlanterResult {
    pub ok: bool,
    pub state: GameSaveState,
    pub message: String,
}

#[derive(Debug, Clone, PartialEq)]
pub struct HarvestPlanterResult {
    pub ok: bool,
    pub state: GameSaveState,
    pub nectar_kind: Option<NectarKind>,
    pub nectar_gained_sec: f64,
    pub honey_gained: f64,
    pub treats_gained: u64,
    pub tickets_gained: f64,
    pub items_gained: BTreeMap<ItemId, u64>,
    pub message: String,
}

/// Строковый ключ `PlanterId` в `PlanterSaveEntry.planter_id` и JSON.
pub fn planter_id_as_str(id: PlanterId) -> &'static str {
    match id {
        PlanterId::Paper => "paper",
        PlanterId::Ticket => "ticket",
        PlanterId::Plastic => "plastic",
        PlanterId::Candy => "candy",
        PlanterId::BlueClay => "blue_clay",
        PlanterId::RedClay => "red_clay",
    }
}

/// Разбор строкового идентификатора плантатора в `PlanterId`.
pub fn parse_planter_id(raw: &str) -> Option<PlanterId> {
    match raw {
        "paper" => Some(PlanterId::Paper),
        "ticket" => Some(PlanterId::Ticket),
        "plastic" => Some(PlanterId::Plastic),
        "candy" => Some(PlanterId::Candy),
        "blue_clay" => Some(PlanterId::BlueClay),
        "red_clay" => Some(PlanterId::RedClay),
        _ => None,
    }
}

fn matches_pollen_and_dominant_color(
    bonus_color: Option<PollenColor>,
    dominant: DominantColor,
) -> bool {
    matches!(
        (bonus_color, dominant),
        (Some(PollenColor::White), DominantColor::White)
            | (Some(PollenColor::Blue), DominantColor::Blue)
            | (Some(PollenColor::Red), DominantColor::Red)
    )
}

/// Количество купленных плантаторов указанного типа в инвентаре (1:1 `getPlanterOwnedCount`).
pub fn get_planter_owned_count(
    catalog: &GameCatalog,
    state: &GameSaveState,
    planter_id: PlanterId,
) -> u64 {
    let Some(def) = catalog.planter_by_id.get(&planter_id) else {
        return 0;
    };
    get_item_count(catalog, state, def.item_id)
}

/// Проверяет, посажен ли сейчас плантатор данного типа на каком-либо поле (1:1 `isPlanterPlanted`).
pub fn is_planter_planted(state: &GameSaveState, planter_id: PlanterId) -> bool {
    let raw_id = planter_id_as_str(planter_id);
    state
        .planters
        .as_deref()
        .unwrap_or(&[])
        .iter()
        .any(|p| p.planter_id == raw_id)
}

/// Покупка плантатора за мёд/билеты/ингредиенты (1:1 `buyPlanter`).
pub fn buy_planter(
    catalog: &GameCatalog,
    state: &GameSaveState,
    planter_id: PlanterId,
) -> BuyPlanterResult {
    let Some(def) = catalog.planter_by_id.get(&planter_id) else {
        return BuyPlanterResult {
            ok: false,
            state: state.clone(),
            message: "Неизвестный плантатор".to_string(),
        };
    };

    if !def.consumable
        && (get_planter_owned_count(catalog, state, planter_id) > 0
            || is_planter_planted(state, planter_id))
    {
        return BuyPlanterResult {
            ok: false,
            state: state.clone(),
            message: "Этот многоразовый плантатор уже куплен".to_string(),
        };
    }

    if state.honey < def.cost_honey {
        return BuyPlanterResult {
            ok: false,
            state: state.clone(),
            message: "Недостаточно мёда".to_string(),
        };
    }

    let ticket_cost = def.cost_tickets.unwrap_or(0.0);
    if state.tickets < ticket_cost {
        return BuyPlanterResult {
            ok: false,
            state: state.clone(),
            message: "Недостаточно билетов".to_string(),
        };
    }

    if let Some(ingredients) = &def.ingredients {
        for (&ing_id, &req_amt) in ingredients {
            if req_amt > 0 && get_item_count(catalog, state, ing_id) < req_amt as u64 {
                return BuyPlanterResult {
                    ok: false,
                    state: state.clone(),
                    message: "Не хватает ингредиентов".to_string(),
                };
            }
        }
    }

    let mut next = state.clone();
    next.honey -= def.cost_honey;
    next.tickets -= ticket_cost;

    if let Some(ingredients) = &def.ingredients {
        for (&ing_id, &req_amt) in ingredients {
            if req_amt > 0 {
                let consumed = consume_inventory_item(catalog, &next, ing_id, req_amt as i64);
                if !consumed.ok {
                    return BuyPlanterResult {
                        ok: false,
                        state: state.clone(),
                        message: "Не хватает ингредиентов".to_string(),
                    };
                }
                next = consumed.state;
            }
        }
    }

    next = add_inventory_item(catalog, &next, def.item_id, 1);
    next.stats.upgrades_bought += 1;

    BuyPlanterResult {
        ok: true,
        state: next,
        message: format!("Куплен: {}", def.name),
    }
}

/// Посадка плантатора на поле (1:1 `plantPlanter`).
pub fn plant_planter(
    catalog: &GameCatalog,
    state: &GameSaveState,
    planter_id: PlanterId,
    field_id: FieldId,
    now_ms: u64,
    x: Option<f64>,
    y: Option<f64>,
) -> PlantPlanterResult {
    let (Some(def), Some(field)) = (
        catalog.planter_by_id.get(&planter_id),
        catalog.field_by_id.get(&field_id),
    ) else {
        return PlantPlanterResult {
            ok: false,
            state: state.clone(),
            entry: None,
            message: "Нельзя посадить здесь".to_string(),
        };
    };

    if (state.bees.len() as u32) < field.required_bees {
        return PlantPlanterResult {
            ok: false,
            state: state.clone(),
            entry: None,
            message: format!("Поле закрыто (нужно {} пчёл)", field.required_bees),
        };
    }

    let planters = state.planters.as_deref().unwrap_or(&[]);
    if planters.len() >= catalog.planters.max_active_planters {
        return PlantPlanterResult {
            ok: false,
            state: state.clone(),
            entry: None,
            message: format!(
                "Максимум {} активных плантатора",
                catalog.planters.max_active_planters
            ),
        };
    }

    if planters.iter().any(|p| p.field_id == field_id) {
        return PlantPlanterResult {
            ok: false,
            state: state.clone(),
            entry: None,
            message: "На этом поле уже растёт плантатор".to_string(),
        };
    }

    if get_planter_owned_count(catalog, state, planter_id) < 1 {
        return PlantPlanterResult {
            ok: false,
            state: state.clone(),
            entry: None,
            message: "Сначала купите плантатор".to_string(),
        };
    }

    let raw_planter_id = planter_id_as_str(planter_id);
    if !def.consumable && planters.iter().any(|p| p.planter_id == raw_planter_id) {
        return PlantPlanterResult {
            ok: false,
            state: state.clone(),
            entry: None,
            message: "Этот плантатор уже посажен на поле".to_string(),
        };
    }

    let mut next = state.clone();
    if def.consumable {
        let consumed = consume_inventory_item(catalog, &next, def.item_id, 1);
        if !consumed.ok {
            return PlantPlanterResult {
                ok: false,
                state: state.clone(),
                entry: None,
                message: "Плантатор закончился".to_string(),
            };
        }
        next = consumed.state;
    }

    let used_slots: BTreeSet<u32> = planters.iter().map(|p| p.slot).collect();
    let mut slot = 0_u32;
    while used_slots.contains(&slot) {
        slot += 1;
    }

    let pad_x = 40.0_f64.max(field.half_w - 44.0);
    let pad_y = 40.0_f64.max(field.half_h - 44.0);
    let px = match x {
        Some(vx) if vx.is_finite() => (field.cx - pad_x).max((field.cx + pad_x).min(vx)),
        _ => field.cx,
    };
    let py = match y {
        Some(vy) if vy.is_finite() => (field.cy - pad_y).max((field.cy + pad_y).min(vy)),
        _ => field.cy,
    };

    let entry = PlanterSaveEntry {
        slot,
        planter_id: planter_id_as_str(def.id).to_string(),
        field_id,
        planted_at_ms: now_ms,
        duration_sec: def.duration_sec,
        progress_sec: 0.0,
        x: Some(js_round(px)),
        y: Some(js_round(py)),
    };

    let mut next_planters = planters.to_vec();
    next_planters.push(entry.clone());
    next_planters.sort_by_key(|a| a.slot);
    next.planters = Some(next_planters);

    PlantPlanterResult {
        ok: true,
        state: next,
        entry: Some(entry),
        message: format!("{} посажен на «{}»", def.name, field.short_name),
    }
}

/// Продвижение роста активных плантаторов на `dt_sec` (1:1 `advancePlanters`).
pub fn advance_planters(
    catalog: &GameCatalog,
    state: &GameSaveState,
    dt_sec: f64,
) -> GameSaveState {
    if dt_sec <= 0.0 {
        return state.clone();
    }
    let Some(planters) = state.planters.as_ref() else {
        return state.clone();
    };
    if planters.is_empty() {
        return state.clone();
    }

    let mut changed = false;
    let mut next_planters = Vec::with_capacity(planters.len());
    for entry in planters {
        if entry.progress_sec >= entry.duration_sec {
            next_planters.push(entry.clone());
            continue;
        }
        let def = parse_planter_id(&entry.planter_id)
            .and_then(|id| catalog.planter_by_id.get(&id));
        let field = catalog.field_by_id.get(&entry.field_id);
        let speed_mult = if def.is_some_and(|d| {
            field.is_some_and(|f| matches_pollen_and_dominant_color(d.bonus_color, f.dominant_color))
        }) {
            1.25
        } else {
            1.0
        };
        let next_progress = entry.duration_sec.min(entry.progress_sec + dt_sec * speed_mult);
        if next_progress != entry.progress_sec {
            changed = true;
        }
        let mut updated = entry.clone();
        updated.progress_sec = next_progress;
        next_planters.push(updated);
    }

    if !changed {
        return state.clone();
    }
    let mut next = state.clone();
    next.planters = Some(next_planters);
    next
}

/// Ускорение роста плантаторов на заданном поле при сборе пыльцы (1:1 `boostPlantersOnField`).
pub fn boost_planters_on_field(
    state: &GameSaveState,
    field_id: FieldId,
    bonus_sec: f64,
) -> GameSaveState {
    if bonus_sec <= 0.0 {
        return state.clone();
    }
    let Some(planters) = state.planters.as_ref() else {
        return state.clone();
    };
    if planters.is_empty() {
        return state.clone();
    }

    let mut changed = false;
    let mut next_planters = Vec::with_capacity(planters.len());
    for entry in planters {
        if entry.field_id != field_id || entry.progress_sec >= entry.duration_sec {
            next_planters.push(entry.clone());
            continue;
        }
        changed = true;
        let mut updated = entry.clone();
        updated.progress_sec = entry.duration_sec.min(entry.progress_sec + bonus_sec);
        next_planters.push(updated);
    }

    if !changed {
        return state.clone();
    }
    let mut next = state.clone();
    next.planters = Some(next_planters);
    next
}

/// Проверяет готовность плантатора к сбору (1:1 `isPlanterReady`).
pub fn is_planter_ready(entry: &PlanterSaveEntry) -> bool {
    entry.progress_sec >= entry.duration_sec && entry.duration_sec > 0.0
}

/// Множитель пыльцы поля от растущего/готового плантатора на этом поле (1:1 `getPlanterFieldBonusMult`).
pub fn get_planter_field_bonus_mult(
    catalog: &GameCatalog,
    state: Option<&GameSaveState>,
    field_id: FieldId,
) -> f64 {
    let Some(entry) = state
        .and_then(|s| s.planters.as_deref())
        .and_then(|ps| ps.iter().find(|p| p.field_id == field_id))
    else {
        return 1.0;
    };
    let def = parse_planter_id(&entry.planter_id).and_then(|id| catalog.planter_by_id.get(&id));
    let field = catalog.field_by_id.get(&field_id);
    let mut mult = if is_planter_ready(entry) { 1.18 } else { 1.1 };
    if def.is_some_and(|d| {
        field.is_some_and(|f| matches_pollen_and_dominant_color(d.bonus_color, f.dominant_color))
    }) {
        mult += 0.06;
    }
    js_round(mult * 100.0) / 100.0
}

/// Досрочное снятие плантатора с поля (1:1 `reclaimPlanter`).
pub fn reclaim_planter(
    catalog: &GameCatalog,
    state: &GameSaveState,
    slot: u32,
) -> ReclaimPlanterResult {
    let planters = state.planters.as_deref().unwrap_or(&[]);
    let Some(entry) = planters.iter().find(|p| p.slot == slot) else {
        return ReclaimPlanterResult {
            ok: false,
            state: state.clone(),
            message: "Плантатор не найден".to_string(),
        };
    };

    let def = parse_planter_id(&entry.planter_id).and_then(|id| catalog.planter_by_id.get(&id));
    let message = match def {
        Some(d) if d.consumable => format!("{} убран с поля", d.name),
        Some(d) => format!("{} возвращён в инвентарь", d.name),
        None => "Плантатор возвращён в инвентарь".to_string(),
    };

    let mut next = state.clone();
    next.planters = Some(
        planters
            .iter()
            .filter(|p| p.slot != slot)
            .cloned()
            .collect(),
    );

    ReclaimPlanterResult {
        ok: true,
        state: next,
        message,
    }
}

/// Сбор урожая с выросшего плантатора (1:1 `harvestPlanter`).
pub fn harvest_planter(
    catalog: &GameCatalog,
    state: &GameSaveState,
    slot: u32,
    rng: f64,
) -> HarvestPlanterResult {
    let planters = state.planters.as_deref().unwrap_or(&[]);
    let Some(entry) = planters.iter().find(|p| p.slot == slot) else {
        return HarvestPlanterResult {
            ok: false,
            state: state.clone(),
            nectar_kind: None,
            nectar_gained_sec: 0.0,
            honey_gained: 0.0,
            treats_gained: 0,
            tickets_gained: 0.0,
            items_gained: BTreeMap::new(),
            message: "Плантатор не найден".to_string(),
        };
    };

    if !is_planter_ready(entry) {
        return HarvestPlanterResult {
            ok: false,
            state: state.clone(),
            nectar_kind: None,
            nectar_gained_sec: 0.0,
            honey_gained: 0.0,
            treats_gained: 0,
            tickets_gained: 0.0,
            items_gained: BTreeMap::new(),
            message: "Плантатор ещё не вырос".to_string(),
        };
    }

    let def = parse_planter_id(&entry.planter_id).and_then(|id| catalog.planter_by_id.get(&id));
    let field = catalog.field_by_id.get(&entry.field_id);
    let nectar_kind = catalog
        .planters
        .field_nectar_map
        .get(&entry.field_id)
        .copied()
        .unwrap_or(NectarKind::Satisfying);

    let nectar_mult = def.map(|d| d.nectar_mult).unwrap_or(1.0);
    let loot_mult = def.map(|d| d.loot_mult).unwrap_or(1.0);
    let nectar_gained_sec = js_round((900.0 + entry.duration_sec * 4.0) * nectar_mult);
    let honey_gained = js_round(field.map(|f| f.pollen_mult).unwrap_or(1.0) * 220.0 * loot_mult);
    let treats_gained = js_round(3.0 * loot_mult).max(2.0) as u64;
    let mut tickets_gained = 0.0;

    let mut items_gained: BTreeMap<ItemId, u64> = BTreeMap::new();
    let mut add_drop = |item_id: ItemId, count: u64| {
        *items_gained.entry(item_id).or_insert(0) += count;
    };

    // Field-matching fruit/seed drop
    let berry_count = js_round(2.0 * loot_mult).max(1.0) as u64;
    match field.map(|f| f.dominant_color) {
        Some(DominantColor::Red) => add_drop(ItemId::Strawberry, berry_count),
        Some(DominantColor::Blue) => add_drop(ItemId::Blueberry, berry_count),
        Some(DominantColor::White) => add_drop(ItemId::Pineapple, berry_count),
        _ => add_drop(ItemId::SunflowerSeed, berry_count),
    }

    // Planter-specific materials
    match def.map(|d| d.id) {
        Some(PlanterId::Ticket) => {
            add_drop(ItemId::MoonCharm, 1);
            if rng < 0.35 {
                add_drop(ItemId::Glitter, 1);
            } else {
                tickets_gained += 2.0;
            }
        }
        Some(PlanterId::Candy) => {
            add_drop(
                ItemId::Gumdrops,
                js_round(3.0 * loot_mult).max(2.0) as u64,
            );
            if rng < 0.4 {
                add_drop(ItemId::Glue, 1);
            }
        }
        Some(PlanterId::BlueClay) => {
            add_drop(ItemId::BlueExtract, 1);
            if rng < 0.45 {
                add_drop(ItemId::Enzymes, 1);
            }
        }
        Some(PlanterId::RedClay) => {
            add_drop(ItemId::RedExtract, 1);
            if rng < 0.45 {
                add_drop(ItemId::Oil, 1);
            }
        }
        _ => {
            if rng < 0.45 {
                add_drop(ItemId::SoftWax, 1);
            } else {
                add_drop(ItemId::SunflowerSeed, 2);
            }
        }
    }

    if loot_mult >= 1.4 && rng >= 0.65 {
        add_drop(ItemId::FieldDice, 1);
    }
    if def.is_some_and(|d| {
        field.is_some_and(|f| matches_pollen_and_dominant_color(d.bonus_color, f.dominant_color))
    }) && rng < 0.5
    {
        add_drop(ItemId::Bitterberry, 1);
    }

    let mut next_nectars = state.nectars.clone().unwrap_or_default();
    let prev_nectar_sec = next_nectars.get(&nectar_kind).copied().unwrap_or(0.0);
    let next_nectar_sec = catalog
        .planters
        .nectar_cap_sec
        .min(prev_nectar_sec + nectar_gained_sec);
    next_nectars.insert(nectar_kind, next_nectar_sec);

    let mut next = state.clone();
    next.honey += honey_gained;
    next.tickets += tickets_gained;
    next.planters = Some(
        planters
            .iter()
            .filter(|p| p.slot != slot)
            .cloned()
            .collect(),
    );
    next.nectars = Some(next_nectars);
    next.stats.total_honey += honey_gained;
    next.stats.run_honey += honey_gained;

    next = add_inventory_item(catalog, &next, ItemId::Treat, treats_gained as i64);
    for (&item_id, &count) in &items_gained {
        if count > 0 {
            next = add_inventory_item(catalog, &next, item_id, count as i64);
        }
    }

    let planter_name = def.map(|d| d.name.as_str()).unwrap_or("плантатор");
    let nectar_short = catalog
        .nectar_by_id
        .get(&nectar_kind)
        .map(|n| n.short_name.as_str())
        .unwrap_or("");
    let nectar_mins = js_round(nectar_gained_sec / 60.0);

    HarvestPlanterResult {
        ok: true,
        state: next,
        nectar_kind: Some(nectar_kind),
        nectar_gained_sec,
        honey_gained,
        treats_gained,
        tickets_gained,
        items_gained,
        message: format!("Собран {planter_name}: +{nectar_mins} мин {nectar_short}"),
    }
}

/// Уменьшает уровни активных нектаров на `dt_sec * NECTAR_DECAY_PER_SEC` (1:1 `decayNectars`).
pub fn decay_nectars(
    catalog: &GameCatalog,
    state: &GameSaveState,
    dt_sec: f64,
) -> GameSaveState {
    if dt_sec <= 0.0 {
        return state.clone();
    }
    let Some(nectars) = state.nectars.as_ref() else {
        return state.clone();
    };

    let mut changed = false;
    let mut next_nectars: NectarLevelsSave = BTreeMap::new();
    for (&kind, &val) in nectars {
        if val <= 0.0 {
            continue;
        }
        let decayed = (val - dt_sec * catalog.planters.nectar_decay_per_sec).max(0.0);
        if decayed != val {
            changed = true;
        }
        if decayed > 0.01 {
            next_nectars.insert(kind, decayed);
        }
    }

    if !changed {
        return state.clone();
    }
    let mut next = state.clone();
    next.nectars = Some(next_nectars);
    next
}

/// Суммарные бонусы активных нектаров (1:1 `getNectarBonuses`).
pub fn get_nectar_bonuses(catalog: &GameCatalog, state: Option<&GameSaveState>) -> NectarBonuses {
    let Some(nectars) = state.and_then(|s| s.nectars.as_ref()) else {
        return NectarBonuses::default();
    };

    let ratio_of = |k: NectarKind| -> f64 {
        let val = nectars.get(&k).copied().unwrap_or(0.0);
        0.0_f64.max(1.0_f64.min(val / catalog.planters.nectar_cap_sec))
    };

    let r_comf = ratio_of(NectarKind::Comforting);
    let r_refr = ratio_of(NectarKind::Refreshing);
    let r_sat = ratio_of(NectarKind::Satisfying);
    let r_mot = ratio_of(NectarKind::Motivating);
    let r_inv = ratio_of(NectarKind::Invigorating);

    let active_count = [r_comf, r_refr, r_sat, r_mot, r_inv]
        .into_iter()
        .filter(|&r| r > 0.0)
        .count() as u32;

    NectarBonuses {
        white_bonus: r_sat * 0.3 + r_mot * 0.15,
        blue_bonus: r_comf * 0.25 + r_refr * 0.2 + r_mot * 0.2,
        red_bonus: r_refr * 0.2 + r_inv * 0.3,
        convert_bonus: r_comf * 0.2 + r_refr * 0.1 + r_sat * 0.15,
        attack_bonus: r_inv * 0.25,
        gather_bonus: r_mot * 0.15,
        active_count,
    }
}

/// Список активных нектаров для HUD, отсортированный по убыванию оставшегося времени (1:1 `getNectarHudEntries`).
pub fn get_nectar_hud_entries(
    catalog: &GameCatalog,
    state: &GameSaveState,
) -> Vec<NectarHudEntry> {
    let Some(nectars) = state.nectars.as_ref() else {
        return Vec::new();
    };

    let mut list = Vec::new();
    for def in &catalog.planters.nectars {
        let sec = nectars.get(&def.id).copied().unwrap_or(0.0).max(0.0);
        if sec > 0.5 {
            list.push(NectarHudEntry {
                id: def.id,
                name: def.name.clone(),
                short_name: def.short_name.clone(),
                seconds: sec,
                ratio: (sec / catalog.planters.nectar_cap_sec).min(1.0),
                color: def.color.clone(),
            });
        }
    }
    list.sort_by(|a, b| b.seconds.total_cmp(&a.seconds));
    list
}

/// Применяет оффлайн-прогресс для плантаторов, блендера и распада нектаров (1:1 `applyOfflineProgress`).
pub fn apply_offline_progress(
    catalog: &GameCatalog,
    state: &GameSaveState,
    now_ms: u64,
) -> GameSaveState {
    let elapsed = compute_offline_elapsed_seconds(
        state.last_saved_at_ms,
        now_ms,
        catalog.planters.nectar_cap_sec,
    );
    if elapsed <= 0.0 {
        return state.clone();
    }
    let mut next = advance_planters(catalog, state, elapsed);
    next = advance_blender_queue(&next, elapsed);
    next = decay_nectars(catalog, &next, elapsed);
    next.last_saved_at_ms = Some(now_ms);
    next
}

/// Сводка оффлайн-прогресса при возвращении через >= 60 сек (1:1 `computeOfflineSummary`).
pub fn compute_offline_summary(
    catalog: &GameCatalog,
    prev_state: &GameSaveState,
    next_state: &GameSaveState,
    now_ms: u64,
) -> Option<OfflineSummary> {
    let elapsed_sec = compute_offline_elapsed_seconds(
        prev_state.last_saved_at_ms,
        now_ms,
        catalog.planters.nectar_cap_sec,
    );
    if elapsed_sec < 60.0 {
        return None;
    }

    let ready_planters_count = next_state
        .planters
        .as_deref()
        .unwrap_or(&[])
        .iter()
        .filter(|p| is_planter_ready(p))
        .count();

    // TS-QUIRK: в TS проверка готовности блендера здесь без условия `durationSec > 0`.
    let prev_blender_ready = prev_state
        .blender_queue
        .as_ref()
        .is_some_and(|j| j.progress_sec >= j.duration_sec);
    let next_blender_ready = next_state
        .blender_queue
        .as_ref()
        .is_some_and(|j| j.progress_sec >= j.duration_sec);

    Some(OfflineSummary {
        elapsed_sec: js_round(elapsed_sec),
        ready_planters_count,
        blender_completed: !prev_blender_ready && next_blender_ready,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::catalog::global_catalog;
    use crate::systems::items::{create_initial_consumable_items, create_initial_inventory};
    use crate::types::{
        BackpackId, BeeSpeciesId, BlenderJob, GameStats, OwnedBee, PollenByColor, ToolId,
    };

    fn make_test_state(now_ms: u64) -> GameSaveState {
        GameSaveState {
            save_version: 10,
            last_saved_at_ms: Some(now_ms),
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
            nectars: None,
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
    fn phase_2_planters_lifecycle_buy_plant_growth_boost_harvest() {
        let catalog = global_catalog().expect("catalog");
        let mut s = make_test_state(10_000);
        s.honey = 100_000.0;
        s.tickets = 20.0;

        // Buy 2 consumable paper planters
        let b1 = buy_planter(catalog, &s, PlanterId::Paper);
        assert!(b1.ok);
        let b2 = buy_planter(catalog, &b1.state, PlanterId::Paper);
        assert!(b2.ok);
        assert_eq!(get_planter_owned_count(catalog, &b2.state, PlanterId::Paper), 2);

        // Buy reusable plastic planter (cannot buy a duplicate)
        let bp1 = buy_planter(catalog, &b2.state, PlanterId::Plastic);
        assert!(bp1.ok);
        let bp_dup = buy_planter(catalog, &bp1.state, PlanterId::Plastic);
        assert!(!bp_dup.ok);
        s = bp1.state;

        // Cannot buy candy planter without 5 gumdrops
        assert!(!buy_planter(catalog, &s, PlanterId::Candy).ok);
        s = add_inventory_item(catalog, &s, ItemId::Gumdrops, 5);
        let bc1 = buy_planter(catalog, &s, PlanterId::Candy);
        assert!(bc1.ok);
        assert_eq!(get_item_count(catalog, &bc1.state, ItemId::Gumdrops), 0);
        s = bc1.state;

        // Locked field blocks planting
        let locked_attempt = plant_planter(catalog, &s, PlanterId::Paper, FieldId::Coconut, 10_000, None, None);
        assert!(!locked_attempt.ok);

        // Plant paper on clover, plastic on blue_flower, candy on sunflower
        let p1 = plant_planter(catalog, &s, PlanterId::Paper, FieldId::Clover, 10_000, None, None);
        assert!(p1.ok);
        assert_eq!(get_planter_owned_count(catalog, &p1.state, PlanterId::Paper), 1);

        // Cannot plant a second planter on clover
        assert!(!plant_planter(catalog, &p1.state, PlanterId::Plastic, FieldId::Clover, 10_000, None, None).ok);

        let p2 = plant_planter(catalog, &p1.state, PlanterId::Plastic, FieldId::BlueFlower, 10_000, None, None);
        assert!(p2.ok);
        assert_eq!(get_planter_owned_count(catalog, &p2.state, PlanterId::Plastic), 1);
        assert!(is_planter_planted(&p2.state, PlanterId::Plastic));
        assert!(!plant_planter(catalog, &p2.state, PlanterId::Plastic, FieldId::Dandelion, 10_000, None, None).ok);

        let p3 = plant_planter(catalog, &p2.state, PlanterId::Candy, FieldId::Sunflower, 10_000, None, None);
        assert!(p3.ok);
        assert_eq!(
            p3.state.planters.as_ref().map(|v| v.len()).unwrap_or(0),
            catalog.planters.max_active_planters
        );

        // Max 3 active planters enforced
        assert!(!plant_planter(catalog, &p3.state, PlanterId::Paper, FieldId::Dandelion, 10_000, None, None).ok);

        // Advance planters: candy on white field (sunflower) grows 1.25x faster
        let mut grown = advance_planters(catalog, &p3.state, 20.0);
        let paper_slot = {
            let entry = grown
                .planters
                .as_ref()
                .expect("planters")
                .iter()
                .find(|e| e.planter_id == "paper")
                .expect("paper");
            assert_eq!(entry.progress_sec, 20.0);
            entry.slot
        };
        let candy_entry = grown
            .planters
            .as_ref()
            .expect("planters")
            .iter()
            .find(|e| e.planter_id == "candy")
            .expect("candy");
        assert_eq!(candy_entry.progress_sec, 25.0);

        // Field gather boost accelerates planters on that field
        grown = boost_planters_on_field(&grown, FieldId::Clover, 15.0);
        assert_eq!(
            grown
                .planters
                .as_ref()
                .expect("planters")
                .iter()
                .find(|e| e.slot == paper_slot)
                .expect("paper")
                .progress_sec,
            35.0
        );

        // Cannot harvest before ready
        assert!(!harvest_planter(catalog, &grown, paper_slot, 0.2).ok);

        // Finish growth & harvest
        let candy_dur = catalog.planter_by_id[&PlanterId::Candy].duration_sec;
        grown = advance_planters(catalog, &grown, candy_dur);
        let ready_paper = grown
            .planters
            .as_ref()
            .expect("planters")
            .iter()
            .find(|e| e.slot == paper_slot)
            .expect("paper");
        assert!(is_planter_ready(ready_paper));

        let harvested_paper = harvest_planter(catalog, &grown, paper_slot, 0.2);
        assert!(harvested_paper.ok);
        assert_eq!(
            harvested_paper.nectar_kind,
            Some(catalog.planters.field_nectar_map[&FieldId::Clover])
        );
        assert!(harvested_paper.nectar_gained_sec > 0.0);
        assert!(harvested_paper.honey_gained > 0.0);
        assert!(harvested_paper.treats_gained >= 2);
        assert_eq!(
            harvested_paper
                .state
                .nectars
                .as_ref()
                .and_then(|n| n.get(&NectarKind::Refreshing).copied())
                .unwrap_or(0.0),
            harvested_paper.nectar_gained_sec
        );

        // Harvest reusable plastic: remains owned & available to plant again
        let plastic_slot = harvested_paper
            .state
            .planters
            .as_ref()
            .expect("planters")
            .iter()
            .find(|e| e.planter_id == "plastic")
            .expect("plastic")
            .slot;
        let harvested_plastic = harvest_planter(catalog, &harvested_paper.state, plastic_slot, 0.5);
        assert!(harvested_plastic.ok);
        assert!(!is_planter_planted(&harvested_plastic.state, PlanterId::Plastic));
        assert_eq!(
            get_planter_owned_count(catalog, &harvested_plastic.state, PlanterId::Plastic),
            1
        );
        assert!(
            plant_planter(
                catalog,
                &harvested_plastic.state,
                PlanterId::Plastic,
                FieldId::BlueFlower,
                50_000,
                None,
                None,
            )
            .ok
        );
    }

    #[test]
    fn phase_2_nectars_decay_and_offline_progress() {
        let catalog = global_catalog().expect("catalog");
        let cap = catalog.planters.nectar_cap_sec;
        let mut s = make_test_state(10_000);
        s.last_saved_at_ms = Some(1_000_000);
        s.nectars = Some(BTreeMap::from([
            (NectarKind::Comforting, cap),
            (NectarKind::Refreshing, 1800.0),
            (NectarKind::Satisfying, cap),
            (NectarKind::Motivating, cap),
            (NectarKind::Invigorating, cap),
        ]));
        s.planters = Some(vec![PlanterSaveEntry {
            slot: 0,
            planter_id: "paper".to_string(),
            field_id: FieldId::Clover,
            planted_at_ms: 1_000_000,
            duration_sec: 90.0,
            progress_sec: 0.0,
            x: None,
            y: None,
        }]);

        let nectar_bonus = get_nectar_bonuses(catalog, Some(&s));
        assert_eq!(nectar_bonus.active_count, 5);
        assert!(nectar_bonus.white_bonus > 0.0);
        assert!(nectar_bonus.blue_bonus > 0.0);
        assert!(nectar_bonus.red_bonus > 0.0);
        assert!(nectar_bonus.convert_bonus > 0.0);
        assert!(nectar_bonus.attack_bonus > 0.0);
        assert!(nectar_bonus.gather_bonus > 0.0);
        assert_eq!(get_nectar_hud_entries(catalog, &s).len(), 5);

        // Offline progress advances planters & decays nectars cleanly
        let resumed = apply_offline_progress(catalog, &s, 1_000_000 + 120_000);
        assert_eq!(resumed.planters.as_ref().expect("planters")[0].progress_sec, 90.0);
        assert_eq!(
            resumed
                .nectars
                .as_ref()
                .and_then(|n| n.get(&NectarKind::Refreshing).copied()),
            Some(1680.0)
        );

        let zeroed = decay_nectars(catalog, &resumed, 5000.0);
        assert_eq!(
            zeroed
                .nectars
                .as_ref()
                .and_then(|n| n.get(&NectarKind::Refreshing).copied()),
            None
        );
    }

    #[test]
    fn phase_8_offline_summary_captures_planter_and_blender() {
        let catalog = global_catalog().expect("catalog");
        let s = make_test_state(10_000);
        let mut with_work = s;
        with_work.last_saved_at_ms = Some(1_000_000);
        with_work.planters = Some(vec![PlanterSaveEntry {
            slot: 0,
            planter_id: "paper".to_string(),
            field_id: FieldId::Clover,
            planted_at_ms: 1_000_000,
            duration_sec: 120.0,
            progress_sec: 10.0,
            x: None,
            y: None,
        }]);
        with_work.blender_queue = Some(BlenderJob {
            recipe_id: catalog.planters.blender_recipes[0].id,
            count: 1,
            duration_sec: 60.0,
            progress_sec: 5.0,
            started_at_ms: 1_000_000,
        });

        let short_offline = apply_offline_progress(catalog, &with_work, 1_030_000);
        assert_eq!(
            compute_offline_summary(catalog, &with_work, &short_offline, 1_030_000),
            None
        );

        let long_now = 1_000_000 + 180_000;
        let long_offline = apply_offline_progress(catalog, &with_work, long_now);
        let summary =
            compute_offline_summary(catalog, &with_work, &long_offline, long_now).expect("summary");
        assert_eq!(summary.elapsed_sec, 180.0);
        assert_eq!(summary.ready_planters_count, 1);
        assert!(summary.blender_completed);
    }

    #[test]
    fn d2_planters_field_bonus_reclaim_and_bitterberry_color_match() {
        let catalog = global_catalog().expect("catalog");
        let mut s = make_test_state(1_000);
        s.honey = 50_000.0;
        s.hive_slots = 15;
        s.bees = (0..15)
            .map(|i| OwnedBee {
                uid: format!("d2-b-{i}"),
                species_id: BeeSpeciesId::Basic,
                level: 1,
                xp: Some(0.0),
                hive_slot: None,
                gifted: Some(false),
                mutation: None,
                radioactive: None,
            })
            .collect();
        s = add_inventory_item(catalog, &s, ItemId::BlueExtract, 10);
        s = add_inventory_item(catalog, &s, ItemId::SoftWax, 10);

        // Baseline field multiplier is 1.0
        assert_eq!(get_planter_field_bonus_mult(catalog, Some(&s), FieldId::PineTree), 1.0);

        // Blue Clay planter planted on Pine Tree (dominantColor: 'blue') gets +10% base + 6% color match = 1.16 growing
        s = buy_planter(catalog, &s, PlanterId::BlueClay).state;
        let planted = plant_planter(
            catalog,
            &s,
            PlanterId::BlueClay,
            FieldId::PineTree,
            1_000,
            Some(0.0),
            Some(0.0),
        );
        assert!(planted.ok);
        s = planted.state;
        assert_eq!(get_planter_field_bonus_mult(catalog, Some(&s), FieldId::PineTree), 1.16);
        assert_eq!(get_planter_field_bonus_mult(catalog, Some(&s), FieldId::Dandelion), 1.0);

        // When ready -> 1.18 + 0.06 = 1.24
        let (slot, dur) = {
            let entry = &s.planters.as_ref().expect("planters")[0];
            (entry.slot, entry.duration_sec)
        };
        s = advance_planters(catalog, &s, dur);
        assert_eq!(get_planter_field_bonus_mult(catalog, Some(&s), FieldId::PineTree), 1.24);

        // Harvesting on matching color with rng < 0.5 yields bitterberry
        let harvested = harvest_planter(catalog, &s, slot, 0.25);
        assert!(harvested.ok);
        assert!(harvested.items_gained.get(&ItemId::Bitterberry).copied().unwrap_or(0) >= 1);
        assert_eq!(
            get_planter_field_bonus_mult(catalog, Some(&harvested.state), FieldId::PineTree),
            1.0
        );

        // Reclaim removes growing reusable planter without losing ownership in inventory
        let re_planted = plant_planter(
            catalog,
            &harvested.state,
            PlanterId::BlueClay,
            FieldId::PineTree,
            2_000,
            Some(0.0),
            Some(0.0),
        );
        assert!(re_planted.ok);
        let re_slot = re_planted.entry.expect("entry").slot;
        let reclaimed = reclaim_planter(catalog, &re_planted.state, re_slot);
        assert!(reclaimed.ok);
        assert_eq!(reclaimed.state.planters.as_ref().map(|v| v.len()).unwrap_or(0), 0);
        assert_eq!(
            get_planter_owned_count(catalog, &reclaimed.state, PlanterId::BlueClay),
            1
        );
    }
}
