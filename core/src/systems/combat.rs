//! Боевые расчёты мобов, боссов, динамических уровней, упреждающего прицела и наград (`src/game/systems/combat.ts`).

use std::collections::BTreeMap;

use crate::catalog::GameCatalog;
use crate::error::{CoreError, CoreResult};
use crate::math::js_round;
use crate::systems::economy::add_direct_honey;
use crate::systems::items::add_inventory_item;
use crate::systems::world::get_unlocked_fields;
use crate::types::{
    BossDef, BossKind, FieldDef, FieldId, GameSaveState, ItemId, MobDef, WorldPoint,
};

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct ScaledMobStats {
    pub max_hp: f64,
    pub damage: f64,
    pub reward_honey: f64,
    pub reward_treats: f64,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct ComputedBossRewards {
    pub honey: f64,
    pub treats: f64,
    pub tickets: f64,
    pub item_id: Option<ItemId>,
    pub item_count: u32,
}

#[derive(Debug, Clone, PartialEq)]
pub struct ApplyBossDefeatResult {
    pub state: GameSaveState,
    pub rewards: ComputedBossRewards,
}

/// Индекс прогрессии игрока для масштабирования уровней мобов и боссов (1:1 `getProgressPower`).
pub fn get_progress_power(catalog: &GameCatalog, state: &GameSaveState) -> f64 {
    let bee_count_factor = 0.0_f64.max((state.bees.len() as f64) - 1.0) * 0.55;
    let total_levels: f64 = state.bees.iter().map(|b| b.level.max(1) as f64).sum();
    let avg_bee_level = if state.bees.is_empty() {
        1.0
    } else {
        total_levels / (state.bees.len() as f64)
    };
    let bee_level_factor = 0.0_f64.max(avg_bee_level - 1.0) * 0.9;

    let tool_idx = catalog
        .equipment
        .tools
        .iter()
        .position(|t| t.id == state.tool_id)
        .unwrap_or(0) as f64;
    let pack_idx = catalog
        .equipment
        .backpacks
        .iter()
        .position(|b| b.id == state.backpack_id)
        .unwrap_or(0) as f64;
    let equip_bonus_count = (if state.mask_id.is_some() { 1 } else { 0 }
        + if state.boots_id.is_some() { 1 } else { 0 }
        + if state.belt_id.is_some() { 1 } else { 0 }
        + if state.guard_id.is_some() { 1 } else { 0 }) as f64;
    let gear_factor = tool_idx * 0.45 + pack_idx * 0.35 + equip_bonus_count * 0.45;
    let boss_kills_factor = 8.0_f64.min((state.stats.bosses_defeated.unwrap_or(0) as f64) * 0.25);

    js_round((bee_count_factor + bee_level_factor + gear_factor + boss_kills_factor) * 100.0)
        / 100.0
}

/// Динамический уровень полевого моба `[1..=20]` (1:1 `getMobLevel`).
pub fn get_mob_level(catalog: &GameCatalog, state: &GameSaveState, base_difficulty: f64) -> u32 {
    let power = get_progress_power(catalog, state);
    let base = 1.0_f64.max(base_difficulty.floor());
    1.0_f64.max(20.0_f64.min((base + power * 0.42).floor())) as u32
}

/// Динамический уровень босса `[1..=25]` по победам и общему прогрессу (1:1 `getBossDynamicLevel`).
pub fn get_boss_dynamic_level(
    catalog: &GameCatalog,
    state: &GameSaveState,
    kind: BossKind,
    base_difficulty: f64,
) -> u32 {
    let kills = state
        .stats
        .bosses_by_kind
        .as_ref()
        .and_then(|m| m.get(&kind))
        .copied()
        .unwrap_or(0) as f64;
    let kill_based = 1.0 + kills;
    let progress_based =
        (1.0_f64.max(base_difficulty.floor()) + get_progress_power(catalog, state) * 0.35).floor();
    1.0_f64.max(25.0_f64.min(kill_based.max(progress_based))) as u32
}

/// Масштабированные статы и награды моба на уровне `level` (1:1 `getScaledMobStats`).
pub fn get_scaled_mob_stats(def: &MobDef, level: u32) -> ScaledMobStats {
    let safe_level = level.max(1);
    if safe_level == 1 {
        return ScaledMobStats {
            max_hp: def.max_hp,
            damage: def.damage,
            reward_honey: def.reward_honey,
            reward_treats: def.reward_treats,
        };
    }
    let extra = (safe_level - 1) as f64;
    ScaledMobStats {
        max_hp: js_round(def.max_hp * (1.0 + extra * 0.28)),
        damage: js_round(def.damage * (1.0 + extra * 0.14)),
        reward_honey: js_round(def.reward_honey * (1.0 + extra * 0.32)),
        reward_treats: def.reward_treats + (extra * 0.6).floor(),
    }
}

/// Масштабированный максимум HP босса на уровне `level` (1:1 `getScaledBossMaxHp`).
pub fn get_scaled_boss_max_hp(base_hp: f64, level: u32) -> f64 {
    let safe_level = level.max(1);
    js_round(base_hp * 1.45_f64.powi((safe_level - 1) as i32))
}

/// Текущая фаза босса: `1` (выше 50% HP) или `2` (<= 50% HP, 1:1 `getBossPhase`).
pub fn get_boss_phase(hp: f64, max_hp: f64) -> u8 {
    if max_hp <= 0.0 {
        return 1;
    }
    if hp <= max_hp * 0.5 {
        2
    } else {
        1
    }
}

/// Урон удара босса с учётом множителя 2-й фазы (1:1 `computeBossStrikeDamage`).
pub fn compute_boss_strike_damage(base_damage: f64, phase: u8, phase2_mult: f64) -> f64 {
    let mult = if phase == 2 {
        1.0_f64.max(phase2_mult)
    } else {
        1.0
    };
    1.0_f64.max(js_round(base_damage * mult))
}

/// Вычисляет точку упреждающего прицеливания по текущей скорости цели (1:1 `computeLeadAimTarget`).
#[allow(clippy::too_many_arguments)]
pub fn compute_lead_aim_target(
    caster_x: f64,
    caster_y: f64,
    target_x: f64,
    target_y: f64,
    target_vx: f64,
    target_vy: f64,
    lead_sec: f64,
    max_lead_dist: f64,
) -> WorldPoint {
    let safe_lead = if lead_sec.is_finite() {
        0.0_f64.max(lead_sec)
    } else {
        0.0
    };
    let raw_lead_x = if target_vx.is_finite() { target_vx } else { 0.0 } * safe_lead;
    let raw_lead_y = if target_vy.is_finite() { target_vy } else { 0.0 } * safe_lead;
    let lead_mag = raw_lead_x.hypot(raw_lead_y);
    let clamp_mult = if lead_mag > max_lead_dist && lead_mag > 0.001 {
        max_lead_dist / lead_mag
    } else {
        1.0
    };
    let x = target_x + raw_lead_x * clamp_mult;
    let y = target_y + raw_lead_y * clamp_mult;
    if !x.is_finite() || !y.is_finite() {
        return WorldPoint {
            x: caster_x,
            y: caster_y,
        };
    }
    WorldPoint { x, y }
}

/// Награда за победу над боссом заданного уровня (1:1 `computeBossRewards`).
pub fn compute_boss_rewards(def: &BossDef, level: u32) -> ComputedBossRewards {
    let safe_level = level.max(1);
    let extra = (safe_level - 1) as f64;
    let scale = 1.35_f64.powi((safe_level - 1) as i32);
    let ticket_scale = def.reward_ticket_scale.unwrap_or(1.5);
    ComputedBossRewards {
        honey: js_round(def.reward_honey * scale),
        treats: js_round(def.reward_treats * scale),
        tickets: def.reward_tickets + (extra * ticket_scale).floor(),
        item_id: def.reward_item,
        item_count: if def.reward_item.is_some() {
            1.0_f64.max(js_round((def.reward_item_count.unwrap_or(1) as f64) * (1.0 + extra * 0.2)))
                as u32
        } else {
            0
        },
    }
}

/// Выбирает поле для бродячего босса среди открытых полей (1:1 `pickRogueField`).
pub fn pick_rogue_field<'a>(
    catalog: &'a GameCatalog,
    state: &GameSaveState,
    preferred_ids: &[FieldId],
    rng: f64,
) -> CoreResult<&'a FieldDef> {
    let unlocked = get_unlocked_fields(catalog, state);
    let pool: Vec<&'a FieldDef> = unlocked
        .iter()
        .copied()
        .filter(|f| preferred_ids.contains(&f.id))
        .collect();
    let fallback_first = catalog
        .world
        .fields
        .first()
        .ok_or_else(|| CoreError::InvalidState("catalog.world.fields is empty".into()))?;
    let candidates: Vec<&'a FieldDef> = if !pool.is_empty() {
        pool
    } else if !unlocked.is_empty() {
        unlocked
    } else {
        vec![fallback_first]
    };
    let clamped = if rng.is_finite() { rng } else { 0.0 }.clamp(0.0, 0.999999);
    let idx = (clamped * (candidates.len() as f64)).floor() as usize;
    Ok(candidates.get(idx).copied().unwrap_or(fallback_first))
}

