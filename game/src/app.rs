//! Базовый цикл Bevy `0.20.1`: связь ввода, камеры, минимального `bevy_ui` HUD и аудио
//! с детерминированной симуляцией `roymed_core::engine::SwarmSimulationEngine` (`GAME-SCAFFOLD`).

use std::time::{SystemTime, UNIX_EPOCH};

use bevy::input::mouse::AccumulatedMouseScroll;
use bevy::prelude::*;
use bevy::window::{PrimaryWindow, WindowResolution};
use roymed_core::engine::{SimEvent, SwarmSimulationEngine};
use roymed_core::logic::{create_initial_save_state, format_num};
use roymed_core::types::{
    FieldId, GamePhase, HotbarAssignableId, HudSnapshot, WorldPoint,
};
use roymed_core::{global_catalog, CoreResult};

use crate::audio::{play_sim_sound, GameAudioPlugin, SoundBank, SoundEngineState};
use crate::render::{
    sim_to_world_xz, sync_billboards_to_camera, world_xz_to_sim, CharactersRenderPlugin,
    EffectsRenderPlugin, FloatingTextPriority, FloatingTextVfx, FlowerRenderPlugin, GameUpdateSet,
    LightningArcVfx, ParticleVfx, ShockwaveVfx, SwingArcVfx, WorldRenderPlugin, SIM_TO_WORLD,
};
use crate::theme::{parse_theme_color_or, THEME};

const BASE_CAM_HEIGHT: f32 = 38.0;
const BASE_CAM_Z_BACK: f32 = 25.0;

#[derive(Resource)]
pub struct SimEngineResource {
    pub engine: SwarmSimulationEngine,
}

#[derive(Resource, Default, Clone)]
pub struct HudSnapshotState {
    pub latest: Option<HudSnapshot>,
    pub dirty: bool,
}

#[derive(Resource, Default)]
pub struct PendingRenderEvents {
    pub particles: Vec<ParticleVfx>,
    pub shockwaves: Vec<ShockwaveVfx>,
    pub lightning_arcs: Vec<LightningArcVfx>,
    pub swing_arcs: Vec<SwingArcVfx>,
    pub floating_texts: Vec<FloatingTextVfx>,
    pub honey_orbs: Vec<WorldPoint>,
    pub hive_flow_orbs: Vec<(WorldPoint, WorldPoint)>,
    pub electric_flash_alpha: f64,
    pub backpack_pulse: f64,
}

#[derive(Component)]
struct MainCameraRig;

#[derive(Component)]
struct HudMainText;

#[derive(Component)]
struct HudStatusText;

#[derive(Component)]
struct HudHotbarText;

#[derive(Component)]
struct HudControlsText;

fn unix_epoch_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(1_700_000_000_000, |d| d.as_millis() as u64)
}

fn format_ascii_num(n: f64) -> String {
    if n.is_nan() {
        return "NaN".to_string();
    }
    if n.is_infinite() {
        return if n.is_sign_negative() { "-Inf" } else { "Inf" }.to_string();
    }
    format_num(n).replace('\u{00a0}', " ")
}

fn field_id_ascii(id: FieldId) -> &'static str {
    match id {
        FieldId::Dandelion => "Dandelion",
        FieldId::Sunflower => "Sunflower",
        FieldId::Mushroom => "Mushroom",
        FieldId::BlueFlower => "Blue Flower",
        FieldId::Clover => "Clover",
        FieldId::Spider => "Spider",
        FieldId::Strawberry => "Strawberry",
        FieldId::Bamboo => "Bamboo",
        FieldId::Pineapple => "Pineapple",
        FieldId::Stump => "Stump",
        FieldId::Pumpkin => "Pumpkin",
        FieldId::PineTree => "Pine Tree",
        FieldId::Cactus => "Cactus",
        FieldId::Rose => "Rose",
        FieldId::Coconut => "Coconut",
        FieldId::MountainTop => "Mountain Top",
        FieldId::Pepper => "Pepper",
    }
}

