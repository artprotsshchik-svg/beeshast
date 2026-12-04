//! Контроллер роя пчёл (1:1 порт `src/game/engine/BeeSwarmController.ts` L1–1038
//! и `getHiveCellWorldPosition` из `src/game/render/characters.ts` L1393–1412).

use std::collections::{HashMap, HashSet};
use std::f64::consts::PI;

use crate::catalog::GameCatalog;
use crate::logic::{
    add_colored_pollen_batch, add_direct_honey, get_active_synergies, get_bee_beequip_multipliers,
    get_bee_flower_color_multiplier, get_bee_power_multiplier, get_color_pollen_buff_multiplier,
    get_convert_rate_per_sec, get_crit_stats, get_effective_bee_slot, get_equipped_beequip_for_bee,
    get_field_wind_bonus, get_gather_coefficient, get_gifted_bonuses, get_swarm_attack_multiplier,
    is_field_gate_open, parse_beequip_id, BeeBeequipMultipliers,
};
use crate::math::js_round;
use crate::types::{
    BeeColor, BeeMutationKind, BeeSpeciesId, BossKind, BossSpawnMode, FieldDef, FieldId,
    GamePhase, GameSaveState, PollenByColor, PollenColor, SynergyId, WorldPoint,
};

use super::ctx::{EngineRuntimeContext, SimAbilitySound, SimSound, WorldCombatTargetKind};
use super::entities::{BeeActor, BeeConvertPhase, BeeState, FlowerEntity};

const WORLD_HIVE_COLS: usize = 5;
const WORLD_HIVE_CELL_X: f64 = 64.0;
const WORLD_HIVE_CELL_Y: f64 = 54.0;

/// Вычисляет мировые координаты соты улья по индексу слота (1:1 `getHiveCellWorldPosition`).
pub fn get_hive_cell_world_position(catalog: &GameCatalog, slot_index: usize) -> WorldPoint {
    let hx = catalog.constants.hive_plaza.hive_x;
    let hy_base = catalog.constants.hive_plaza.hive_y + 155.0;
    let col = slot_index % WORLD_HIVE_COLS;
    let row = slot_index / WORLD_HIVE_COLS;
    let stagger = if (row & 1) == 1 {
        WORLD_HIVE_CELL_X * 0.5
    } else {
        0.0
    };
    WorldPoint {
        x: hx
            - ((WORLD_HIVE_COLS as f64) - 0.5) * (WORLD_HIVE_CELL_X * 0.5)
            + (col as f64) * WORLD_HIVE_CELL_X
            + stagger,
        y: hy_base - 46.0 - (row as f64) * WORLD_HIVE_CELL_Y,
    }
}

#[derive(Debug, Clone)]
enum SwarmCombatAction {
    Boss(BossKind),
    WorldEvent(WorldCombatTargetKind),
    RoboMob(u64),
    Mob(String),
}

#[derive(Debug, Clone)]
struct SwarmCombatTarget {
    key: String,
    x: f64,
    y: f64,
    speed: f64,
    hit_radius: f64,
    is_boss: bool,
    action: SwarmCombatAction,
}

fn boss_kind_key(kind: BossKind) -> &'static str {
    match kind {
        BossKind::KingBeetle => "king_beetle",
        BossKind::TunnelGolem => "tunnel_golem",
        BossKind::StumpSnail => "stump_snail",
        BossKind::CommandoChick => "commando_chick",
        BossKind::CoconutCrab => "coconut_crab",
        BossKind::MondoChick => "mondo_chick",
        BossKind::ViciousBee => "vicious_bee",
    }
}

fn bee_color_matches_pollen(bee_color: BeeColor, flower_color: PollenColor) -> bool {
    matches!(
        (bee_color, flower_color),
        (BeeColor::White, PollenColor::White)
            | (BeeColor::Blue, PollenColor::Blue)
            | (BeeColor::Red, PollenColor::Red)
    )
}

fn steer_bee_by_species(bee: &mut BeeActor, tx: f64, ty: f64, speed: f64, dt: f64) {
    let dx = tx - bee.x;
    let dy = ty - bee.y;
    let dist = dx.hypot(dy);
    if dist <= 1.0 {
        return;
    }

    let mut nx = dx / dist;
    let mut ny = dy / dist;

    if bee.species_id == BeeSpeciesId::Shocked || bee.species_id == BeeSpeciesId::Hasty {
        let zig = (bee.zig_phase * 2.1).sin() * 0.48;
        nx += -ny * zig;
        ny += nx * zig;
    } else if bee.species_id == BeeSpeciesId::Bomber || bee.species_id == BeeSpeciesId::Rascal {
        ny += if dist > 45.0 { -0.22 } else { 0.22 };
    } else if bee.species_id == BeeSpeciesId::Honey || bee.species_id == BeeSpeciesId::Music {
        ny += (bee.zig_phase * 0.55).sin() * 0.28;
    } else if bee.species_id == BeeSpeciesId::Royal || bee.species_id == BeeSpeciesId::Fuzzy {
        let swoop = (bee.orbit_angle * 1.6).cos() * 0.3;
        nx += -ny * swoop;
        ny += nx * swoop;
    }

    let mut norm_len = nx.hypot(ny);
    if norm_len == 0.0 {
        norm_len = 1.0;
    }
    nx /= norm_len;
    ny /= norm_len;

    let step = dist.min(speed * dt);
    bee.vx = nx * speed;
    bee.vy = ny * speed;
    bee.x += nx * step;
    bee.y += ny * step;
}

fn pick_flower_for_bee(
    actors: &[BeeActor],
    bee_idx: usize,
    claimed_flowers: &HashSet<String>,
    save: &GameSaveState,
    ctx: &dyn EngineRuntimeContext,
) -> Option<FlowerEntity> {
    let bee = &actors[bee_idx];
    let species = ctx.catalog().bee_species.get(&bee.species_id)?;
    let mut best: Option<FlowerEntity> = None;
    let mut best_score = f64::INFINITY;
    let pos = ctx.get_player_pos();
    let max_r = if bee.species_id == BeeSpeciesId::Royal || bee.species_id == BeeSpeciesId::Looker {
        760.0
    } else {
        600.0
    };
    let max_dist_sq = max_r * max_r;
    let anchor_x = if bee.species_id == BeeSpeciesId::Basic && bee.chain_remaining > 0 {
        bee.x
    } else {
        pos.x
    };
    let anchor_y = if bee.species_id == BeeSpeciesId::Basic && bee.chain_remaining > 0 {
        bee.y
    } else {
        pos.y
    };

    let mut peer_positions: Vec<WorldPoint> = Vec::new();
    for other in actors {
        if other.uid == bee.uid {
            continue;
        }
        let Some(ref target_key) = other.target_flower_key else {
            continue;
        };
        if let Some(other_flower) = ctx.get_active_flower_by_key(target_key) {
            peer_positions.push(WorldPoint {
                x: other_flower.x,
                y: other_flower.y,
            });
        }
    }
    let spread_radius_sq = 74.0 * 74.0;
    let bee_x = bee.x;
    let bee_y = bee.y;
    let bee_species_id = bee.species_id;
    let bee_color = species.color;

    ctx.for_each_flower_in_box(
        anchor_x - max_r,
        anchor_x + max_r,
        anchor_y - max_r,
        anchor_y + max_r,
        &mut |f| {
            if f.pollen <= 0.5 || !ctx.is_flower_accessible(f, save) {
                return true;
            }
            let pdx = f.x - pos.x;
            let pdy = f.y - pos.y;
            let player_dist_sq = pdx * pdx + pdy * pdy;
            if player_dist_sq > max_dist_sq {
                return true;
            }
            let dx = f.x - bee_x;
            let dy = f.y - bee_y;
            let mut score = dx * dx + dy * dy;

            if player_dist_sq < 46.0 * 46.0 {
                score *= 2.4;
            }

            if claimed_flowers.contains(&f.key) {
                score *= 18.0;
            } else {
                for peer in &peer_positions {
                    let ox = f.x - peer.x;
                    let oy = f.y - peer.y;
                    if ox * ox + oy * oy < spread_radius_sq {
                        score *= 12.0;
                        break;
                    }
                }
            }

            if bee_color != BeeColor::Neutral && bee_color_matches_pollen(bee_color, f.pollen_color)
            {
                score *= 0.62;
            }

            if bee_species_id == BeeSpeciesId::Royal || bee_species_id == BeeSpeciesId::Fuzzy {
                if f.special_type == crate::types::FlowerSpecialType::Golden {
                    score *= 0.14;
                } else if f.special_type != crate::types::FlowerSpecialType::Normal {
                    score *= 0.42;
                }
            } else if bee_species_id == BeeSpeciesId::Honey
                && (f.special_type == crate::types::FlowerSpecialType::Rich
                    || f.special_type == crate::types::FlowerSpecialType::Golden)
            {
                score *= 0.48;
            }

            if score < best_score {
                best_score = score;
                best = Some(f.clone());
            }
            true
        },
    );

    best
}