/// Начисляет награды, статистику и таймстамп за победу над боссом (1:1 `applyBossDefeatRewards`).
pub fn apply_boss_defeat_rewards(
    catalog: &GameCatalog,
    state: &GameSaveState,
    def: &BossDef,
    level: u32,
    now_ms: Option<u64>,
) -> ApplyBossDefeatResult {
    let rewards = compute_boss_rewards(def, level);
    let mut next = add_direct_honey(state, rewards.honey);
    next = add_inventory_item(catalog, &next, ItemId::Treat, rewards.treats as i64);
    if let Some(item_id) = rewards.item_id {
        if rewards.item_count > 0 {
            next = add_inventory_item(catalog, &next, item_id, rewards.item_count as i64);
        }
    }

    let mut next_events = next.events.clone().unwrap_or_default();
    if let Some(ms) = now_ms {
        if def.kind == BossKind::ViciousBee {
            next_events.last_vicious_at_ms = Some(ms);
        }
    }

    let mut next_bosses_by_kind = next.stats.bosses_by_kind.clone().unwrap_or_else(BTreeMap::new);
    let prev_kind_kills = next_bosses_by_kind.get(&def.kind).copied().unwrap_or(0);
    next_bosses_by_kind.insert(def.kind, prev_kind_kills + 1);

    next.tickets = next.tickets + rewards.tickets;
    next.events = Some(next_events);
    next.stats.bear_boss_defeats = next.stats.bear_boss_defeats + 1;
    next.stats.bosses_defeated = Some(next.stats.bosses_defeated.unwrap_or(0) + 1);
    next.stats.bosses_by_kind = Some(next_bosses_by_kind);

    ApplyBossDefeatResult {
        state: next,
        rewards,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    use crate::catalog::global_catalog;
    use crate::systems::items::{
        create_initial_consumable_items, create_initial_inventory, get_item_count,
    };
    use crate::systems::world::is_field_gate_open;
    use crate::types::{
        BackpackId, BeeSpeciesId, BeltId, BootsId, GameStats, MaskId, MobKind, OwnedBee,
        PollenByColor, ToolId,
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
            active_boss_drop: None,
            badges: Some(Vec::new()),
            claimed_badges: Some(Vec::new()),
            claimed_meta_milestones: Some(Vec::new()),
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
    fn phase_1_combat_helpers_scale_hp_phase_2_strikes_rogue_field_selection_and_drops() {
        // Из `src/game/logic.test.ts` L1114-1143
        let cat = global_catalog().expect("catalog");
        assert_eq!(get_scaled_boss_max_hp(1000.0, 1), 1000.0);
        assert_eq!(get_scaled_boss_max_hp(1000.0, 2), 1450.0);

        assert_eq!(get_boss_phase(600.0, 1000.0), 1);
        assert_eq!(get_boss_phase(500.0, 1000.0), 2);
        assert_eq!(get_boss_phase(1.0, 1000.0), 2);

        assert_eq!(compute_boss_strike_damage(40.0, 1, 1.35), 40.0);
        assert_eq!(compute_boss_strike_damage(40.0, 2, 1.35), 54.0);

        let crab = &cat.boss_by_id[&BossKind::CoconutCrab];
        let lvl2_rewards = compute_boss_rewards(crab, 2);
        assert!(lvl2_rewards.honey > crab.reward_honey);
        assert_eq!(lvl2_rewards.item_id, Some(ItemId::TropicalDrink));
        assert!(lvl2_rewards.item_count >= 2);

        let starter = make_test_state();
        for r in [0.0, 0.25, 0.5, 0.99] {
            let picked = pick_rogue_field(
                cat,
                &starter,
                &[
                    FieldId::Coconut,
                    FieldId::Pepper,
                    FieldId::Clover,
                    FieldId::Dandelion,
                ],
                r,
            )
            .expect("field");
            assert!(is_field_gate_open(&starter, picked.required_bees));
        }

        let vicious = &cat.boss_by_id[&BossKind::ViciousBee];
        let vicious_kill =
            apply_boss_defeat_rewards(cat, &starter, vicious, 1, Some(1_700_000_555_000));
        assert!(vicious_kill.state.honey > starter.honey);
        assert!(get_item_count(cat, &vicious_kill.state, ItemId::Stinger) >= 3);
        assert_eq!(
            vicious_kill
                .state
                .stats
                .bosses_by_kind
                .as_ref()
                .and_then(|m| m.get(&BossKind::ViciousBee))
                .copied(),
            Some(1)
        );
        assert_eq!(
            vicious_kill
                .state
                .events
                .as_ref()
                .and_then(|e| e.last_vicious_at_ms),
            Some(1_700_000_555_000)
        );
    }

    #[test]
    fn c3_mob_boss_attack_style_coverage_and_compute_lead_aim_target_velocity_prediction() {
        // Из `src/game/logic.test.ts` L2828-2844
        let cat = global_catalog().expect("catalog");
        for mob in cat.entities.mobs.values() {
            assert!(
                mob.attack_style.is_some(),
                "mob {:?} should declare attackStyle",
                mob.kind
            );
        }
        for boss in &cat.entities.bosses {
            assert!(
                boss.attack_style.is_some(),
                "boss {:?} should declare attackStyle",
                boss.kind
            );
        }

        let ahead = compute_lead_aim_target(0.0, 0.0, 100.0, 50.0, 200.0, -100.0, 0.5, 145.0);
        assert_eq!(js_round(ahead.x), 200.0);
        assert_eq!(js_round(ahead.y), 0.0);

        let clamped = compute_lead_aim_target(0.0, 0.0, 100.0, 100.0, 1000.0, 0.0, 1.0, 120.0);
        assert_eq!(js_round(clamped.x), 220.0);
        assert_eq!(js_round(clamped.y), 100.0);
    }

    #[test]
    fn c4_mob_and_boss_level_scales_monotonically_with_progress_power() {
        // Из `src/game/logic.test.ts` L2846-2894
        let cat = global_catalog().expect("catalog");
        let starter = make_test_state();
        let starter_power = get_progress_power(cat, &starter);
        assert_eq!(get_mob_level(cat, &starter, 1.0), 1);

        let mut late_game = starter.clone();
        late_game.tool_id = ToolId::PorcelainDipper;
        late_game.backpack_id = BackpackId::PortOHive;
        late_game.mask_id = Some(MaskId::GummyMask);
        late_game.boots_id = Some(BootsId::CoconutClogs);
        late_game.belt_id = Some(BeltId::PetalBelt);
        late_game.bees = (0..20)
            .map(|i| OwnedBee {
                uid: format!("b-{i}"),
                species_id: BeeSpeciesId::Basic,
                level: 8,
                xp: Some(0.0),
                hive_slot: Some(i as u32),
                gifted: Some(false),
                mutation: None,
                radioactive: None,
            })
            .collect();
        late_game.stats.bosses_defeated = Some(12);
        let mut bosses_by_kind = BTreeMap::new();
        bosses_by_kind.insert(BossKind::KingBeetle, 4);
        late_game.stats.bosses_by_kind = Some(bosses_by_kind);

        assert!(get_progress_power(cat, &late_game) > starter_power + 10.0);
        assert!(get_mob_level(cat, &late_game, 1.0) > get_mob_level(cat, &starter, 1.0));
        assert!(get_boss_dynamic_level(cat, &late_game, BossKind::KingBeetle, 1.0) >= 5);

        let ladybug = MobDef {
            kind: MobKind::Ladybug,
            name: "Божья коровка".to_string(),
            attack_style: None,
            max_hp: 60.0,
            damage: 10.0,
            speed: 126.0,
            aggro_radius: 280.0,
            attack_cooldown: 1.25,
            respawn_sec: 28.0,
            body_color: "#EF4444".to_string(),
            accent_color: "#1C1917".to_string(),
            reward_honey: 45.0,
            reward_treats: 2.0,
            ticket_chance: 0.25,
            berry_drop: None,
            loot_table: None,
            sticker_pool: None,
            sticker_chance: None,
        };
        assert_eq!(get_scaled_mob_stats(&ladybug, 1).max_hp, 60.0);
        assert!(get_scaled_mob_stats(&ladybug, 5).max_hp > 120.0);
        assert!(get_scaled_mob_stats(&ladybug, 5).reward_honey > 90.0);
    }
}