fn hotbar_id_short_ascii(id: HotbarAssignableId) -> &'static str {
    match id {
        HotbarAssignableId::Sprinkler => "Sprk",
        HotbarAssignableId::Treat => "Treat",
        HotbarAssignableId::Strawberry => "Straw",
        HotbarAssignableId::Blueberry => "Blue",
        HotbarAssignableId::Pineapple => "Pine",
        HotbarAssignableId::SunflowerSeed => "Seed",
        HotbarAssignableId::Stinger => "Sting",
        HotbarAssignableId::MicroConverter => "Micro",
        HotbarAssignableId::Gumdrops => "Gums",
        HotbarAssignableId::FieldDice => "Dice",
        HotbarAssignableId::SmoothDice => "SDice",
        HotbarAssignableId::LoadedDice => "LDice",
        HotbarAssignableId::MagicBean => "Bean",
        HotbarAssignableId::CloudVial => "Cloud",
        HotbarAssignableId::TropicalDrink => "Trop",
        HotbarAssignableId::Oil => "Oil",
        HotbarAssignableId::Enzymes => "Enzy",
        HotbarAssignableId::RedExtract => "RedEx",
        HotbarAssignableId::BlueExtract => "BluEx",
        HotbarAssignableId::Glue => "Glue",
        HotbarAssignableId::Glitter => "Glit",
        HotbarAssignableId::SuperSmoothie => "Smth",
        HotbarAssignableId::RedDrive => "RDrv",
        HotbarAssignableId::BlueDrive => "BDrv",
        HotbarAssignableId::WhiteDrive => "WDrv",
        HotbarAssignableId::GlitchedDrive => "GDrv",
    }
}

/// Запускает Bevy 3D приложение с подключённым ядром `roymed_core`.
pub fn run() -> CoreResult<()> {
    let catalog = global_catalog()?.clone();
    let now_ms = unix_epoch_ms();
    let initial_save = create_initial_save_state(&catalog, now_ms);
    let mut engine = SwarmSimulationEngine::with_catalog(catalog, initial_save, 1337, now_ms);
    engine.set_phase(GamePhase::Playing);
    engine.resize(1280.0, 720.0);
    engine.emit_hud_snapshot();

    let initial_hud = engine.latest_hud_snapshot().cloned();

    App::new()
        .add_plugins(DefaultPlugins.set(WindowPlugin {
            primary_window: Some(Window {
                title: "Roy i Med (Bevy 3D)".to_string(),
                resolution: WindowResolution::new(1280, 720),
                ..default()
            }),
            ..default()
        }))
        .add_plugins((
            GameAudioPlugin,
            WorldRenderPlugin,
            FlowerRenderPlugin,
            EffectsRenderPlugin,
            CharactersRenderPlugin,
        ))
        .insert_resource(ClearColor(THEME.world.backdrop_bg))
        .insert_resource(GlobalAmbientLight {
            color: Color::WHITE,
            brightness: 520.0,
            ..default()
        })
        .insert_resource(SimEngineResource { engine })
        .insert_resource(HudSnapshotState {
            latest: initial_hud,
            dirty: true,
        })
        .insert_resource(PendingRenderEvents::default())
        .configure_sets(
            Update,
            (
                GameUpdateSet::Input,
                GameUpdateSet::Sim,
                GameUpdateSet::Camera,
                GameUpdateSet::Render,
            )
                .chain(),
        )
        .add_systems(Startup, (setup_camera_and_lighting, setup_minimal_hud))
        .add_systems(
            Update,
            (
                (
                    sync_viewport_and_zoom_system,
                    keyboard_input_system,
                    pointer_input_system,
                )
                    .chain()
                    .in_set(GameUpdateSet::Input),
                step_simulation_system.in_set(GameUpdateSet::Sim),
                (camera_follow_system, update_minimal_hud_system)
                    .chain()
                    .in_set(GameUpdateSet::Camera),
            ),
        )
        .add_systems(
            PostUpdate,
            sync_billboards_to_camera.before(bevy::transform::TransformSystems::Propagate),
        )
        .run();

    Ok(())
}

fn setup_camera_and_lighting(
    mut commands: Commands,
    sim: Res<SimEngineResource>,
) {
    let world = sim.engine.world();

    // Направленный солнечный свет
    commands.spawn((
        DirectionalLight {
            illuminance: 14_000.0,
            shadows_enabled: true,
            ..default()
        },
        Transform::from_xyz(35.0, 75.0, 45.0).looking_at(Vec3::ZERO, Vec3::Y),
    ));

    // Наклонная top-down 3D камера
    let zoom = w_camera_zoom(world);
    let center_x = world.camera_x + (world.width / zoom) * 0.5;
    let center_y = world.camera_y + (world.height / zoom) * 0.5;
    let cam_target = sim_to_world_xz(center_x, center_y, 0.0);
    commands.spawn((
        MainCameraRig,
        Camera3d::default(),
        Transform::from_xyz(
            cam_target.x,
            BASE_CAM_HEIGHT / zoom as f32,
            cam_target.z + (BASE_CAM_Z_BACK / zoom as f32),
        )
        .looking_at(cam_target, Vec3::Y),
    ));
}