/// Управляет акторами пчёл роя, поиском/сбором пыльцы, конвертацией у улья, боем и синергиями.
#[derive(Debug, Clone)]
pub struct BeeSwarmController {
    pub bee_actors: Vec<BeeActor>,
    prev_bee_count: usize,
    chain_explosion_cooldown: f64,
    storm_haste_cooldown: f64,
    golden_alchemy_cooldown: f64,
}

impl Default for BeeSwarmController {
    fn default() -> Self {
        Self {
            bee_actors: Vec::new(),
            prev_bee_count: 0,
            chain_explosion_cooldown: 2.0,
            storm_haste_cooldown: 3.0,
            golden_alchemy_cooldown: 5.0,
        }
    }
}

impl BeeSwarmController {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn init_from_save(&mut self, save: &GameSaveState) {
        self.prev_bee_count = save.bees.len();
    }

    pub fn sync_bees(&mut self, save: &GameSaveState, ctx: &mut dyn EngineRuntimeContext) {
        let new_count = save.bees.len();
        if new_count > self.prev_bee_count {
            let unlocked_gate = ctx
                .catalog()
                .constants
                .field_gates
                .iter()
                .copied()
                .find(|&g| self.prev_bee_count < (g as usize) && new_count >= (g as usize));
            if let Some(gate) = unlocked_gate {
                ctx.play_sound(SimSound::GateOpen);
                ctx.show_banner(
                    &format!("Открыты ворота {gate} пчёл!"),
                    Some("Новые поля доступны на карте"),
                    "#86EFAC",
                    Some(2.6),
                );
            }
        }
        self.prev_bee_count = new_count;

        let pos = ctx.get_player_pos();
        let mut existing_map: HashMap<String, BeeActor> = self
            .bee_actors
            .drain(..)
            .map(|b| (b.uid.clone(), b))
            .collect();

        let total_bees = save.bees.len().max(1) as f64;
        let base_attack_cd = ctx.catalog().constants.bee_base_attack_cooldown;
        let mut next_actors = Vec::with_capacity(save.bees.len());

        for (idx, owned) in save.bees.iter().enumerate() {
            let bq_color = get_equipped_beequip_for_bee(Some(save), &owned.uid)
                .and_then(|eq| parse_beequip_id(&eq.beequip_id))
                .and_then(|id| ctx.catalog().beequip_by_id.get(&id))
                .map(|def| def.color.clone());
            let slot_index = get_effective_bee_slot(ctx.catalog(), owned, idx) as usize;

            if let Some(mut existing) = existing_map.remove(&owned.uid) {
                existing.species_id = owned.species_id;
                existing.level = owned.level;
                existing.gifted = owned.gifted.unwrap_or(false);
                existing.mutation_kind = owned.mutation.map(|m| m.kind);
                existing.radioactive = owned.radioactive.unwrap_or(false);
                existing.beequip_color = bq_color;
                existing.slot_index = slot_index;
                next_actors.push(existing);
                continue;
            }

            let angle = ((idx as f64) / total_bees) * PI * 2.0;
            let r_ability = ctx.random_f64();
            let r_wing = ctx.random_f64();
            let r_zig = ctx.random_f64();
            let r_atk = ctx.random_f64();

            next_actors.push(BeeActor {
                uid: owned.uid.clone(),
                species_id: owned.species_id,
                level: owned.level,
                gifted: owned.gifted.unwrap_or(false),
                mutation_kind: owned.mutation.map(|m| m.kind),
                radioactive: owned.radioactive.unwrap_or(false),
                beequip_color: bq_color,
                x: pos.x - 24.0 + angle.cos() * 44.0,
                y: pos.y - 18.0 + angle.sin() * 36.0,
                vx: 0.0,
                vy: 0.0,
                altitude: if owned.species_id == BeeSpeciesId::Royal {
                    30.0
                } else {
                    18.0
                },
                state: BeeState::Patrol,
                target_flower_key: None,
                harvest_timer: 0.0,
                ability_timer: if idx == 0 {
                    1.5
                } else {
                    2.2 + (idx as f64) * 0.75 + r_ability * 1.4
                },
                wing_phase: r_wing * PI * 2.0,
                orbit_angle: angle,
                zig_phase: r_zig * PI * 2.0,
                dash_cooldown: 0.0,
                chain_remaining: 0,
                static_charge: 0.0,
                dive_phase: 0.0,
                attack_timer: base_attack_cd * (0.5 + r_atk * 0.6),
                slot_index,
                convert_phase: Some(BeeConvertPhase::ToPlayer),
                convert_pollen_carry: 0.0,
                convert_wait_timer: 0.0,
                combat_target_key: None,
                combat_overshoot_x: 0.0,
                combat_overshoot_y: 0.0,
                combat_overshoot_timer: 0.0,
                combat_dash_phase: 0.0,
            });
        }

        self.bee_actors = next_actors;
    }

    pub fn reset_positions_near(&mut self, x: f64, y: f64) {
        let len = self.bee_actors.len().max(1) as f64;
        for (i, b) in self.bee_actors.iter_mut().enumerate() {
            let ang = ((i as f64) / len) * PI * 2.0;
            b.x = x + ang.cos() * 44.0;
            b.y = y - 22.0 + ang.sin() * 28.0;
            b.target_flower_key = None;
            b.state = BeeState::Patrol;
        }
    }