#[inline]
fn w_camera_zoom(w: &roymed_core::engine::SimWorldState) -> f64 {
    w.camera_zoom.clamp(0.35, 2.5)
}

fn setup_minimal_hud(mut commands: Commands) {
    // Верхний левый блок характеристик (поверх HudSnapshot)
    commands
        .spawn((
            Node {
                position_type: PositionType::Absolute,
                left: Val::Px(14.0),
                top: Val::Px(14.0),
                padding: UiRect::all(Val::Px(10.0)),
                flex_direction: FlexDirection::Column,
                row_gap: Val::Px(4.0),
                border: UiRect::all(Val::Px(2.0)),
                ..default()
            },
            BackgroundColor(Color::srgba(0.11, 0.07, 0.03, 0.82)),
            BorderColor::all(THEME.ui.amber_warm),
        ))
        .with_children(|parent| {
            parent.spawn((
                HudMainText,
                Text::new("Honey: 0 | Pollen: 0/200 | Tickets: 0"),
                TextFont {
                    font_size: 16.0,
                    ..default()
                },
                TextColor(THEME.ui.cream_text),
            ));
            parent.spawn((
                HudStatusText,
                Text::new("Field: Plaza | HP: 100/100 | Bees: 1/10"),
                TextFont {
                    font_size: 14.0,
                    ..default()
                },
                TextColor(THEME.ui.pale_yellow),
            ));
        });

    // Нижняя панель хотбара и подсказок управления
    commands
        .spawn((
            Node {
                position_type: PositionType::Absolute,
                left: Val::Px(14.0),
                bottom: Val::Px(14.0),
                padding: UiRect::all(Val::Px(10.0)),
                flex_direction: FlexDirection::Column,
                row_gap: Val::Px(4.0),
                border: UiRect::all(Val::Px(2.0)),
                ..default()
            },
            BackgroundColor(Color::srgba(0.11, 0.07, 0.03, 0.82)),
            BorderColor::all(THEME.ui.gold),
        ))
        .with_children(|parent| {
            parent.spawn((
                HudHotbarText,
                Text::new("Hotbar: ..."),
                TextFont {
                    font_size: 13.0,
                    ..default()
                },
                TextColor(THEME.ui.cream_text),
            ));
            parent.spawn((
                HudControlsText,
                Text::new("WASD Move | LMB/Space Swing | E Interact | R Sprinkler | C Convert | H Hive | 1-0 Hotbar | M Mute | Esc Pause"),
                TextFont {
                    font_size: 12.0,
                    ..default()
                },
                TextColor(THEME.ui.amber),
            ));
        });
}

fn sync_viewport_and_zoom_system(
    windows: Query<&Window, With<PrimaryWindow>>,
    scroll: Res<AccumulatedMouseScroll>,
    mut sim: ResMut<SimEngineResource>,
) {
    if let Ok(win) = windows.single() {
        let w = win.width() as f64;
        let h = win.height() as f64;
        if (sim.engine.world().width - w).abs() > 1.0
            || (sim.engine.world().height - h).abs() > 1.0
        {
            sim.engine.resize(w, h);
        }
    }
    if scroll.delta.y.abs() > 0.001 {
        sim.engine.adjust_zoom(scroll.delta.y as f64 * 0.08);
    }
}

fn keyboard_input_system(
    keys: Res<ButtonInput<KeyCode>>,
    mut sim: ResMut<SimEngineResource>,
    mut sound_state: ResMut<SoundEngineState>,
) {
    const MOVE_KEYS: &[(KeyCode, &str)] = &[
        (KeyCode::KeyW, "KeyW"),
        (KeyCode::KeyA, "KeyA"),
        (KeyCode::KeyS, "KeyS"),
        (KeyCode::KeyD, "KeyD"),
        (KeyCode::ArrowUp, "ArrowUp"),
        (KeyCode::ArrowDown, "ArrowDown"),
        (KeyCode::ArrowLeft, "ArrowLeft"),
        (KeyCode::ArrowRight, "ArrowRight"),
    ];
    for &(code, name) in MOVE_KEYS {
        if keys.just_pressed(code) {
            sim.engine.handle_key_down(name);
        }
        if keys.just_released(code) {
            sim.engine.handle_key_up(name);
        }
    }

    if keys.just_pressed(KeyCode::Space) {
        sim.engine.trigger_net_swing();
    }
    if keys.just_pressed(KeyCode::KeyE) {
        sim.engine.interact_nearby();
    }
    if keys.just_pressed(KeyCode::KeyR) {
        sim.engine.place_sprinkler();
    }
    if keys.just_pressed(KeyCode::KeyC) {
        sim.engine.start_conversion();
    }
    if keys.just_pressed(KeyCode::KeyH) {
        sim.engine.teleport_to_hive();
    }
    if keys.just_pressed(KeyCode::KeyM) {
        sound_state.toggle_muted();
    }
    if keys.just_pressed(KeyCode::Escape) {
        let next_phase = match sim.engine.world().phase {
            GamePhase::Playing => GamePhase::Paused,
            GamePhase::Paused | GamePhase::Title => GamePhase::Playing,
        };
        sim.engine.set_phase(next_phase);
    }

    const HOTBAR_KEYS: &[(KeyCode, usize)] = &[
        (KeyCode::Digit1, 0),
        (KeyCode::Digit2, 1),
        (KeyCode::Digit3, 2),
        (KeyCode::Digit4, 3),
        (KeyCode::Digit5, 4),
        (KeyCode::Digit6, 5),
        (KeyCode::Digit7, 6),
        (KeyCode::Digit8, 7),
        (KeyCode::Digit9, 8),
        (KeyCode::Digit0, 9),
    ];
    for &(code, slot) in HOTBAR_KEYS {
        if keys.just_pressed(code) {
            sim.engine.use_hotbar_slot(slot);
        }
    }
}

fn pointer_input_system(
    mouse: Res<ButtonInput<MouseButton>>,
    windows: Query<&Window, With<PrimaryWindow>>,
    cameras: Query<(&Camera, &GlobalTransform), With<MainCameraRig>>,
    mut sim: ResMut<SimEngineResource>,
) {
    let Ok(window) = windows.single() else {
        return;
    };
    let Ok((camera, cam_tf)) = cameras.single() else {
        return;
    };

    if let Some(cursor_pos) = window.cursor_position() {
        if let Ok(ray) = camera.viewport_to_world(cam_tf, cursor_pos) {
            if let Some(dist) = ray.intersect_plane(Vec3::ZERO, InfinitePlane3d::new(Vec3::Y)) {
                let hit = ray.get_point(dist);
                let (sx, sy) = world_xz_to_sim(hit);
                let is_down = mouse.pressed(MouseButton::Left);
                sim.engine.handle_pointer_move_world(sx, sy, is_down);
                if mouse.just_pressed(MouseButton::Left) {
                    sim.engine.handle_pointer_down_world(sx, sy);
                }
            }
        }
    }

    if mouse.just_released(MouseButton::Left) {
        sim.engine.handle_pointer_up();
    }
}