    pub fn update(
        &mut self,
        dt: f64,
        save: &GameSaveState,
        active_field: &FieldDef,
        haste_mult: f64,
        backpack_full: bool,
        ctx: &mut dyn EngineRuntimeContext,
    ) {
        let pos = ctx.get_player_pos();
        let move_dir = ctx.get_last_move_dir();
        let walking = ctx.is_player_walking();
        let phase = ctx.get_phase();
        let buffs = ctx.get_buffs().clone();
        let elapsed_sec = ctx.get_elapsed_sec();
        let now_ms = ctx.now_ms();
        let on_field = ctx.is_player_on_field();
        let converting = phase == GamePhase::Playing && ctx.is_converting() && save.pollen > 0.0;
        let total_convert_rate = if converting {
            get_convert_rate_per_sec(ctx.catalog(), save, Some(&buffs), elapsed_sec)
        } else {
            0.0
        };

        let active_synergies: Vec<SynergyId> = get_active_synergies(ctx.catalog(), &save.bees)
            .into_iter()
            .map(|s| s.id)
            .collect();
        let coeff = get_gather_coefficient(ctx.catalog(), save);
        let crit = get_crit_stats(ctx.catalog(), Some(&buffs), &save.bees, elapsed_sec, Some(save));
        let gifted = get_gifted_bonuses(&save.bees);
        let royal_swarm_speed_mult = 1.0 + gifted.swarm_gather_speed_bonus;
        let bee_base_speed = ctx.catalog().constants.bee_base_speed;
        let bee_convert_speed_mult = ctx.catalog().constants.bee_convert_speed_mult;
        let bee_base_attack_cooldown = ctx.catalog().constants.bee_base_attack_cooldown;

        self.chain_explosion_cooldown = (self.chain_explosion_cooldown - dt).max(0.0);
        self.storm_haste_cooldown = (self.storm_haste_cooldown - dt).max(0.0);
        self.golden_alchemy_cooldown = (self.golden_alchemy_cooldown - dt).max(0.0);

        let mut bee_batch = PollenByColor::default();
        let mut direct_honey_from_bees = 0.0_f64;

        let royal_positions: Vec<WorldPoint> = self
            .bee_actors
            .iter()
            .filter(|b| b.species_id == BeeSpeciesId::Royal)
            .map(|b| WorldPoint { x: b.x, y: b.y })
            .collect();

        let mut claimed_flowers: HashSet<String> = self
            .bee_actors
            .iter()
            .filter_map(|b| b.target_flower_key.clone())
            .collect();

        let mut combat_targets: Vec<SwarmCombatTarget> = Vec::new();
        if phase == GamePhase::Playing && !converting {
            for boss in ctx.get_bosses() {
                if !boss.active || boss.hp <= 0.0 {
                    continue;
                }
                let Some(b_def) = ctx.catalog().boss_by_id.get(&boss.kind) else {
                    continue;
                };
                if b_def.spawn_mode.unwrap_or(BossSpawnMode::Fixed) == BossSpawnMode::Fixed
                    && !is_field_gate_open(save, b_def.required_bees.unwrap_or(0))
                {
                    continue;
                }
                if (boss.x - pos.x).hypot(boss.y - pos.y) <= 440.0 {
                    combat_targets.push(SwarmCombatTarget {
                        key: format!("boss:{}", boss_kind_key(boss.kind)),
                        x: boss.x,
                        y: boss.y,
                        speed: b_def.speed * if boss.phase == 2 { 1.15 } else { 1.0 },
                        hit_radius: 40.0,
                        is_boss: true,
                        action: SwarmCombatAction::Boss(boss.kind),
                    });
                }
            }
            for wt in ctx.get_world_combat_targets() {
                if (wt.x - pos.x).hypot(wt.y - pos.y) <= 400.0 {
                    combat_targets.push(SwarmCombatTarget {
                        key: wt.key,
                        x: wt.x,
                        y: wt.y,
                        speed: wt.speed,
                        hit_radius: wt.hit_radius,
                        is_boss: wt.is_boss,
                        action: SwarmCombatAction::WorldEvent(wt.kind),
                    });
                }
            }
            for rm in ctx.get_robo_mobs() {
                if rm.hp <= 0.0 {
                    continue;
                }
                if (rm.x - pos.x).hypot(rm.y - pos.y) <= 370.0 {
                    let Some(r_def) = ctx.catalog().robo.robo_mobs.get(&rm.kind) else {
                        continue;
                    };
                    combat_targets.push(SwarmCombatTarget {
                        key: format!("robo:{}", rm.id),
                        x: rm.x,
                        y: rm.y,
                        speed: r_def.speed,
                        hit_radius: 30.0,
                        is_boss: false,
                        action: SwarmCombatAction::RoboMob(rm.id),
                    });
                }
            }
            for mob in ctx.get_mobs() {
                if mob.hp <= 0.0 {
                    continue;
                }
                if let Some(m_field) = ctx.catalog().field_by_id.get(&mob.field_id) {
                    if !is_field_gate_open(save, m_field.required_bees) {
                        continue;
                    }
                }
                if (mob.x - pos.x).hypot(mob.y - pos.y) <= 350.0 {
                    let Some(m_def) = ctx.catalog().entities.mobs.get(&mob.kind) else {
                        continue;
                    };
                    combat_targets.push(SwarmCombatTarget {
                        key: format!("mob:{}", mob.id),
                        x: mob.x,
                        y: mob.y,
                        speed: m_def.speed,
                        hit_radius: 30.0,
                        is_boss: false,
                        action: SwarmCombatAction::Mob(mob.id.clone()),
                    });
                }
            }
        }

        let actor_count = self.bee_actors.len();
        for i in 0..actor_count {
            let species = {
                let b = &self.bee_actors[i];
                let Some(sp) = ctx.catalog().bee_species.get(&b.species_id).cloned() else {
                    continue;
                };
                sp
            };

            let owned = save.bees.get(i);
            let bq_mult = match owned {
                Some(o) => get_bee_beequip_multipliers(ctx.catalog(), Some(save), &o.uid),
                None => BeeBeequipMultipliers::default(),
            };
            let mut_attack_mult = match owned.and_then(|o| o.mutation) {
                Some(m) if m.kind == BeeMutationKind::Attack => 1.0 + m.value_pct / 100.0,
                _ => 1.0,
            };
            let mut_energy_mult = match owned.and_then(|o| o.mutation) {
                Some(m) if m.kind == BeeMutationKind::Energy => 1.0 + m.value_pct / 100.0,
                _ => 1.0,
            };
            let mut_ability_mult = match owned.and_then(|o| o.mutation) {
                Some(m) if m.kind == BeeMutationKind::Ability => 1.0 + m.value_pct / 100.0,
                _ => 1.0,
            };

            let (spawn_gifted_particle, bx_now, by_now, balt_now) = {
                let bee = &mut self.bee_actors[i];
                bee.wing_phase += dt * if bee.species_id == BeeSpeciesId::Shocked {
                    46.0
                } else {
                    34.0
                };
                bee.orbit_angle += dt * if bee.species_id == BeeSpeciesId::Royal {
                    1.5
                } else {
                    2.1
                };
                bee.zig_phase += dt * 9.5;
                bee.dash_cooldown = (bee.dash_cooldown - dt).max(0.0);
                bee.attack_timer = (bee.attack_timer - dt).max(0.0);
                (bee.gifted, bee.x, bee.y, bee.altitude)
            };

            if spawn_gifted_particle && ctx.random_f64() < dt * 2.4 {
                ctx.spawn_particles(bx_now, by_now - balt_now, "#FDE047", 1, 35.0);
            }

            let mut commander_boost = royal_swarm_speed_mult;
            for rp in &royal_positions {
                if (bx_now - rp.x).hypot(by_now - rp.y) <= 185.0 {
                    commander_boost = commander_boost.max(1.32);
                    break;
                }
            }

            let move_speed = bee_base_speed
                * species.gather_speed
                * haste_mult
                * commander_boost
                * mut_energy_mult
                * bq_mult.speed_mult;

            {
                let bee = &mut self.bee_actors[i];
                if bee.combat_overshoot_timer > 0.0 && phase == GamePhase::Playing && !converting {
                    bee.combat_overshoot_timer = (bee.combat_overshoot_timer - dt).max(0.0);
                    bee.combat_dash_phase = (bee.combat_dash_phase - dt * 5.0).max(0.0);
                    bee.vx = bee.combat_overshoot_x;
                    bee.vy = bee.combat_overshoot_y;
                    bee.x += bee.vx * dt;
                    bee.y += bee.vy * dt;
                    continue;
                }
                bee.combat_dash_phase = (bee.combat_dash_phase - dt * 4.5).max(0.0);
            }

            if phase == GamePhase::Playing && !converting && !combat_targets.is_empty() {
                let (bx, by) = (self.bee_actors[i].x, self.bee_actors[i].y);
                let mut best_idx = 0usize;
                let mut best_dist = (combat_targets[0].x - bx).hypot(combat_targets[0].y - by)
                    * if combat_targets[0].is_boss { 0.85 } else { 1.0 };
                for (t_idx, cand) in combat_targets.iter().enumerate().skip(1) {
                    let score = (cand.x - bx).hypot(cand.y - by)
                        * if cand.is_boss { 0.85 } else { 1.0 };
                    if score < best_dist {
                        best_dist = score;
                        best_idx = t_idx;
                    }
                }
                let ct = &combat_targets[best_idx];
                let combat_speed =
                    (move_speed * 1.15).max(ct.speed * 1.1 + move_speed * 0.85);
                let enemy_dist_from_player = (ct.x - pos.x).hypot(ct.y - pos.y);

                if self.bee_actors[i].attack_timer <= 0.0 {
                    let (prev_x, prev_y, cur_alt, ux, uy, hit_now) = {
                        let bee = &mut self.bee_actors[i];
                        bee.combat_target_key = Some(ct.key.clone());
                        bee.target_flower_key = None;
                        bee.state = BeeState::Patrol;
                        bee.combat_dash_phase = 1.0;
                        bee.altitude += (15.0 - bee.altitude) * (dt * 12.0).min(1.0);

                        let dx = ct.x - bee.x;
                        let dy = ct.y - bee.y;
                        let dist = dx.hypot(dy);
                        let ux = if dist > 0.5 {
                            dx / dist
                        } else if bee.vx >= 0.0 {
                            1.0
                        } else {
                            -1.0
                        };
                        let uy = if dist > 0.5 { dy / dist } else { 0.0 };
                        let prev_x = bee.x;
                        let prev_y = bee.y;
                        let step = dist.min(combat_speed * dt);
                        bee.vx = ux * combat_speed;
                        bee.vy = uy * combat_speed;
                        bee.x += ux * step;
                        bee.y += uy * step;
                        let hit_now = (ct.x - bee.x).hypot(ct.y - bee.y) <= ct.hit_radius;
                        (prev_x, prev_y, bee.altitude, ux, uy, hit_now)
                    };

                    if hit_now {
                        let bee_power_mult = owned
                            .map(|o| get_bee_power_multiplier(ctx.catalog(), o, Some(save)))
                            .unwrap_or(1.0);
                        let attack_mult = get_swarm_attack_multiplier(
                            ctx.catalog(),
                            Some(&buffs),
                            &save.bees,
                            elapsed_sec,
                            Some(save),
                        );
                        let brave_mult = match self.bee_actors[i].species_id {
                            BeeSpeciesId::Brave => 2.0,
                            BeeSpeciesId::Vicious => 1.75,
                            _ => 1.0,
                        };
                        let bee_dmg = 5.0_f64.max(
                            species.gather_amount
                                * 0.65
                                * bee_power_mult
                                * attack_mult
                                * brave_mult
                                * mut_attack_mult
                                * bq_mult.attack_mult,
                        );
                        match &ct.action {
                            SwarmCombatAction::Boss(kind) => {
                                ctx.damage_boss_by_kind(*kind, bee_dmg);
                            }
                            SwarmCombatAction::WorldEvent(kind) => {
                                ctx.apply_world_combat_target_damage(*kind, bee_dmg);
                            }
                            SwarmCombatAction::RoboMob(id) => {
                                ctx.damage_robo_mob_by_id(*id, bee_dmg);
                            }
                            SwarmCombatAction::Mob(id) => {
                                ctx.damage_mob_by_id(id, bee_dmg);
                            }
                        }
                        ctx.spawn_shockwave(
                            ct.x,
                            ct.y - 8.0,
                            if ct.is_boss { 52.0 } else { 36.0 },
                            &species.accent_color,
                        );
                        ctx.spawn_particles(ct.x, ct.y - 12.0, &species.accent_color, 4, 150.0);
                        ctx.spawn_lightning(
                            vec![
                                WorldPoint {
                                    x: prev_x - ux * 16.0,
                                    y: prev_y - cur_alt - uy * 16.0,
                                },
                                WorldPoint {
                                    x: ct.x + ux * 18.0,
                                    y: ct.y - 10.0 + uy * 18.0,
                                },
                            ],
                            &species.accent_color,
                        );
                        let bee = &mut self.bee_actors[i];
                        bee.attack_timer = bee_base_attack_cooldown
                            / (species.gather_speed * mut_energy_mult * bq_mult.speed_mult);
                        bee.combat_overshoot_timer = 0.13;
                        bee.combat_overshoot_x = ux * combat_speed;
                        bee.combat_overshoot_y = uy * combat_speed;
                        bee.combat_dash_phase = 1.0;
                    }
                    continue;
                } else if !on_field || enemy_dist_from_player <= 230.0 {
                    let bee = &mut self.bee_actors[i];
                    bee.combat_target_key = Some(ct.key.clone());
                    bee.target_flower_key = None;
                    bee.state = BeeState::Patrol;
                    bee.altitude += (22.0 - bee.altitude) * (dt * 8.0).min(1.0);
                    let orbit_r = if ct.is_boss { 78.0 } else { 56.0 };
                    let orb_x = ct.x + (bee.orbit_angle * 2.1 + (i as f64)).cos() * orbit_r;
                    let orb_y =
                        ct.y + (bee.orbit_angle * 2.1 + (i as f64)).sin() * (orbit_r * 0.72);
                    steer_bee_by_species(bee, orb_x, orb_y, combat_speed * 0.78, dt);
                    continue;
                }
            } else {
                self.bee_actors[i].combat_target_key = None;
            }

            if converting {
                let bee = &mut self.bee_actors[i];
                bee.target_flower_key = None;
                bee.state = BeeState::Patrol;
                bee.altitude += (24.0 - bee.altitude) * (dt * 8.0).min(1.0);
                let carry_batch = 4.0_f64.max(
                    (total_convert_rate / (save.bees.len().max(1) as f64))
                        * 0.72
                        * bq_mult.convert_mult,
                );
                let convert_flight_speed = move_speed * bee_convert_speed_mult;
                if matches!(bee.convert_phase, None | Some(BeeConvertPhase::ToPlayer)) {
                    let px = pos.x + ((i as f64) * 1.9).cos() * 18.0;
                    let py = pos.y - 16.0 + ((i as f64) * 1.9).sin() * 12.0;
                    steer_bee_by_species(bee, px, py, convert_flight_speed, dt);
                    if (px - bee.x).hypot(py - bee.y) <= 22.0 {
                        bee.convert_pollen_carry = carry_batch;
                        bee.convert_phase = Some(BeeConvertPhase::ToHive);
                    }
                } else {
                    let target_slot = owned
                        .map(|o| get_effective_bee_slot(ctx.catalog(), o, i) as usize)
                        .unwrap_or(bee.slot_index);
                    let cell_pos = get_hive_cell_world_position(ctx.catalog(), target_slot);
                    steer_bee_by_species(bee, cell_pos.x, cell_pos.y, convert_flight_speed, dt);
                    if (cell_pos.x - bee.x).hypot(cell_pos.y - bee.y) <= 18.0 {
                        let pollen_amount = bee.convert_pollen_carry;
                        let bee_snapshot = bee.clone();
                        ctx.on_bee_converted_at_hive(&bee_snapshot, pollen_amount, cell_pos);
                        let bee = &mut self.bee_actors[i];
                        bee.convert_pollen_carry = 0.0;
                        bee.convert_phase = Some(BeeConvertPhase::ToPlayer);
                    }
                }
                continue;
            } else {
                let bee = &mut self.bee_actors[i];
                bee.convert_phase = Some(BeeConvertPhase::ToPlayer);
                bee.convert_pollen_carry = 0.0;
            }

            if phase == GamePhase::Playing && on_field && !backpack_full {
                let spawn_now = {
                    let bee = &mut self.bee_actors[i];
                    let gifted_cd_factor = if bee.gifted { 1.15 } else { 1.0 };
                    bee.ability_timer -=
                        dt * haste_mult * gifted_cd_factor * mut_ability_mult * bq_mult.ability_mult;
                    bee.ability_timer <= 0.0
                };
                if spawn_now {
                    let r = ctx.random_f64();
                    let bee_snapshot = {
                        let bee = &mut self.bee_actors[i];
                        bee.ability_timer = species.ability_cooldown * (0.85 + r * 0.3);
                        bee.clone()
                    };
                    ctx.spawn_ability_token_near_player(&bee_snapshot);
                }
            }

            if phase == GamePhase::Title || !on_field || backpack_full {
                let bee = &mut self.bee_actors[i];
                let target_x = pos.x + (bee.orbit_angle + (i as f64)).cos() * 72.0;
                let target_y = pos.y - 12.0 + (bee.orbit_angle * 1.3 + (i as f64)).sin() * 44.0;
                bee.altitude += (22.0 - bee.altitude) * (dt * 6.0).min(1.0);
                steer_bee_by_species(bee, target_x, target_y, move_speed * 0.85, dt);
                bee.state = BeeState::Patrol;
                bee.target_flower_key = None;
                continue;
            }

            let cur_state = self.bee_actors[i].state;
            if cur_state == BeeState::Patrol || cur_state == BeeState::Seeking {
                let existing_target = self.bee_actors[i]
                    .target_flower_key
                    .as_deref()
                    .and_then(|k| ctx.get_active_flower_by_key(k).cloned());

                let max_search_dist = if self.bee_actors[i].species_id == BeeSpeciesId::Royal
                    || self.bee_actors[i].species_id == BeeSpeciesId::Looker
                {
                    820.0
                } else {
                    640.0
                };

                let target_valid = existing_target.as_ref().is_some_and(|t| {
                    t.pollen > 0.5
                        && ctx.is_flower_accessible(t, save)
                        && (t.x - pos.x).hypot(t.y - pos.y) <= max_search_dist
                });

                let target = if target_valid {
                    existing_target
                } else {
                    if let Some(old_key) = self.bee_actors[i].target_flower_key.take() {
                        claimed_flowers.remove(&old_key);
                    }
                    let picked = {
                        let ro_ctx: &dyn EngineRuntimeContext = ctx;
                        pick_flower_for_bee(&self.bee_actors, i, &claimed_flowers, save, ro_ctx)
                    };
                    if let Some(ref flw) = picked {
                        self.bee_actors[i].target_flower_key = Some(flw.key.clone());
                        claimed_flowers.insert(flw.key.clone());
                    }
                    picked
                };

                if let Some(target) = target {
                    let want_alt = match self.bee_actors[i].species_id {
                        BeeSpeciesId::Bomber | BeeSpeciesId::Rascal => 34.0,
                        BeeSpeciesId::Royal => 30.0,
                        _ => 20.0,
                    };
                    let (horiz_dist, do_shock_dash, old_x, old_y, new_alt) = {
                        let bee = &mut self.bee_actors[i];
                        bee.state = BeeState::Seeking;
                        bee.altitude += (want_alt - bee.altitude) * (dt * 7.0).min(1.0);
                        let horiz_dist = (target.x - bee.x).hypot(target.y - bee.y);
                        let do_shock_dash = bee.species_id == BeeSpeciesId::Shocked
                            && bee.dash_cooldown <= 0.0
                            && horiz_dist > 175.0;
                        let old_x = bee.x;
                        let old_y = bee.y;
                        let new_alt = bee.altitude;
                        (horiz_dist, do_shock_dash, old_x, old_y, new_alt)
                    };

                    if do_shock_dash {
                        {
                            let bee = &mut self.bee_actors[i];
                            bee.x = target.x - 10.0;
                            bee.y = target.y - 6.0;
                            bee.dash_cooldown = 1.45;
                        }
                        ctx.spawn_lightning(
                            vec![
                                WorldPoint {
                                    x: old_x,
                                    y: old_y - new_alt,
                                },
                                WorldPoint {
                                    x: self.bee_actors[i].x,
                                    y: self.bee_actors[i].y - new_alt,
                                },
                            ],
                            "#38BDF8",
                        );
                    } else {
                        steer_bee_by_species(
                            &mut self.bee_actors[i],
                            target.x,
                            target.y,
                            move_speed,
                            dt,
                        );
                    }

                    let bee = &mut self.bee_actors[i];
                    if (bee.species_id == BeeSpeciesId::Bomber
                        || bee.species_id == BeeSpeciesId::Rascal)
                        && horiz_dist < 46.0
                    {
                        bee.state = BeeState::Dive;
                        bee.dive_phase = 0.0;
                    } else if horiz_dist < 24.0 {
                        bee.state = BeeState::Harvesting;
                        bee.harvest_timer =
                            1.15 / (species.gather_speed * haste_mult * commander_boost);
                    }
                } else {
                    let bee = &mut self.bee_actors[i];
                    let side = if i % 2 == 0 { 1.0 } else { -1.0 };
                    let rank = ((i / 2) + 1) as f64;
                    let forward_lead = if walking { 44.0 } else { 0.0 };
                    let form_x = pos.x
                        + move_dir.x * forward_lead
                        - move_dir.x * rank * 22.0
                        + (-move_dir.y) * side * (28.0 + rank * 18.0)
                        + bee.orbit_angle.cos() * 14.0;
                    let form_y = pos.y
                        + move_dir.y * forward_lead
                        - move_dir.y * rank * 16.0
                        + move_dir.x * side * (22.0 + rank * 14.0)
                        + bee.orbit_angle.sin() * 12.0;
                    let target_alt = if bee.species_id == BeeSpeciesId::Royal {
                        30.0
                    } else {
                        20.0
                    };
                    bee.altitude += (target_alt - bee.altitude) * (dt * 6.0).min(1.0);
                    steer_bee_by_species(bee, form_x, form_y, move_speed, dt);
                    bee.state = BeeState::Patrol;
                }
            } else if cur_state == BeeState::Dive {
                let target = self.bee_actors[i]
                    .target_flower_key
                    .as_deref()
                    .and_then(|k| ctx.get_active_flower_by_key(k).cloned());
                let Some(target) = target.filter(|t| t.pollen > 0.5) else {
                    let bee = &mut self.bee_actors[i];
                    bee.state = BeeState::Patrol;
                    bee.target_flower_key = None;
                    continue;
                };

                let dive_done = {
                    let bee = &mut self.bee_actors[i];
                    bee.dive_phase += dt * 3.6;
                    bee.altitude = 6.0_f64.max(36.0 * (1.0 - bee.dive_phase));
                    steer_bee_by_species(bee, target.x, target.y, move_speed * 1.15, dt);
                    bee.dive_phase >= 1.0
                };

                if dive_done {
                    let bee_power_mult = owned
                        .map(|o| get_bee_power_multiplier(ctx.catalog(), o, Some(save)))
                        .unwrap_or(1.0);
                    let flower_field = ctx
                        .catalog()
                        .field_by_id
                        .get(&target.field_id)
                        .unwrap_or(active_field);
                    let bomb_bonus = 1.0 + gifted.bomb_pollen_bonus;
                    let base_splash = species.gather_amount
                        * 0.68
                        * bee_power_mult
                        * bq_mult.gather_mult
                        * coeff
                        * flower_field.pollen_mult
                        * flower_field.bomber_mult
                        * bomb_bonus;

                    let mut splash_candidates: Vec<(String, PollenColor, FieldId)> = Vec::new();
                    {
                        let ro_ctx: &dyn EngineRuntimeContext = ctx;
                        ro_ctx.for_each_flower_in_box(
                            target.x - 95.0,
                            target.x + 95.0,
                            target.y - 95.0,
                            target.y + 95.0,
                            &mut |f| {
                                if f.pollen <= 0.5
                                    || splash_candidates.len() >= 4
                                    || !ro_ctx.is_flower_accessible(f, save)
                                {
                                    return true;
                                }
                                if (f.x - target.x).hypot(f.y - target.y) <= 98.0 {
                                    splash_candidates.push((
                                        f.key.clone(),
                                        f.pollen_color,
                                        f.field_id,
                                    ));
                                }
                                true
                            },
                        );
                    }
                    for (fkey, fcolor, ffield_id) in splash_candidates {
                        let color_match = get_bee_flower_color_multiplier(species.color, fcolor);
                        let color_buff = get_color_pollen_buff_multiplier(
                            ctx.catalog(),
                            Some(&buffs),
                            fcolor,
                            elapsed_sec,
                            Some(save),
                            Some(ffield_id),
                            now_ms,
                        );
                        let red_bomb_bonus = if fcolor == PollenColor::Red {
                            1.0 + gifted.red_bomb_pollen_bonus
                        } else {
                            1.0
                        };
                        let take = ctx.harvest_flower_by_key(
                            &fkey,
                            base_splash * color_match * color_buff * red_bomb_bonus,
                            2,
                        );
                        match fcolor {
                            PollenColor::White => bee_batch.white += take,
                            PollenColor::Blue => bee_batch.blue += take,
                            PollenColor::Red => bee_batch.red += take,
                        }
                    }

                    let splash_color = if species.color == BeeColor::Red {
                        "#FB7185"
                    } else {
                        "#FB923C"
                    };
                    ctx.spawn_shockwave(target.x, target.y, 78.0, splash_color);
                    ctx.spawn_particles(target.x, target.y - 8.0, splash_color, 4, 130.0);

                    let attack_mult = get_swarm_attack_multiplier(
                        ctx.catalog(),
                        Some(&buffs),
                        &save.bees,
                        elapsed_sec,
                        Some(save),
                    );
                    let mob_ids: Vec<String> = ctx
                        .get_mobs()
                        .iter()
                        .filter(|m| m.hp > 0.0 && (m.x - target.x).hypot(m.y - target.y) <= 165.0)
                        .map(|m| m.id.clone())
                        .collect();
                    for mob_id in mob_ids {
                        ctx.damage_mob_by_id(&mob_id, base_splash * 0.8 * attack_mult);
                    }
                    let boss_kinds: Vec<BossKind> = ctx
                        .get_bosses()
                        .iter()
                        .filter(|b| {
                            b.active
                                && b.hp > 0.0
                                && (b.x - target.x).hypot(b.y - target.y) <= 195.0
                        })
                        .map(|b| b.kind)
                        .collect();
                    for boss_kind in boss_kinds {
                        ctx.damage_boss_by_kind(boss_kind, base_splash * 0.9 * attack_mult);
                    }
                    let robo_ids: Vec<u64> = ctx
                        .get_robo_mobs()
                        .iter()
                        .filter(|rm| {
                            rm.hp > 0.0 && (rm.x - target.x).hypot(rm.y - target.y) <= 180.0
                        })
                        .map(|rm| rm.id)
                        .collect();
                    for rm_id in robo_ids {
                        ctx.damage_robo_mob_by_id(rm_id, base_splash * 0.85 * attack_mult);
                    }

                    let bee = &mut self.bee_actors[i];
                    bee.altitude = 24.0;
                    bee.target_flower_key = None;
                    bee.state = BeeState::Seeking;
                }
            } else if cur_state == BeeState::Harvesting {
                let target = self.bee_actors[i]
                    .target_flower_key
                    .as_deref()
                    .and_then(|k| ctx.get_active_flower_by_key(k).cloned());
                let Some(target) = target.filter(|t| t.pollen > 0.5) else {
                    let bee = &mut self.bee_actors[i];
                    bee.state = BeeState::Patrol;
                    bee.target_flower_key = None;
                    continue;
                };

                let finished = {
                    let bee = &mut self.bee_actors[i];
                    bee.altitude += (11.0 - bee.altitude) * (dt * 10.0).min(1.0);
                    steer_bee_by_species(bee, target.x, target.y, move_speed * 0.35, dt);
                    bee.harvest_timer -= dt;
                    bee.harvest_timer <= 0.0
                };

                if finished {
                    let bee_power_mult = owned
                        .map(|o| get_bee_power_multiplier(ctx.catalog(), o, Some(save)))
                        .unwrap_or(1.0);
                    let flower_field = ctx
                        .catalog()
                        .field_by_id
                        .get(&target.field_id)
                        .unwrap_or(active_field)
                        .clone();
                    let color_match =
                        get_bee_flower_color_multiplier(species.color, target.pollen_color);
                    let color_buff = get_color_pollen_buff_multiplier(
                        ctx.catalog(),
                        Some(&buffs),
                        target.pollen_color,
                        elapsed_sec,
                        Some(save),
                        Some(flower_field.id),
                        now_ms,
                    );
                    let crit_mult = if ctx.random_f64() < crit.crit_chance {
                        crit.crit_multiplier
                    } else {
                        1.0
                    };
                    let bee_species_id = self.bee_actors[i].species_id;
                    let blue_ability_mult =
                        if (bee_species_id == BeeSpeciesId::Bubble
                            || bee_species_id == BeeSpeciesId::Tadpole)
                            && target.pollen_color == PollenColor::Blue
                        {
                            1.0 + gifted.blue_ability_pollen_bonus
                        } else {
                            1.0
                        };

                    let want = 0.72
                        * species.gather_amount
                        * bee_power_mult
                        * bq_mult.gather_mult
                        * coeff
                        * flower_field.pollen_mult
                        * color_match
                        * color_buff
                        * blue_ability_mult
                        * crit_mult;

                    let taken = ctx.harvest_flower_by_key(&target.key, want, 1);
                    let wind_instant = get_field_wind_bonus(
                        ctx.catalog(),
                        Some(save),
                        Some(flower_field.id),
                        now_ms,
                    )
                    .instant_convert_bonus;
                    if wind_instant > 0.0 {
                        let instant = taken * wind_instant;
                        let bp = taken - instant;
                        match target.pollen_color {
                            PollenColor::White => bee_batch.white += bp,
                            PollenColor::Blue => bee_batch.blue += bp,
                            PollenColor::Red => bee_batch.red += bp,
                        }
                        direct_honey_from_bees += instant;
                    } else {
                        match target.pollen_color {
                            PollenColor::White => bee_batch.white += taken,
                            PollenColor::Blue => bee_batch.blue += taken,
                            PollenColor::Red => bee_batch.red += taken,
                        }
                    }

                    if bee_species_id == BeeSpeciesId::Honey {
                        let direct_honey =
                            1.0_f64.max(js_round(taken * 0.2 * flower_field.honey_mult));
                        direct_honey_from_bees += direct_honey;
                        ctx.spawn_particles(target.x, target.y - 10.0, "#F59E0B", 3, 95.0);
                    }

                    if bee_species_id == BeeSpeciesId::Bubble
                        || bee_species_id == BeeSpeciesId::Tadpole
                    {
                        ctx.spawn_shockwave(target.x, target.y, 44.0, "#60A5FA");
                    } else if bee_species_id == BeeSpeciesId::Fuzzy
                        || bee_species_id == BeeSpeciesId::Spicy
                    {
                        let burst_color = if bee_species_id == BeeSpeciesId::Spicy {
                            "#FB7185"
                        } else {
                            "#E879F9"
                        };
                        ctx.spawn_shockwave(target.x, target.y, 52.0, burst_color);
                    }

                    if bee_species_id == BeeSpeciesId::Shocked {
                        self.bee_actors[i].static_charge += 1.0;
                        if self.bee_actors[i].static_charge >= 3.0 {
                            self.bee_actors[i].static_charge = 0.0;
                            let mut chain_pts = vec![WorldPoint {
                                x: target.x,
                                y: target.y - 10.0,
                            }];
                            let max_chain_hits =
                                if gifted.shocked_chain_bonus > 0.0 { 4usize } else { 3usize };
                            let mut chain_candidates: Vec<(String, PollenColor, f64, f64)> =
                                Vec::new();
                            {
                                let ro_ctx: &dyn EngineRuntimeContext = ctx;
                                ro_ctx.for_each_flower_in_box(
                                    target.x - 150.0,
                                    target.x + 150.0,
                                    target.y - 150.0,
                                    target.y + 150.0,
                                    &mut |f| {
                                        if f.key == target.key
                                            || f.pollen <= 0.5
                                            || chain_candidates.len() >= max_chain_hits
                                            || !ro_ctx.is_flower_accessible(f, save)
                                        {
                                            return true;
                                        }
                                        chain_candidates.push((
                                            f.key.clone(),
                                            f.pollen_color,
                                            f.x,
                                            f.y,
                                        ));
                                        true
                                    },
                                );
                            }
                            for (fkey, fcolor, fx, fy) in chain_candidates {
                                let extra = ctx.harvest_flower_by_key(
                                    &fkey,
                                    want * (0.75 + gifted.shocked_chain_bonus),
                                    2,
                                );
                                match fcolor {
                                    PollenColor::White => bee_batch.white += extra,
                                    PollenColor::Blue => bee_batch.blue += extra,
                                    PollenColor::Red => bee_batch.red += extra,
                                }
                                chain_pts.push(WorldPoint {
                                    x: fx,
                                    y: fy - 10.0,
                                });
                                ctx.spawn_particles(fx, fy - 8.0, "#38BDF8", 2, 110.0);
                            }
                            if chain_pts.len() >= 2 {
                                ctx.spawn_lightning(chain_pts, "#38BDF8");
                            }
                        }
                    }

                    if let Some(meta) = ctx
                        .catalog()
                        .constants
                        .pollen_color_meta
                        .get(&target.pollen_color)
                    {
                        let hex = meta.hex.clone();
                        ctx.spawn_particles(target.x, target.y - 10.0, &hex, 2, 85.0);
                    }

                    let bee = &mut self.bee_actors[i];
                    if bee.species_id == BeeSpeciesId::Basic {
                        bee.chain_remaining = (bee.chain_remaining + 1) % 3;
                    }
                    claimed_flowers.remove(&target.key);
                    bee.target_flower_key = None;
                    bee.state = BeeState::Seeking;
                }
            }
        }

        if phase == GamePhase::Playing && on_field && !backpack_full && !converting {
            if self.chain_explosion_cooldown <= 0.0
                && active_synergies.contains(&SynergyId::ChainExplosion)
            {
                let mut pair_mid: Option<WorldPoint> = None;
                for b in &self.bee_actors {
                    if b.species_id != BeeSpeciesId::Bomber {
                        continue;
                    }
                    for s in &self.bee_actors {
                        if s.species_id != BeeSpeciesId::Shocked {
                            continue;
                        }
                        if (b.x - s.x).hypot(b.y - s.y) <= 185.0 {
                            pair_mid = Some(WorldPoint {
                                x: (b.x + s.x) * 0.5,
                                y: (b.y + s.y) * 0.5,
                            });
                            break;
                        }
                    }
                    if pair_mid.is_some() {
                        break;
                    }
                }
                if let Some(mid) = pair_mid {
                    self.chain_explosion_cooldown = 6.2;
                    self.trigger_chain_explosion_synergy(
                        mid.x,
                        mid.y,
                        save,
                        active_field,
                        ctx,
                    );
                }
            }

            if self.storm_haste_cooldown <= 0.0
                && haste_mult > 1.0
                && active_synergies.contains(&SynergyId::StormHaste)
            {
                self.storm_haste_cooldown = 2.6;
                let mut spark_target: Option<FlowerEntity> = None;
                {
                    let ro_ctx: &dyn EngineRuntimeContext = ctx;
                    ro_ctx.for_each_flower_in_box(
                        pos.x - 380.0,
                        pos.x + 380.0,
                        pos.y - 380.0,
                        pos.y + 380.0,
                        &mut |f| {
                            if f.pollen > 0.5 && ro_ctx.is_flower_accessible(f, save) {
                                spark_target = Some(f.clone());
                                return false;
                            }
                            true
                        },
                    );
                }
                if let Some(spark) = spark_target {
                    let take = ctx.harvest_flower_by_key(
                        &spark.key,
                        15.0 * coeff * active_field.pollen_mult,
                        2,
                    );
                    ctx.spawn_lightning(
                        vec![
                            WorldPoint {
                                x: pos.x,
                                y: pos.y - 12.0,
                            },
                            WorldPoint {
                                x: spark.x,
                                y: spark.y,
                            },
                        ],
                        "#38BDF8",
                    );
                    match spark.pollen_color {
                        PollenColor::White => bee_batch.white += take,
                        PollenColor::Blue => bee_batch.blue += take,
                        PollenColor::Red => bee_batch.red += take,
                    }
                }
            }

            if self.golden_alchemy_cooldown <= 0.0
                && active_synergies.contains(&SynergyId::GoldenAlchemy)
            {
                self.golden_alchemy_cooldown = 7.5;
                let bonus = 5.0_f64.max(js_round(9.0 * active_field.honey_mult));
                direct_honey_from_bees += bonus;
                ctx.spawn_honey_orb_to_counter(pos.x, pos.y - 22.0);
            }
        }

        let total_bee_pollen = bee_batch.white + bee_batch.blue + bee_batch.red;
        if total_bee_pollen > 0.0 || direct_honey_from_bees > 0.0 {
            let mut added_pollen = 0.0_f64;
            let mut added_by_color = PollenByColor::default();
            let mut filled_now = false;
            ctx.mutate_save_with_env(&mut |catalog, cur_buffs, cur_elapsed, prev| {
                let mut next = prev.clone();
                if total_bee_pollen > 0.0 {
                    let res = add_colored_pollen_batch(
                        catalog,
                        &next,
                        &bee_batch,
                        Some(cur_buffs),
                        cur_elapsed,
                    );
                    added_pollen = res.added;
                    added_by_color = res.added_by_color;
                    filled_now = res.is_full;
                    next = res.state;
                }
                if direct_honey_from_bees > 0.0 {
                    next = add_direct_honey(&next, direct_honey_from_bees);
                }
                next
            });
            if added_pollen > 0.0 {
                ctx.add_backpack_colors(added_by_color);
                ctx.pulse_backpack(0.55);
                ctx.on_field_pollen_gathered(active_field.id, added_pollen);
                ctx.play_sound(SimSound::Gather(0.95));
                ctx.emit_colored_pollen_numbers(added_by_color, pos.x - 10.0, pos.y - 68.0);
            }
            if filled_now {
                ctx.notify_backpack_full();
            }
            if direct_honey_from_bees > 0.0 {
                ctx.spawn_routine_grouped_text(
                    pos.x + 12.0,
                    pos.y - 82.0,
                    direct_honey_from_bees,
                    super::entities::FloatGroupKey::Honey,
                    "#F59E0B",
                );
            }
        }
    }