fn step_simulation_system(
    mut commands: Commands,
    time: Res<Time>,
    mut sim: ResMut<SimEngineResource>,
    mut hud: ResMut<HudSnapshotState>,
    mut pending_vfx: ResMut<PendingRenderEvents>,
    sound_bank: Option<Res<SoundBank>>,
    mut sound_state: ResMut<SoundEngineState>,
) {
    let dt = time.delta_secs_f64();
    let now_ms = unix_epoch_ms();
    sim.engine.step_at(dt, now_ms);

    let events = sim.engine.drain_events();
    for event in events {
        match event {
            SimEvent::HudUpdated(snapshot) => {
                hud.latest = Some(*snapshot);
                hud.dirty = true;
            }
            SimEvent::Sound(sound) => {
                if let Some(bank) = sound_bank.as_deref() {
                    play_sim_sound(&mut commands, bank, &mut sound_state, sound);
                }
            }
            SimEvent::SpawnParticles {
                x,
                y,
                color,
                count,
                speed,
            } => {
                let parsed = parse_theme_color_or(&color, THEME.ui.gold);
                for idx in 0..count.min(32) {
                    let angle = (idx as f64) * std::f64::consts::TAU / (count.max(1) as f64);
                    pending_vfx.particles.push(ParticleVfx {
                        active: true,
                        x,
                        y,
                        z_height: 8.0,
                        vx: angle.cos() * speed,
                        vy: angle.sin() * speed,
                        vz: speed * 0.45,
                        size: 5.0,
                        color: parsed,
                        life: 0.45,
                        max_life: 0.45,
                        gravity: 240.0,
                    });
                }
            }
            SimEvent::SpawnShockwave {
                x,
                y,
                max_radius,
                color,
            } => {
                pending_vfx.shockwaves.push(ShockwaveVfx {
                    active: true,
                    x,
                    y,
                    radius: 8.0,
                    max_radius,
                    color: parse_theme_color_or(&color, THEME.ui.gold),
                    life: 0.38,
                    max_life: 0.38,
                });
            }
            SimEvent::SpawnLightning { points, color } => {
                pending_vfx.lightning_arcs.push(LightningArcVfx {
                    active: true,
                    points,
                    color: parse_theme_color_or(&color, THEME.effects.lightning_stroke),
                    life: 0.22,
                    max_life: 0.22,
                });
            }
            SimEvent::SpawnSwingArc {
                x,
                y,
                look_angle,
                arc_deg,
                shape,
                radius,
                color,
                duration,
            } => {
                pending_vfx.swing_arcs.push(SwingArcVfx {
                    active: true,
                    x,
                    y,
                    look_angle,
                    arc_deg,
                    shape,
                    radius,
                    color: parse_theme_color_or(&color, THEME.ui.cream_text),
                    life: duration,
                    max_life: duration,
                });
            }
            SimEvent::SpawnHoneyOrbToCounter { world_x, world_y } => {
                pending_vfx.honey_orbs.push(WorldPoint {
                    x: world_x,
                    y: world_y,
                });
            }
            SimEvent::SpawnCritText { x, y, text, color } => {
                pending_vfx.floating_texts.push(FloatingTextVfx {
                    active: true,
                    x,
                    y,
                    vy: -42.0,
                    text,
                    color: parse_theme_color_or(&color, THEME.ui.gold),
                    life: 0.9,
                    max_life: 0.9,
                    scale: 1.25,
                    priority: FloatingTextPriority::Crit,
                    group_key: roymed_core::engine::FloatGroupKey::None,
                    numeric_value: 0.0,
                });
            }
            SimEvent::SpawnRoutineGroupedText {
                x,
                y,
                amount,
                group_key,
                color,
            } => {
                pending_vfx.floating_texts.push(FloatingTextVfx {
                    active: true,
                    x,
                    y,
                    vy: -28.0,
                    text: format!("+{}", format_ascii_num(amount)),
                    color: parse_theme_color_or(&color, THEME.ui.cream_text),
                    life: 0.75,
                    max_life: 0.75,
                    scale: 1.0,
                    priority: FloatingTextPriority::Routine,
                    group_key,
                    numeric_value: amount,
                });
            }
            SimEvent::TriggerElectricFlash { alpha } => {
                pending_vfx.electric_flash_alpha =
                    pending_vfx.electric_flash_alpha.max(alpha);
            }
            SimEvent::PulseBackpack { amount } => {
                pending_vfx.backpack_pulse = pending_vfx.backpack_pulse.max(amount);
            }
            SimEvent::BeeConvertedAtHive {
                bee_uid,
                cell_pos,
                ..
            } => {
                if let Some(actor) = sim.engine.swarm().bee_actors.iter().find(|b| b.uid == bee_uid)
                {
                    pending_vfx.hive_flow_orbs.push((
                        WorldPoint {
                            x: actor.x,
                            y: actor.y,
                        },
                        cell_pos,
                    ));
                }
            }
            SimEvent::ShowBanner { .. }
            | SimEvent::EmitColoredPollenNumbers { .. }
            | SimEvent::AddTrauma { .. }
            | SimEvent::NotifyBackpackFull
            | SimEvent::EmitHudSnapshot
            | SimEvent::OpenWindShrine
            | SimEvent::OpenBlender
            | SimEvent::SelectHiveBee { .. }
            | SimEvent::PlayerDefeated
            | SimEvent::BossAmuletDrop(_) => {}
        }
    }
}