    fn trigger_chain_explosion_synergy(
        &self,
        cx: f64,
        cy: f64,
        save: &GameSaveState,
        active_field: &FieldDef,
        ctx: &mut dyn EngineRuntimeContext,
    ) {
        let coeff = get_gather_coefficient(ctx.catalog(), save);
        let mut nearby: Vec<FlowerEntity> = Vec::new();
        {
            let ro_ctx: &dyn EngineRuntimeContext = ctx;
            ro_ctx.for_each_flower_in_box(
                cx - 280.0,
                cx + 280.0,
                cy - 280.0,
                cy + 280.0,
                &mut |f| {
                    if f.pollen > 0.5 && ro_ctx.is_flower_accessible(f, save) {
                        nearby.push(f.clone());
                    }
                    true
                },
            );
        }
        nearby.sort_by(|a, b| {
            (a.x - cx)
                .hypot(a.y - cy)
                .total_cmp(&(b.x - cx).hypot(b.y - cy))
        });
        nearby.truncate(5);
        if nearby.is_empty() {
            return;
        }

        let mut points = vec![WorldPoint { x: cx, y: cy }];
        let mut batch = PollenByColor::default();
        let hit_amount = 26.0 * coeff * active_field.pollen_mult * active_field.bomber_mult;

        for f in &nearby {
            points.push(WorldPoint { x: f.x, y: f.y });
            let take = ctx.harvest_flower_by_key(&f.key, hit_amount, 2);
            match f.pollen_color {
                PollenColor::White => batch.white += take,
                PollenColor::Blue => batch.blue += take,
                PollenColor::Red => batch.red += take,
            }
            ctx.spawn_shockwave(f.x, f.y, 64.0, "#FB923C");
            ctx.spawn_particles(f.x, f.y, "#FB923C", 3, 130.0);
        }

        ctx.spawn_lightning(points, "#38BDF8");
        ctx.trigger_electric_flash(0.25);
        ctx.add_trauma(0.28);
        ctx.play_sound(SimSound::Ability(SimAbilitySound::Bomb));
        ctx.play_sound(SimSound::Ability(SimAbilitySound::Bolt));

        let mut added = 0.0_f64;
        let mut added_by_color = PollenByColor::default();
        ctx.mutate_save_with_env(&mut |catalog, cur_buffs, cur_elapsed, prev| {
            let res =
                add_colored_pollen_batch(catalog, prev, &batch, Some(cur_buffs), cur_elapsed);
            added = res.added;
            added_by_color = res.added_by_color;
            let mut next = res.state;
            next.stats.synergies_triggered += 1;
            next
        });

        if added > 0.0 {
            ctx.add_backpack_colors(added_by_color);
        }
        ctx.spawn_crit_text(
            cx,
            cy - 34.0,
            &format!("ЦЕПНОЙ ВЗРЫВ! +{}", js_round(added) as i64),
            "#FB923C",
        );
    }
}

#[cfg(test)]
mod tests {
    use std::collections::BTreeMap;

    use rand::RngExt;
    use rand::SeedableRng;
    use rand_chacha::ChaCha8Rng;

    use super::*;
    use crate::catalog::{global_catalog, GameCatalog};
    use crate::engine::ctx::{
        harvest_flower_entity, mark_flower_harvested_entity, SimEvent, WorldCombatTarget,
        WorldCombatTargetKind,
    };
    use crate::engine::entities::{BossEntity, MobEntity, RoboMobEntity};
    use crate::error::CoreResult;
    use crate::logic::{
        apply_buff_stack, create_initial_active_buffs, create_initial_save_state,
    };
    use crate::types::{
        ActiveBuffs, BossAmuletDropOffer, FieldId, FlowerSpecialType, FlowerStyle, OwnedBee,
    };

    struct TestSwarmCtx<'a> {
        catalog: &'a GameCatalog,
        rng: ChaCha8Rng,
        now_ms: u64,
        elapsed_sec: f64,
        player_x: f64,
        player_y: f64,
        on_field: bool,
        converting: bool,
        save: GameSaveState,
        buffs: ActiveBuffs,
        flowers: Vec<FlowerEntity>,
        cooldowns: BTreeMap<String, f64>,
        mobs: Vec<MobEntity>,
        damaged_mobs: Vec<(String, f64)>,
        tokens_spawned: Vec<BeeSpeciesId>,
        converted_calls: Vec<(String, f64)>,
        events: Vec<SimEvent>,
        next_id: u64,
    }

    impl<'a> TestSwarmCtx<'a> {
        fn new(catalog: &'a GameCatalog) -> Self {
            let dandelion = catalog.field_by_id.get(&FieldId::Dandelion).expect("dandelion");
            Self {
                catalog,
                rng: ChaCha8Rng::seed_from_u64(42),
                now_ms: 100_000,
                elapsed_sec: 120.0,
                player_x: dandelion.cx,
                player_y: dandelion.cy,
                on_field: true,
                converting: false,
                save: create_initial_save_state(catalog, 100_000),
                buffs: create_initial_active_buffs(catalog),
                flowers: Vec::new(),
                cooldowns: BTreeMap::new(),
                mobs: Vec::new(),
                damaged_mobs: Vec::new(),
                tokens_spawned: Vec::new(),
                converted_calls: Vec::new(),
                events: Vec::new(),
                next_id: 1,
            }
        }
    }

    impl EngineRuntimeContext for TestSwarmCtx<'_> {
        fn catalog(&self) -> &GameCatalog {
            self.catalog
        }
        fn random_f64(&mut self) -> f64 {
            self.rng.random()
        }
        fn now_ms(&self) -> u64 {
            self.now_ms
        }
        fn get_phase(&self) -> GamePhase {
            GamePhase::Playing
        }
        fn get_elapsed_sec(&self) -> f64 {
            self.elapsed_sec
        }
        fn get_player_pos(&self) -> WorldPoint {
            WorldPoint {
                x: self.player_x,
                y: self.player_y,
            }
        }
        fn set_player_pos(&mut self, x: f64, y: f64) {
            self.player_x = x;
            self.player_y = y;
        }
        fn get_last_move_dir(&self) -> WorldPoint {
            WorldPoint { x: 1.0, y: 0.0 }
        }
        fn is_player_walking(&self) -> bool {
            false
        }
        fn get_save_state(&self) -> &GameSaveState {
            &self.save
        }
        fn set_save_state(&mut self, updater: &mut dyn FnMut(&GameSaveState) -> GameSaveState) {
            self.save = updater(&self.save);
        }
        fn mutate_save_with_env(
            &mut self,
            updater: &mut dyn FnMut(&GameCatalog, &ActiveBuffs, f64, &GameSaveState) -> GameSaveState,
        ) {
            self.save = updater(self.catalog, &self.buffs, self.elapsed_sec, &self.save);
        }
        fn get_buffs(&self) -> &ActiveBuffs {
            &self.buffs
        }
        fn apply_buff(&mut self, id: crate::types::BuffId) {
            self.buffs = apply_buff_stack(self.catalog, &self.buffs, id, self.elapsed_sec, None);
        }
        fn get_max_player_hp(&self, _save: &GameSaveState) -> f64 {
            100.0
        }
        fn for_each_flower_in_box(
            &self,
            min_x: f64,
            max_x: f64,
            min_y: f64,
            max_y: f64,
            cb: &mut dyn FnMut(&FlowerEntity) -> bool,
        ) {
            for f in &self.flowers {
                if f.x >= min_x && f.x <= max_x && f.y >= min_y && f.y <= max_y {
                    if !cb(f) {
                        break;
                    }
                }
            }
        }
        fn get_active_flower_by_key(&self, key: &str) -> Option<&FlowerEntity> {
            self.flowers.iter().find(|f| f.key == key)
        }
        fn is_flower_accessible(&self, f: &FlowerEntity, save: &GameSaveState) -> bool {
            self.catalog
                .field_by_id
                .get(&f.field_id)
                .is_some_and(|fld| (save.bees.len() as u32) >= fld.required_bees)
        }
        fn harvest_flower_by_key(
            &mut self,
            key: &str,
            raw_wanted_pollen: f64,
            layer_break: u32,
        ) -> f64 {
            let Some(f) = self.flowers.iter_mut().find(|f| f.key == key) else {
                return 0.0;
            };
            harvest_flower_entity(
                f,
                &mut self.cooldowns,
                self.elapsed_sec,
                raw_wanted_pollen,
                layer_break,
            )
        }
        fn mark_flower_harvested_by_key(&mut self, key: &str, regrow_dur: f64) {
            if let Some(f) = self.flowers.iter_mut().find(|f| f.key == key) {
                mark_flower_harvested_entity(f, &mut self.cooldowns, self.elapsed_sec, regrow_dur);
            }
        }
        fn add_backpack_colors(&mut self, _added_by_color: PollenByColor) {}
        fn pulse_backpack(&mut self, _amount: f64) {}
        fn notify_backpack_full(&mut self) {}
        fn emit_colored_pollen_numbers(&mut self, _added: PollenByColor, _x: f64, _y: f64) {}
        fn push_event(&mut self, event: SimEvent) {
            self.events.push(event);
        }
        fn next_id(&mut self) -> u64 {
            let id = self.next_id;
            self.next_id += 1;
            id
        }
        fn on_player_defeated(&mut self) {}
        fn handle_player_defeated_in_challenge(&mut self) -> bool {
            false
        }
        fn on_boss_amulet_drop(&mut self, _offer: BossAmuletDropOffer) {}
        fn get_mobs(&self) -> &[MobEntity] {
            &self.mobs
        }
        fn get_bosses(&self) -> &[BossEntity] {
            &[]
        }
        fn get_robo_mobs(&self) -> &[RoboMobEntity] {
            &[]
        }
        fn damage_mob_by_id(&mut self, mob_id: &str, dmg: f64) {
            self.damaged_mobs.push((mob_id.to_string(), dmg));
            if let Some(m) = self.mobs.iter_mut().find(|m| m.id == mob_id) {
                m.hp = (m.hp - dmg).max(0.0);
            }
        }
        fn damage_boss_by_kind(&mut self, _boss_kind: BossKind, _dmg: f64) {}
        fn damage_robo_mob_by_id(&mut self, _mob_id: u64, _dmg: f64) {}
        fn damage_player(&mut self, _dmg: f64, _attacker_name: &str) {}
        fn spawn_ability_token_near_player(&mut self, bee: &BeeActor) {
            self.tokens_spawned.push(bee.species_id);
        }
        fn get_tokens(&self) -> &[super::super::entities::AbilityTokenEntity] {
            &[]
        }
        fn activate_token_by_id(&mut self, _token_id: u64) {}
        fn get_active_field(&self, save: &GameSaveState) -> CoreResult<FieldDef> {
            crate::logic::get_current_field(self.catalog, save).cloned()
        }
        fn is_player_on_field(&self) -> bool {
            self.on_field
        }
        fn is_converting(&self) -> bool {
            self.converting
        }
        fn on_bee_converted_at_hive(
            &mut self,
            bee: &BeeActor,
            pollen_amount: f64,
            _cell_pos: WorldPoint,
        ) {
            self.converted_calls.push((bee.uid.clone(), pollen_amount));
        }
        fn try_awaken_stinger_near(&mut self, _x: f64, _y: f64, _range: f64) -> bool {
            false
        }
        fn on_field_pollen_gathered(&mut self, _field_id: FieldId, _amount: f64) {}
        fn get_world_combat_targets(&self) -> Vec<WorldCombatTarget> {
            Vec::new()
        }
        fn apply_world_combat_target_damage(&mut self, _kind: WorldCombatTargetKind, _dmg: f64) {}
        fn try_attack_world_event_target(
            &mut self,
            _px: f64,
            _py: f64,
            _bx: f64,
            _by: f64,
            _dmg: f64,
        ) -> bool {
            false
        }
    }

    fn make_flower(key: &str, x: f64, y: f64) -> FlowerEntity {
        FlowerEntity {
            key: key.to_string(),
            id: 1,
            field_id: FieldId::Dandelion,
            style: FlowerStyle::Dandelion,
            tier: 1,
            pollen_color: PollenColor::White,
            x,
            y,
            pollen: 50.0,
            max_pollen: 50.0,
            layers: 3,
            max_layers: 3,
            pollen_scale: 1.0,
            special_type: FlowerSpecialType::Normal,
            regrow_timer: 0.0,
            regrow_duration: 6.0,
            bounce: 0.0,
            bloom_pop: 0.0,
        }
    }

    #[test]
    fn swarm_syncs_gathers_pollen_and_converts_at_hive() {
        let cat = global_catalog().expect("catalog");
        let mut ctx = TestSwarmCtx::new(cat);
        let mut swarm = BeeSwarmController::new();
        let save0 = ctx.save.clone();
        swarm.init_from_save(&save0);
        swarm.sync_bees(&save0, &mut ctx);
        assert_eq!(swarm.bee_actors.len(), save0.bees.len());

        // Add gate-crossing bees (up to 5) -> GateOpen banner
        let mut save5 = save0.clone();
        for idx in save5.bees.len()..5 {
            save5.bees.push(OwnedBee {
                uid: format!("bee-{idx}"),
                species_id: BeeSpeciesId::Shocked,
                level: 2,
                xp: None,
                hive_slot: Some(idx as u32),
                gifted: Some(false),
                mutation: None,
                radioactive: None,
            });
        }
        ctx.save = save5.clone();
        swarm.sync_bees(&save5, &mut ctx);
        assert_eq!(swarm.bee_actors.len(), 5);
        assert!(ctx
            .events
            .iter()
            .any(|e| matches!(e, SimEvent::Sound(SimSound::GateOpen))));

        // Place flowers nearby and tick until bees gather pollen & spawn ability token
        ctx.flowers.push(make_flower("f1", ctx.player_x + 15.0, ctx.player_y));
        ctx.flowers.push(make_flower("f2", ctx.player_x - 18.0, ctx.player_y + 12.0));
        let active_field = cat.field_by_id.get(&FieldId::Dandelion).expect("dandelion").clone();

        for _ in 0..40 {
            let cur_save = ctx.save.clone();
            swarm.update(0.1, &cur_save, &active_field, 1.0, false, &mut ctx);
        }
        assert!(ctx.save.pollen > 0.0);
        assert!(!ctx.tokens_spawned.is_empty());

        // Trigger hive conversion loop
        ctx.converting = true;
        ctx.on_field = false;
        let cell0 = get_hive_cell_world_position(cat, 0);
        ctx.player_x = cell0.x + 10.0;
        ctx.player_y = cell0.y + 40.0;
        for actor in &mut swarm.bee_actors {
            actor.x = ctx.player_x;
            actor.y = ctx.player_y;
            actor.convert_phase = Some(BeeConvertPhase::ToPlayer);
        }
        for _ in 0..60 {
            let cur_save = ctx.save.clone();
            swarm.update(0.08, &cur_save, &active_field, 1.0, false, &mut ctx);
        }
        assert!(!ctx.converted_calls.is_empty());
    }

    #[test]
    fn swarm_bomber_shocked_chain_explosion_synergy_triggers() {
        let cat = global_catalog().expect("catalog");
        let mut ctx = TestSwarmCtx::new(cat);
        ctx.save.bees = vec![
            OwnedBee {
                uid: "b1".to_string(),
                species_id: BeeSpeciesId::Bomber,
                level: 2,
                xp: None,
                hive_slot: Some(0),
                gifted: Some(false),
                mutation: None,
                radioactive: None,
            },
            OwnedBee {
                uid: "b2".to_string(),
                species_id: BeeSpeciesId::Shocked,
                level: 2,
                xp: None,
                hive_slot: Some(1),
                gifted: Some(false),
                mutation: None,
                radioactive: None,
            },
        ];
        ctx.flowers.push(make_flower("fx1", ctx.player_x + 30.0, ctx.player_y));
        let mut swarm = BeeSwarmController::new();
        let save_snap = ctx.save.clone();
        swarm.sync_bees(&save_snap, &mut ctx);
        swarm.chain_explosion_cooldown = 0.05;
        for b in &mut swarm.bee_actors {
            b.x = ctx.player_x;
            b.y = ctx.player_y;
        }
        let active_field = cat.field_by_id.get(&FieldId::Dandelion).expect("dandelion").clone();
        swarm.update(0.1, &save_snap, &active_field, 1.0, false, &mut ctx);
        assert!(ctx.save.stats.synergies_triggered >= 1);
    }
}