fn camera_follow_system(
    time: Res<Time>,
    sim: Res<SimEngineResource>,
    mut cam_q: Query<&mut Transform, With<MainCameraRig>>,
) {
    let Ok(mut cam_tf) = cam_q.single_mut() else {
        return;
    };
    let w = sim.engine.world();
    let zoom_f64 = w_camera_zoom(w);
    let zoom = zoom_f64 as f32;
    let center_x = w.camera_x + (w.width / zoom_f64) * 0.5;
    let center_y = w.camera_y + (w.height / zoom_f64) * 0.5;
    let target = sim_to_world_xz(center_x, center_y, 0.0);

    let shake = (w.trauma as f32).powi(2) * (THEME.camera.shake_max_px as f32) * SIM_TO_WORLD;
    let shake_x = (w.elapsed_sec as f32 * 41.0).sin() * shake;
    let shake_z = (w.elapsed_sec as f32 * 53.0).cos() * shake;

    let desired_pos = Vec3::new(
        target.x + shake_x,
        BASE_CAM_HEIGHT / zoom,
        target.z + (BASE_CAM_Z_BACK / zoom) + shake_z,
    );
    let blend = (time.delta_secs() * 10.0).clamp(0.0, 1.0);
    cam_tf.translation = cam_tf.translation.lerp(desired_pos, blend);
    cam_tf.look_at(Vec3::new(target.x, 0.0, target.z), Vec3::Y);
}

fn update_minimal_hud_system(
    mut hud: ResMut<HudSnapshotState>,
    sound_state: Res<SoundEngineState>,
    sim: Res<SimEngineResource>,
    mut q_main: Query<
        &mut Text,
        (
            With<HudMainText>,
            Without<HudStatusText>,
            Without<HudHotbarText>,
        ),
    >,
    mut q_status: Query<
        &mut Text,
        (
            With<HudStatusText>,
            Without<HudMainText>,
            Without<HudHotbarText>,
        ),
    >,
    mut q_hotbar: Query<
        &mut Text,
        (
            With<HudHotbarText>,
            Without<HudMainText>,
            Without<HudStatusText>,
        ),
    >,
) {
    if !hud.dirty {
        return;
    }
    let Some(snap) = hud.latest.as_ref() else {
        return;
    };
    hud.dirty = false;

    if let Ok(mut text) = q_main.single_mut() {
        let mut line = format!(
            "Honey: {} | Pollen: {}/{} | Tickets: {}",
            format_ascii_num(snap.honey),
            format_ascii_num(snap.pollen),
            format_ascii_num(snap.capacity),
            format_ascii_num(snap.tickets),
        );
        if snap.is_backpack_full {
            line.push_str(" [FULL]");
        } else if snap.converting {
            line.push_str(" [CONVERTING]");
        }
        **text = line;
    }

    if let Ok(mut text) = q_status.single_mut() {
        let loc = snap.field_id.map_or("Hive Plaza", field_id_ascii);
        let phase_tag = match sim.engine.world().phase {
            GamePhase::Title => "Title",
            GamePhase::Playing => "Playing",
            GamePhase::Paused => "Paused",
        };
        let mute_tag = if sound_state.is_muted() {
            " | Muted"
        } else {
            ""
        };
        **text = format!(
            "Loc: {} ({:.0}m, {:.0}m) | HP: {:.0}/{:.0} | Bees: {}/{} | {}{}",
            loc,
            snap.world_meters.x,
            snap.world_meters.y,
            snap.player_hp,
            snap.player_max_hp,
            snap.bee_count,
            snap.hive_slots,
            phase_tag,
            mute_tag,
        );
    }

    if let Ok(mut text) = q_hotbar.single_mut() {
        let slots = snap
            .hotbar_slots
            .iter()
            .enumerate()
            .map(|(idx, id)| {
                let key_num = if idx == 9 { 0 } else { idx + 1 };
                let count = snap.hotbar_counts.get(id).copied().unwrap_or(0);
                format!("[{}:{}={}]", key_num, hotbar_id_short_ascii(*id), count)
            })
            .collect::<Vec<_>>()
            .join(" ");
        **text = format!("Hotbar: {slots}");
    }
}
