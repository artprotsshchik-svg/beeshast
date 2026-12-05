//! Персонаж игрока, экипировка (инструменты/рюкзаки/маски/пояса/гварды/ботинки),
//! 27 видов пчёл роя, стена улья с сотами, 9 полевых мобов, 7 боссов, Robo- и Ant-мобы
//! (`src/game/render/characters.ts` L1–2543 → Bevy 3D гибридный рендер).

use std::collections::hash_map::DefaultHasher;
use std::collections::{HashMap, HashSet};
use std::hash::{Hash, Hasher};

use bevy::prelude::*;
use roymed_core::catalog::GameCatalog;
use roymed_core::engine::{get_hive_cell_world_position, BeeActor, BeeState};
use roymed_core::logic::{
    get_active_buff_stacks, get_backpack, get_backpack_capacity, get_current_tool,
    get_equipped_beequip_for_bee, get_hive_slot_map, parse_beequip_id,
};
use roymed_core::types::{
    AntMobVariantKind, BackpackId, BeeSpecies, BeeSpeciesId, BeltId, BootsId, BossKind, BuffId,
    GamePhase, GuardId, MaskId, MobKind, RarityTier, RoboMobKind, ToolId,
};

use crate::app::{PendingRenderEvents, SimEngineResource};
use crate::theme::{parse_theme_color_or, HIVE_ZONE_RADIUS, THEME};

use super::mesh_builder::ColorMeshBuilder;
use super::types::{sim_to_world_xz, GameUpdateSet, SIM_TO_WORLD};

const INK_DARK: Color = Color::srgb_u8(0x23, 0x17, 0x0F);
const WORLD_HIVE_COLS: usize = 5;
const WORLD_HIVE_CELL_X: f32 = 64.0;
const WORLD_HIVE_HEX_R: f32 = 32.0;

#[inline]
fn darken(c: Color, factor: f32) -> Color {
    let s = Srgba::from(c);
    Color::srgba(
        (s.red * factor).clamp(0.0, 1.0),
        (s.green * factor).clamp(0.0, 1.0),
        (s.blue * factor).clamp(0.0, 1.0),
        s.alpha,
    )
}

/// Экранная точка клика по значку `(i)` над мобом/боссом (`EntityInfoHotspot`).
#[derive(Debug, Clone, PartialEq)]
pub struct EntityInfoHotspot {
    pub x: f64,
    pub y: f64,
    pub r: f64,
    pub kind_label: String,
    pub is_boss: bool,
    pub level: u32,
}

#[derive(Resource, Default)]
pub struct EntityHotspotRegistry {
    pub frame_hotspots: Vec<EntityInfoHotspot>,
}

/// Строит 3D-меш инструмента игрока (в локальных координатах руки, остриё в `+Y` / `-Z`).
pub fn build_equipped_tool_mesh(catalog: &GameCatalog, tool_id: ToolId) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    let tool = catalog.tool_by_id.get(&tool_id);
    let body_col = tool
        .map(|t| parse_theme_color_or(&t.color, THEME.ui.amber_warm))
        .unwrap_or(THEME.ui.amber_warm);
    let handle_col = tool
        .map(|t| parse_theme_color_or(&t.handle_color, Color::srgb_u8(0x92, 0x40, 0x0E)))
        .unwrap_or(Color::srgb_u8(0x92, 0x40, 0x0E));

    // Рукоять и гарда
    mb.push_tapered_cylinder(Vec2::ZERO, 0.0, 26.0 * s, 2.4 * s, 2.1 * s, 8, handle_col, true);
    mb.push_box(Vec3::new(0.0, 2.0 * s, 0.0), Vec3::new(5.6 * s, 6.0 * s, 5.6 * s), Color::srgb_u8(0x1E, 0x29, 0x3B));

    match tool_id {
        ToolId::Scoop | ToolId::SuperScooper => {
            let sz = if tool_id == ToolId::SuperScooper { 12.0 * s } else { 8.5 * s };
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 28.0 * s, 0.0), Vec3::new(sz, sz * 0.78, sz * 0.55), 0.0, 0.0, 0.0, 3, 10, body_col);
            if tool_id == ToolId::SuperScooper {
                mb.push_oriented_ellipsoid(Vec3::new(0.0, 20.0 * s, 3.0 * s), Vec3::splat(2.8 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xFA, 0xCC, 0x15));
            }
        }
        ToolId::Rake => {
            mb.push_box(Vec3::new(0.0, 26.5 * s, 0.0), Vec3::new(26.0 * s, 5.0 * s, 5.5 * s), body_col);
            for t in [-10.0_f32, -5.0, 0.0, 5.0, 10.0] {
                mb.push_box(Vec3::new(t * s, 32.5 * s, 0.0), Vec3::new(2.8 * s, 8.0 * s, 3.2 * s), Color::srgb_u8(0xE2, 0xE8, 0xF0));
            }
        }
        ToolId::Clippers => {
            mb.push_box(Vec3::new(-4.5 * s, 29.0 * s, 0.0), Vec3::new(3.8 * s, 14.0 * s, 2.8 * s), body_col);
            mb.push_box(Vec3::new(4.5 * s, 29.0 * s, 0.0), Vec3::new(3.8 * s, 14.0 * s, 2.8 * s), body_col);
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 24.0 * s, 2.0 * s), Vec3::splat(3.0 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xF8, 0xFA, 0xFC));
        }
        ToolId::Magnet | ToolId::ElectroMagnet => {
            let r = if tool_id == ToolId::ElectroMagnet { 9.6 * s } else { 8.6 * s };
            let tip_col = if tool_id == ToolId::ElectroMagnet {
                Color::srgb_u8(0xFA, 0xCC, 0x15)
            } else {
                Color::srgb_u8(0xF1, 0xF5, 0xF9)
            };
            mb.push_box(Vec3::new(0.0, 32.0 * s, 0.0), Vec3::new(r * 2.0, 5.2 * s, 5.0 * s), body_col);
            mb.push_box(Vec3::new(-r * 0.78, 25.0 * s, 0.0), Vec3::new(5.5 * s, 11.0 * s, 5.0 * s), body_col);
            mb.push_box(Vec3::new(r * 0.78, 25.0 * s, 0.0), Vec3::new(5.5 * s, 11.0 * s, 5.0 * s), body_col);
            mb.push_box(Vec3::new(-r * 0.78, 20.0 * s, 0.0), Vec3::new(6.2 * s, 5.0 * s, 5.4 * s), tip_col);
            mb.push_box(Vec3::new(r * 0.78, 20.0 * s, 0.0), Vec3::new(6.2 * s, 5.0 * s, 5.4 * s), tip_col);
        }
        ToolId::Vacuum => {
            mb.push_tapered_cylinder(Vec2::ZERO, 16.0 * s, 27.0 * s, 6.2 * s, 6.2 * s, 10, body_col, true);
            mb.push_tapered_cylinder(Vec2::ZERO, 27.0 * s, 38.0 * s, 5.5 * s, 10.5 * s, 10, THEME.characters.vacuum_nozzle, true);
        }
        ToolId::Pulsar => {
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 29.0 * s, 0.0), Vec3::splat(11.0 * s), 0.0, 0.0, 0.0, 4, 12, body_col);
            mb.push_ring_band(Vec3::new(0.0, 29.0 * s, 0.0), 11.2 * s, 13.8 * s, 2.4 * s, 16, Color::WHITE);
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 29.0 * s, 10.0 * s), Vec3::splat(3.5 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xFE, 0xF0, 0x8A));
        }
        ToolId::HoneyDipper | ToolId::PorcelainDipper => {
            let is_porcelain = tool_id == ToolId::PorcelainDipper;
            mb.push_tapered_cylinder(Vec2::ZERO, 20.0 * s, 36.0 * s, 8.8 * s, 8.8 * s, 10, body_col, true);
            let groove = if is_porcelain {
                Color::srgb_u8(0xCB, 0xD5, 0xE1)
            } else {
                Color::srgb_u8(0x92, 0x40, 0x0E)
            };
            mb.push_tapered_cylinder(Vec2::ZERO, 25.0 * s, 27.5 * s, 9.4 * s, 9.4 * s, 10, groove, false);
            mb.push_tapered_cylinder(Vec2::ZERO, 30.0 * s, 32.5 * s, 9.4 * s, 9.4 * s, 10, groove, false);
            if is_porcelain {
                mb.push_box(Vec3::new(0.0, 19.5 * s, 0.0), Vec3::new(9.5 * s, 4.0 * s, 9.5 * s), Color::srgb_u8(0xFA, 0xCC, 0x15));
            }
        }
        ToolId::BubbleWand => {
            mb.push_box(Vec3::new(0.0, 21.0 * s, 0.0), Vec3::new(8.0 * s, 4.5 * s, 5.0 * s), Color::srgb_u8(0xFA, 0xCC, 0x15));
            mb.push_ring_band(Vec3::new(0.0, 31.0 * s, 0.0), 7.4 * s, 10.2 * s, 3.0 * s, 18, body_col);
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 31.0 * s, 0.0), Vec3::new(7.2 * s, 7.2 * s, 1.5 * s), 0.0, 0.0, 0.0, 2, 10, Color::srgba(186.0 / 255.0, 230.0 / 255.0, 253.0 / 255.0, 0.72));
        }
        ToolId::Scythe | ToolId::DarkScythe => {
            let is_dark = tool_id == ToolId::DarkScythe;
            let collar = if is_dark {
                Color::srgb_u8(0xFA, 0xCC, 0x15)
            } else {
                Color::srgb_u8(0x47, 0x55, 0x69)
            };
            let edge = if is_dark {
                Color::srgb_u8(0xFD, 0xA4, 0xAF)
            } else {
                Color::srgb_u8(0xFE, 0xF0, 0x8A)
            };
            mb.push_box(Vec3::new(0.0, 24.0 * s, 0.0), Vec3::new(8.0 * s, 5.0 * s, 5.0 * s), collar);
            mb.push_box(Vec3::new(10.0 * s, 27.0 * s, 0.0), Vec3::new(20.0 * s, 5.8 * s, 2.2 * s), body_col);
            mb.push_box(Vec3::new(20.0 * s, 21.0 * s, 0.0), Vec3::new(6.5 * s, 11.0 * s, 2.0 * s), body_col);
            mb.push_box(Vec3::new(12.0 * s, 29.5 * s, 0.0), Vec3::new(16.0 * s, 2.2 * s, 2.4 * s), edge);
        }
        ToolId::PetalWand => {
            for i in 0..5usize {
                let a = (i as f32) * std::f32::consts::TAU / 5.0;
                let col = if i % 2 == 0 {
                    body_col
                } else {
                    Color::srgb_u8(0xFB, 0xCF, 0xE8)
                };
                mb.push_oriented_ellipsoid(
                    Vec3::new(a.cos() * 8.2 * s, 30.0 * s + a.sin() * 8.2 * s, 0.0),
                    Vec3::new(5.5 * s, 3.2 * s, 2.8 * s),
                    0.0,
                    0.0,
                    a,
                    2,
                    8,
                    col,
                );
            }
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 30.0 * s, 1.0 * s), Vec3::splat(4.4 * s), 0.0, 0.0, 0.0, 2, 8, Color::srgb_u8(0xFE, 0xF0, 0x8A));
        }
        ToolId::TidePopper => {
            mb.push_box(Vec3::new(0.0, 27.0 * s, 0.0), Vec3::new(16.0 * s, 15.0 * s, 8.0 * s), body_col);
            mb.push_box(Vec3::new(0.0, 27.0 * s, 3.8 * s), Vec3::new(10.0 * s, 8.0 * s, 2.0 * s), Color::srgb_u8(0x38, 0xBD, 0xF8));
            for (ox, h) in [(-7.0 * s, 10.0 * s), (0.0, 14.0 * s), (7.0 * s, 10.0 * s)] {
                mb.push_tapered_cylinder(Vec2::new(ox, 0.0), 34.0 * s, 34.0 * s + h, 3.5 * s, 0.4 * s, 5, Color::srgb_u8(0xBA, 0xE6, 0xFD), true);
            }
        }
        ToolId::Gummyballer => {
            mb.push_box(Vec3::new(0.0, 25.0 * s, 0.0), Vec3::new(13.0 * s, 12.0 * s, 9.0 * s), Color::srgb_u8(0xC0, 0x26, 0xD3));
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 36.0 * s, 0.0), Vec3::splat(9.0 * s), 0.0, 0.0, 0.0, 3, 12, body_col);
            mb.push_oriented_ellipsoid(Vec3::new(-3.2 * s, 38.0 * s, 6.2 * s), Vec3::splat(2.8 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xFD, 0xE0, 0x47));
            mb.push_oriented_ellipsoid(Vec3::new(3.5 * s, 34.5 * s, 6.2 * s), Vec3::splat(2.2 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0x2D, 0xD4, 0xBF));
        }
    }

    mb.build()
}

/// Строит 3D-меш корпуса рюкзака (`BackpackId` — все 10 уровней, в локальной системе на спине игрока).
pub fn build_backpack_shell_mesh(catalog: &GameCatalog, backpack_id: BackpackId) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    let bp = catalog.backpack_by_id.get(&backpack_id);
    let col = bp
        .map(|b| parse_theme_color_or(&b.color, THEME.ui.amber_warm))
        .unwrap_or(THEME.ui.amber_warm);
    let accent = bp
        .map(|b| parse_theme_color_or(&b.accent_color, THEME.ui.gold))
        .unwrap_or(THEME.ui.gold);

    let (w, h, d) = match backpack_id {
        BackpackId::Pouch => (13.0 * s, 21.0 * s, 10.0 * s),
        BackpackId::Jar => (16.0 * s, 26.0 * s, 14.0 * s),
        BackpackId::MegaJug => (17.0 * s, 30.0 * s, 15.0 * s),
        BackpackId::Compressor | BackpackId::EliteBarrel => (20.0 * s, 30.0 * s, 16.0 * s),
        BackpackId::PortOHive | BackpackId::PorcelainPortOHive | BackpackId::CoconutCanister => {
            (23.0 * s, 34.0 * s, 18.0 * s)
        }
        _ => (17.0 * s, 26.0 * s, 13.0 * s),
    };

    if matches!(backpack_id, BackpackId::Jar | BackpackId::CoconutCanister) {
        mb.push_oriented_ellipsoid(Vec3::ZERO, Vec3::new(w * 0.52, h * 0.5, d * 0.52), 0.0, 0.0, 0.0, 3, 12, col);
    } else {
        mb.push_box(Vec3::ZERO, Vec3::new(w, h, d), col);
    }

    match backpack_id {
        BackpackId::Pouch => {
            mb.push_box(Vec3::new(0.0, h * 0.5 - 4.0 * s, 0.0), Vec3::new(w + 0.03, 8.0 * s, d + 0.03), Color::srgb_u8(0xB4, 0x53, 0x09));
            mb.push_oriented_ellipsoid(Vec3::new(-w * 0.5, h * 0.1, 0.0), Vec3::splat(2.4 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xFD, 0xE0, 0x47));
        }
        BackpackId::Jar => {
            mb.push_box(Vec3::new(0.0, h * 0.5 + 2.5 * s, 0.0), Vec3::new(w * 0.84, 5.5 * s, d * 0.84), Color::srgb_u8(0x94, 0xA3, 0xB8));
        }
        BackpackId::Canister => {
            mb.push_oriented_ellipsoid(Vec3::new(-w * 0.35, h * 0.25, d * 0.4), Vec3::splat(3.2 * s), 0.0, 0.0, 0.0, 2, 8, Color::srgb_u8(0xF8, 0xFA, 0xFC));
        }
        BackpackId::MegaJug => {
            mb.push_box(Vec3::new(0.0, h * 0.5 + 3.0 * s, 0.0), Vec3::new(w * 0.7, 6.0 * s, d * 0.7), Color::srgb_u8(0xFA, 0xCC, 0x15));
        }
        BackpackId::PortOHive | BackpackId::PorcelainPortOHive => {
            // Двускатная крыша мини-улья и медовые соты
            mb.push_tapered_cylinder(Vec2::ZERO, h * 0.5, h * 0.5 + 8.0 * s, w * 0.62, 0.08, 4, accent, true);
            let hex_c = if backpack_id == BackpackId::PorcelainPortOHive {
                Color::srgb_u8(0xFA, 0xCC, 0x15)
            } else {
                Color::srgb_u8(0x92, 0x40, 0x0E)
            };
            mb.push_oriented_ellipsoid(Vec3::new(-w * 0.48, 3.0 * s, 0.0), Vec3::splat(2.4 * s), 0.0, 0.0, 0.0, 2, 6, hex_c);
            mb.push_oriented_ellipsoid(Vec3::new(-w * 0.48, -3.0 * s, 0.0), Vec3::splat(2.4 * s), 0.0, 0.0, 0.0, 2, 6, hex_c);
        }
        BackpackId::EliteBarrel | BackpackId::Compressor => {
            mb.push_box(Vec3::new(0.0, h * 0.22, 0.0), Vec3::new(w + 0.05, 3.2 * s, d + 0.05), accent);
            mb.push_box(Vec3::new(0.0, -h * 0.22, 0.0), Vec3::new(w + 0.05, 3.2 * s, d + 0.05), accent);
            if backpack_id == BackpackId::Compressor {
                mb.push_box(Vec3::new(0.0, h * 0.5 + 2.5 * s, 0.0), Vec3::new(7.5 * s, 5.0 * s, 7.5 * s), Color::srgb_u8(0x64, 0x74, 0x8B));
            }
        }
        BackpackId::CoconutCanister => {
            mb.push_oriented_ellipsoid(Vec3::new(-5.0 * s, h * 0.48, 0.0), Vec3::new(8.5 * s, 3.2 * s, 4.5 * s), 0.0, 0.0, -0.35, 2, 8, Color::srgb_u8(0x22, 0xC5, 0x5E));
            mb.push_oriented_ellipsoid(Vec3::new(5.0 * s, h * 0.48, 0.0), Vec3::new(7.5 * s, 3.0 * s, 4.5 * s), 0.0, 0.0, 0.35, 2, 8, Color::srgb_u8(0x4A, 0xDE, 0x80));
            mb.push_box(Vec3::ZERO, Vec3::new(w + 0.04, 4.0 * s, d + 0.04), Color::srgb_u8(0xFA, 0xCC, 0x15));
        }
        BackpackId::Backpack => {
            mb.push_box(Vec3::new(0.0, h * 0.4, 0.0), Vec3::new(w + 0.03, 4.8 * s, d + 0.03), accent);
        }
    }

    // Окантовка смотрового окна пыльцы (задняя грань -X в локале рюкзака)
    mb.push_box(
        Vec3::new(-w * 0.52, 0.0, 0.0),
        Vec3::new(2.0 * s, (h - 9.0 * s).max(0.4), 8.2 * s),
        THEME.characters.backpack_window_bg,
    );

    mb.build()
}

/// Строит 3D-меш туловища+головы+экипировки пчеловода (для кэширования по (mask, boots, belt, guard)).
fn build_player_chassis_mesh(
    catalog: &GameCatalog,
    mask_id: Option<MaskId>,
    boots_id: Option<BootsId>,
    belt_id: Option<BeltId>,
    guard_id: Option<GuardId>,
) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    let sc = THEME.scales.player as f32;
    let u = s * sc;

    // Сапоги
    let boots_col = boots_id
        .and_then(|id| catalog.boots_by_id.get(&id))
        .map(|b| parse_theme_color_or(&b.color, Color::srgb_u8(0x78, 0x35, 0x0F)))
        .unwrap_or(Color::srgb_u8(0x78, 0x35, 0x0F));
    let boots_acc = boots_id
        .and_then(|id| catalog.boots_by_id.get(&id))
        .map(|b| parse_theme_color_or(&b.accent_color, boots_col))
        .unwrap_or(boots_col);
    for sx in [-4.8 * u, 4.8 * u] {
        mb.push_box(Vec3::new(sx, 14.0 * u, 0.0), Vec3::new(6.8 * u, 12.0 * u, 6.8 * u), Color::srgb_u8(0x47, 0x55, 0x69));
        mb.push_box(Vec3::new(sx, 5.5 * u, 1.5 * u), Vec3::new(8.8 * u, 6.0 * u, 9.5 * u), boots_col);
        mb.push_box(Vec3::new(sx, 8.2 * u, 1.5 * u), Vec3::new(9.0 * u, 2.2 * u, 9.7 * u), boots_acc);
    }

    // Торс + воротничок + подтяжки
    mb.push_box(Vec3::new(0.0, 31.0 * u, 0.0), Vec3::new(21.6 * u, 26.0 * u, 14.0 * u), THEME.characters.player_tunic);
    mb.push_box(Vec3::new(0.0, 42.0 * u, 7.2 * u), Vec3::new(11.0 * u, 5.5 * u, 1.5 * u), Color::srgb_u8(0xE2, 0xE8, 0xF0));

    // Пояс (Belt)
    let belt_def = belt_id.and_then(|id| catalog.belt_by_id.get(&id));
    let belt_col = belt_def
        .map(|b| parse_theme_color_or(&b.color, THEME.characters.player_default_belt))
        .unwrap_or(THEME.characters.player_default_belt);
    mb.push_box(Vec3::new(0.0, 21.0 * u, 0.0), Vec3::new(22.6 * u, 5.5 * u, 14.8 * u), belt_col);
    mb.push_box(Vec3::new(-4.0 * u, 31.5 * u, 7.3 * u), Vec3::new(3.2 * u, 17.5 * u, 1.2 * u), belt_col);
    mb.push_box(Vec3::new(4.0 * u, 31.5 * u, 7.3 * u), Vec3::new(3.2 * u, 17.5 * u, 1.2 * u), belt_col);
    if let Some(bdef) = belt_def {
        let acc = parse_theme_color_or(&bdef.accent_color, THEME.ui.gold);
        mb.push_box(Vec3::new(0.0, 21.0 * u, 7.6 * u), Vec3::new(9.0 * u, 7.0 * u, 1.8 * u), acc);
    }

    // Наплечники (Guards)
    if let Some(g_id) = guard_id {
        if let Some(gdef) = catalog.guard_by_id.get(&g_id) {
            let gcol = parse_theme_color_or(&gdef.color, THEME.ui.amber);
            let gacc = parse_theme_color_or(&gdef.accent_color, THEME.ui.gold);
            for side in [-1.0_f32, 1.0] {
                let gx = side * 14.5 * u;
                mb.push_box(Vec3::new(gx, 39.5 * u, 0.0), Vec3::new(9.2 * u, 10.6 * u, 10.5 * u), gcol);
                mb.push_box(Vec3::new(gx, 43.2 * u, 0.0), Vec3::new(7.4 * u, 3.6 * u, 8.8 * u), gacc);
                if matches!(g_id, GuardId::CrimsonGuard | GuardId::CobaltGuard) {
                    mb.push_tapered_cylinder(Vec2::new(gx, 0.0), 44.5 * u, 52.0 * u, 3.0 * u, 0.4 * u, 5, gacc, true);
                }
            }
        }
    }

    // Задняя рука
    mb.push_box(Vec3::new(-14.0 * u, 31.0 * u, -1.0 * u), Vec3::new(6.0 * u, 14.0 * u, 6.0 * u), THEME.characters.player_tunic_shade);

    // Голова
    mb.push_box(Vec3::new(0.0, 53.0 * u, 0.0), Vec3::new(19.0 * u, 17.8 * u, 17.0 * u), THEME.characters.player_skin);

    // Маска (Mask) или стандартная кепка пчеловода
    if let Some(m_id) = mask_id {
        if let Some(mdef) = catalog.mask_by_id.get(&m_id) {
            let mcol = parse_theme_color_or(&mdef.color, THEME.ui.gold);
            let macc = parse_theme_color_or(&mdef.accent_color, THEME.ui.cream_text);
            if m_id == MaskId::BubbleMask {
                mb.push_oriented_ellipsoid(
                    Vec3::new(0.0, 54.0 * u, 0.5 * u),
                    Vec3::splat(13.0 * u),
                    0.0,
                    0.0,
                    0.0,
                    3,
                    12,
                    Color::srgba(56.0 / 255.0, 189.0 / 255.0, 248.0 / 255.0, 0.55),
                );
                mb.push_box(Vec3::new(0.0, 54.5 * u, 11.5 * u), Vec3::new(11.0 * u, 5.5 * u, 2.5 * u), Color::srgb_u8(0xBA, 0xE6, 0xFD));
            } else {
                mb.push_box(Vec3::new(0.0, 54.0 * u, 0.8 * u), Vec3::new(20.0 * u, 17.0 * u, 17.6 * u), mcol);
                mb.push_box(Vec3::new(0.0, 54.5 * u, 9.8 * u), Vec3::new(12.5 * u, 5.4 * u, 2.2 * u), macc);
                match m_id {
                    MaskId::DemonMask | MaskId::FireMask => {
                        let horn_c = if m_id == MaskId::DemonMask {
                            Color::srgb_u8(0x1E, 0x1B, 0x4B)
                        } else {
                            macc
                        };
                        mb.push_tapered_cylinder(Vec2::new(-7.0 * u, 0.0), 62.0 * u, 74.0 * u, 3.2 * u, 0.4 * u, 6, horn_c, true);
                        mb.push_tapered_cylinder(Vec2::new(7.0 * u, 0.0), 62.0 * u, 74.0 * u, 3.2 * u, 0.4 * u, 6, horn_c, true);
                    }
                    MaskId::DiamondMask => {
                        mb.push_tapered_cylinder(Vec2::ZERO, 62.0 * u, 73.0 * u, 6.2 * u, 0.5 * u, 4, Color::srgb_u8(0x7D, 0xD3, 0xFC), true);
                    }
                    MaskId::GummyMask => {
                        mb.push_oriented_ellipsoid(Vec3::new(-7.5 * u, 64.5 * u, 0.0), Vec3::splat(4.4 * u), 0.0, 0.0, 0.0, 2, 8, Color::srgb_u8(0xF4, 0x72, 0xB6));
                        mb.push_oriented_ellipsoid(Vec3::new(7.5 * u, 64.5 * u, 0.0), Vec3::splat(4.4 * u), 0.0, 0.0, 0.0, 2, 8, Color::srgb_u8(0xF4, 0x72, 0xB6));
                    }
                    MaskId::HoneyMask => {
                        mb.push_box(Vec3::new(-4.5 * u, 65.0 * u, 0.0), Vec3::new(2.0 * u, 7.0 * u, 2.0 * u), INK_DARK);
                        mb.push_box(Vec3::new(4.5 * u, 65.0 * u, 0.0), Vec3::new(2.0 * u, 7.0 * u, 2.0 * u), INK_DARK);
                        mb.push_oriented_ellipsoid(Vec3::new(-4.5 * u, 68.5 * u, 0.0), Vec3::splat(2.3 * u), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xFE, 0xF0, 0x8A));
                        mb.push_oriented_ellipsoid(Vec3::new(4.5 * u, 68.5 * u, 0.0), Vec3::splat(2.3 * u), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xFE, 0xF0, 0x8A));
                    }
                    MaskId::BubbleMask => {}
                }
            }
        }
    } else {
        // Классическая кепка пчеловода + глаза
        mb.push_box(Vec3::new(0.0, 62.5 * u, 1.8 * u), Vec3::new(25.0 * u, 5.0 * u, 22.0 * u), THEME.characters.player_hat_brim);
        mb.push_box(Vec3::new(0.0, 67.5 * u, 0.0), Vec3::new(18.5 * u, 7.8 * u, 17.5 * u), THEME.characters.player_hat);
        mb.push_oriented_ellipsoid(Vec3::new(-4.5 * u, 54.0 * u, 8.8 * u), Vec3::splat(2.2 * u), 0.0, 0.0, 0.0, 2, 6, THEME.characters.player_eye);
        mb.push_oriented_ellipsoid(Vec3::new(4.5 * u, 54.0 * u, 8.8 * u), Vec3::splat(2.2 * u), 0.0, 0.0, 0.0, 2, 6, THEME.characters.player_eye);
    }

    mb.build()
}

/// Строит 3D-меш тела пчелы (`drawBeeBodyStatic` L1020–1354) со всеми аксессуарами для 27 видов!
/// В локальной системе пчелы: `+X` — мордочка (вперёд), `-X` — жало, `+Y` — верх.
pub fn build_bee_body_mesh(species: &BeeSpecies, gifted: bool) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    let body_col = parse_theme_color_or(&species.body_color, THEME.ui.gold);
    let stripe_col = parse_theme_color_or(&species.stripe_color, INK_DARK);
    let is_royal = species.id == BeeSpeciesId::Royal;
    let is_mythic = species.rarity == RarityTier::Mythic;

    // 1) Жало сзади (-X)
    let stinger_col = match species.id {
        BeeSpeciesId::Vicious => Color::srgb_u8(0xF4, 0x3F, 0x5E),
        BeeSpeciesId::Spicy => Color::srgb_u8(0xF9, 0x73, 0x16),
        _ => Color::srgb_u8(0x1E, 0x29, 0x3B),
    };
    let stinger_tip = if species.id == BeeSpeciesId::Vicious { -20.5 * s } else { -17.5 * s };
    mb.push_box(Vec3::new((stinger_tip - 13.0 * s) * 0.5, 0.0, 0.0), Vec3::new((stinger_tip + 13.0 * s).abs(), 3.6 * s, 3.6 * s), stinger_col);

    // 2) Плащи у Crimson / Cobalt
    if matches!(species.id, BeeSpeciesId::Crimson | BeeSpeciesId::Cobalt) {
        let cape_col = if species.id == BeeSpeciesId::Crimson {
            Color::srgb_u8(0x99, 0x1B, 0x1B)
        } else {
            Color::srgb_u8(0x1E, 0x40, 0xAF)
        };
        mb.push_box(Vec3::new(-11.5 * s, 3.0 * s, 0.0), Vec3::new(13.0 * s, 2.5 * s, 16.0 * s), cape_col);
    }

    // 3) Пушистые комки Fuzzy / Bumble
    if matches!(species.id, BeeSpeciesId::Fuzzy | BeeSpeciesId::Bumble) {
        let fluff = if species.id == BeeSpeciesId::Fuzzy {
            Color::srgb_u8(0xF8, 0xFA, 0xFC)
        } else {
            body_col
        };
        for pos in [
            Vec3::new(-11.5 * s, 5.0 * s, 5.5 * s),
            Vec3::new(-11.5 * s, 5.0 * s, -5.5 * s),
            Vec3::new(-11.5 * s, -4.5 * s, 0.0),
            Vec3::new(-4.0 * s, -7.5 * s, 0.0),
        ] {
            mb.push_oriented_ellipsoid(pos, Vec3::splat(4.4 * s), 0.0, 0.0, 0.0, 2, 6, fluff);
        }
        if species.id == BeeSpeciesId::Fuzzy {
            mb.push_oriented_ellipsoid(Vec3::new(2.0 * s, 9.5 * s, 0.0), Vec3::splat(3.6 * s), 0.0, 0.0, 0.0, 2, 6, Color::WHITE);
        }
    }

    // 4) Одарённая золотая окантовка корпуса
    if gifted {
        mb.push_box(Vec3::ZERO, Vec3::new(28.8 * s, 20.6 * s, 20.6 * s), THEME.world.hive_gifted_border);
    }

    // 5) Знаковый кубический корпус пчелы + 2 полоски
    mb.push_box(Vec3::ZERO, Vec3::new(27.0 * s, 19.0 * s, 19.0 * s), body_col);
    mb.push_box(Vec3::new(-7.5 * s, 0.0, 0.0), Vec3::new(4.4 * s, 19.3 * s, 19.3 * s), stripe_col);
    mb.push_box(Vec3::new(-0.5 * s, 0.0, 0.0), Vec3::new(4.4 * s, 19.3 * s, 19.3 * s), stripe_col);

    // 6) Нимб Photon
    if species.id == BeeSpeciesId::Photon {
        mb.push_ring_band(Vec3::new(2.0 * s, 14.5 * s, 0.0), 7.2 * s, 9.6 * s, 2.0 * s, 16, Color::srgb_u8(0xFE, 0xF0, 0x8A));
    }

    // 7) Усики (кроме Festive / Digital)
    if !matches!(species.id, BeeSpeciesId::Festive | BeeSpeciesId::Digital) {
        mb.push_box(Vec3::new(8.5 * s, 11.8 * s, -4.0 * s), Vec3::new(2.2 * s, 5.2 * s, 2.2 * s), INK_DARK);
        mb.push_box(Vec3::new(8.5 * s, 11.8 * s, 4.0 * s), Vec3::new(2.2 * s, 5.2 * s, 2.2 * s), INK_DARK);
    }

    // 8) Уникальная мордочка (глаза/очки/визор) на передней грани (+X = 13.6 * s)
    let fx = 13.7 * s;
    match species.id {
        BeeSpeciesId::Cool => {
            mb.push_box(Vec3::new(fx, 2.5 * s, 0.0), Vec3::new(2.4 * s, 5.0 * s, 14.0 * s), THEME.characters.bee_cool_sunglasses);
            mb.push_box(Vec3::new(fx + 0.04, 2.5 * s, -3.8 * s), Vec3::new(1.5 * s, 2.6 * s, 4.2 * s), THEME.characters.bee_cool_lens);
            mb.push_box(Vec3::new(fx + 0.04, 2.5 * s, 3.8 * s), Vec3::new(1.5 * s, 2.6 * s, 4.2 * s), THEME.characters.bee_cool_lens);
        }
        BeeSpeciesId::Digital => {
            mb.push_box(Vec3::new(fx, 2.2 * s, 0.0), Vec3::new(2.4 * s, 6.2 * s, 14.5 * s), Color::srgb_u8(0x0F, 0x17, 0x2A));
            mb.push_box(Vec3::new(fx + 0.04, 2.2 * s, -3.5 * s), Vec3::new(1.5 * s, 2.6 * s, 3.4 * s), Color::srgb_u8(0x22, 0xD3, 0xEE));
            mb.push_box(Vec3::new(fx + 0.04, 2.2 * s, 3.5 * s), Vec3::new(1.5 * s, 2.6 * s, 3.4 * s), Color::srgb_u8(0xE8, 0x79, 0xF9));
            mb.push_box(Vec3::new(4.0 * s, 13.0 * s, 0.0), Vec3::new(2.0 * s, 7.0 * s, 2.0 * s), Color::srgb_u8(0x38, 0xBD, 0xF8));
            mb.push_oriented_ellipsoid(Vec3::new(4.0 * s, 17.0 * s, 0.0), Vec3::splat(2.5 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xE8, 0x79, 0xF9));
        }
        BeeSpeciesId::Crimson | BeeSpeciesId::Cobalt => {
            let visor = if species.id == BeeSpeciesId::Crimson {
                Color::srgb_u8(0xFD, 0xE0, 0x47)
            } else {
                Color::srgb_u8(0x38, 0xBD, 0xF8)
            };
            mb.push_box(Vec3::new(fx, 2.5 * s, 0.0), Vec3::new(2.4 * s, 5.4 * s, 14.5 * s), Color::srgb_u8(0x0F, 0x17, 0x2A));
            mb.push_box(Vec3::new(fx + 0.04, 2.5 * s, 0.0), Vec3::new(1.5 * s, 2.6 * s, 12.0 * s), visor);
        }
        _ => {
            let eye_col = if matches!(species.id, BeeSpeciesId::Spicy | BeeSpeciesId::Photon) {
                THEME.characters.bee_spicy_eyes
            } else if species.id == BeeSpeciesId::Vicious {
                Color::srgb_u8(0x38, 0xBD, 0xF8)
            } else {
                INK_DARK
            };
            let eye_r = if matches!(species.id, BeeSpeciesId::Honey | BeeSpeciesId::Looker) {
                3.0 * s
            } else if matches!(species.id, BeeSpeciesId::Tadpole | BeeSpeciesId::Gummy) {
                2.5 * s
            } else {
                2.2 * s
            };
            if matches!(species.id, BeeSpeciesId::Honey | BeeSpeciesId::Looker) {
                mb.push_oriented_ellipsoid(Vec3::new(fx, 2.0 * s, -4.2 * s), Vec3::splat(eye_r), 0.0, 0.0, 0.0, 2, 6, Color::WHITE);
                mb.push_oriented_ellipsoid(Vec3::new(fx, 2.0 * s, 4.2 * s), Vec3::splat(eye_r), 0.0, 0.0, 0.0, 2, 6, Color::WHITE);
                mb.push_oriented_ellipsoid(Vec3::new(fx + 0.04, 2.0 * s, -4.2 * s), Vec3::splat(eye_r * 0.55), 0.0, 0.0, 0.0, 2, 6, INK_DARK);
                mb.push_oriented_ellipsoid(Vec3::new(fx + 0.04, 2.0 * s, 4.2 * s), Vec3::splat(eye_r * 0.55), 0.0, 0.0, 0.0, 2, 6, INK_DARK);
            } else {
                mb.push_oriented_ellipsoid(Vec3::new(fx, 2.0 * s, -4.0 * s), Vec3::splat(eye_r), 0.0, 0.0, 0.0, 2, 6, eye_col);
                mb.push_oriented_ellipsoid(Vec3::new(fx, 2.0 * s, 4.0 * s), Vec3::splat(eye_r), 0.0, 0.0, 0.0, 2, 6, eye_col);
            }
            if species.id == BeeSpeciesId::Shocked {
                mb.push_oriented_ellipsoid(Vec3::new(fx + 0.02, -2.5 * s, 0.0), Vec3::splat(2.3 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0x0F, 0x17, 0x2A));
            }
        }
    }

    // 9) Головные уборы и фирменные атрибуты видов
    match species.id {
        BeeSpeciesId::Bomber | BeeSpeciesId::Rascal => {
            let cap_col = if species.id == BeeSpeciesId::Rascal {
                THEME.characters.bee_rascal_helmet
            } else {
                THEME.characters.bee_bomber_helmet
            };
            mb.push_box(Vec3::new(6.0 * s, 10.5 * s, 0.0), Vec3::new(11.5 * s, 5.5 * s, 14.0 * s), cap_col);
            if species.id == BeeSpeciesId::Bomber {
                mb.push_box(Vec3::new(7.5 * s, 15.0 * s, 0.0), Vec3::new(2.0 * s, 4.5 * s, 2.0 * s), Color::srgb_u8(0xFD, 0xE0, 0x47));
                mb.push_oriented_ellipsoid(Vec3::new(8.2 * s, 17.5 * s, 0.0), Vec3::splat(2.5 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xFB, 0x92, 0x3C));
            }
        }
        BeeSpeciesId::Brave => {
            mb.push_box(Vec3::new(0.0, 7.2 * s, 0.0), Vec3::new(27.6 * s, 3.2 * s, 19.6 * s), Color::srgb_u8(0xDC, 0x26, 0x26));
        }
        BeeSpeciesId::Stubborn => {
            mb.push_box(Vec3::new(5.5 * s, 10.5 * s, 0.0), Vec3::new(13.0 * s, 4.4 * s, 15.0 * s), Color::srgb_u8(0x94, 0xA3, 0xB8));
        }
        BeeSpeciesId::Shocked => {
            mb.push_tapered_cylinder(Vec2::new(6.0 * s, 0.0), 9.5 * s, 19.5 * s, 4.0 * s, 0.4 * s, 6, THEME.characters.bee_shocked_horn, true);
        }
        BeeSpeciesId::Spicy => {
            for (ox, h) in [(3.0 * s, 17.5 * s), (9.0 * s, 18.5 * s)] {
                mb.push_tapered_cylinder(Vec2::new(ox, 0.0), 9.0 * s, h, 3.2 * s, 0.4 * s, 5, Color::srgb_u8(0xFB, 0x92, 0x3C), true);
            }
        }
        BeeSpeciesId::Bubble | BeeSpeciesId::Tadpole => {
            mb.push_oriented_ellipsoid(Vec3::new(5.0 * s, 13.5 * s, 3.0 * s), Vec3::splat(3.8 * s), 0.0, 0.0, 0.0, 2, 8, THEME.characters.bee_bubble_tint);
            mb.push_oriented_ellipsoid(Vec3::new(-7.0 * s, 12.5 * s, -3.0 * s), Vec3::splat(2.8 * s), 0.0, 0.0, 0.0, 2, 6, THEME.characters.bee_bubble_tint);
        }
        BeeSpeciesId::Tabby => {
            mb.push_tapered_cylinder(Vec2::new(7.5 * s, -4.5 * s), 9.0 * s, 16.5 * s, 2.8 * s, 0.4 * s, 4, Color::srgb_u8(0xEA, 0x58, 0x0C), true);
            mb.push_tapered_cylinder(Vec2::new(7.5 * s, 4.5 * s), 9.0 * s, 16.5 * s, 2.8 * s, 0.4 * s, 4, Color::srgb_u8(0xEA, 0x58, 0x0C), true);
        }
        BeeSpeciesId::Gummy => {
            mb.push_oriented_ellipsoid(Vec3::new(6.5 * s, 11.2 * s, -4.5 * s), Vec3::splat(3.4 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xF4, 0x72, 0xB6));
            mb.push_oriented_ellipsoid(Vec3::new(6.5 * s, 11.2 * s, 4.5 * s), Vec3::splat(3.4 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0x2D, 0xD4, 0xBF));
        }
        BeeSpeciesId::Vicious => {
            for ox in [3.5 * s, 9.5 * s] {
                mb.push_tapered_cylinder(Vec2::new(ox, 0.0), 9.5 * s, 17.5 * s, 3.0 * s, 0.4 * s, 5, THEME.characters.vicious_spike, true);
            }
        }
        BeeSpeciesId::Windy => {
            mb.push_oriented_ellipsoid(Vec3::new(3.0 * s, 11.2 * s, 0.0), Vec3::splat(3.8 * s), 0.0, 0.0, 0.0, 2, 8, Color::WHITE);
            mb.push_oriented_ellipsoid(Vec3::new(8.0 * s, 11.6 * s, 0.0), Vec3::splat(3.4 * s), 0.0, 0.0, 0.0, 2, 8, Color::srgb_u8(0xE0, 0xF2, 0xFE));
        }
        BeeSpeciesId::Festive => {
            mb.push_tapered_cylinder(Vec2::new(6.5 * s, 0.0), 9.5 * s, 19.5 * s, 6.2 * s, 0.6 * s, 8, Color::srgb_u8(0xDC, 0x26, 0x26), true);
            mb.push_tapered_cylinder(Vec2::new(6.5 * s, 0.0), 9.0 * s, 11.8 * s, 6.8 * s, 6.6 * s, 8, Color::WHITE, false);
            mb.push_oriented_ellipsoid(Vec3::new(6.5 * s, 20.0 * s, 0.0), Vec3::splat(2.6 * s), 0.0, 0.0, 0.0, 2, 6, Color::WHITE);
        }
        BeeSpeciesId::Music => {
            mb.push_oriented_ellipsoid(Vec3::new(-1.0 * s, 2.0 * s, 9.6 * s), Vec3::splat(3.5 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0x22, 0xD3, 0xEE));
            mb.push_box(Vec3::new(5.5 * s, 14.5 * s, 0.0), Vec3::new(2.0 * s, 8.0 * s, 2.0 * s), Color::srgb_u8(0x22, 0xD3, 0xEE));
        }
        BeeSpeciesId::Rad | BeeSpeciesId::Hasty => {
            let crest = if species.id == BeeSpeciesId::Rad {
                Color::srgb_u8(0xFB, 0x71, 0x85)
            } else {
                Color::srgb_u8(0xFA, 0xCC, 0x15)
            };
            mb.push_tapered_cylinder(Vec2::new(6.5 * s, 0.0), 9.0 * s, 15.0 * s, 4.0 * s, 0.5 * s, 5, crest, true);
        }
        _ => {}
    }

    if is_royal || is_mythic {
        let crown = if is_mythic {
            THEME.characters.bee_mythic_crown
        } else {
            THEME.characters.bee_royal_crown
        };
        mb.push_tapered_cylinder(Vec2::new(4.5 * s, 0.0), 9.2 * s, 14.2 * s, 6.2 * s, 6.8 * s, 6, crown, true);
        for (px, pz) in [(1.5 * s, 4.2 * s), (7.5 * s, 4.2 * s), (4.5 * s, -4.5 * s)] {
            mb.push_tapered_cylinder(Vec2::new(px, pz), 14.0 * s, 19.5 * s, 2.0 * s, 0.3 * s, 4, crown, true);
        }
    }

    mb.build()
}

fn build_bee_wing_mesh() -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    let tint = Color::srgba(1.0, 1.0, 1.0, 0.78);
    mb.push_oriented_ellipsoid(Vec3::new(-4.5 * s, 0.0, -7.2 * s), Vec3::new(6.8 * s, 0.9 * s, 4.6 * s), 0.0, -0.32, 0.0, 2, 8, tint);
    mb.push_oriented_ellipsoid(Vec3::new(-4.5 * s, 0.0, 7.2 * s), Vec3::new(6.8 * s, 0.9 * s, 4.6 * s), 0.0, 0.32, 0.0, 2, 8, tint);
    mb.build()
}

/// Строит 3D-меш стены улья (`drawHiveWallStatic` L389–430) для заданного числа рядов.
fn build_hive_wall_mesh(visible_rows: usize) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    let panel_w = (WORLD_HIVE_COLS as f32) * WORLD_HIVE_CELL_X + 68.0;
    let panel_h = (visible_rows as f32) * 54.0 + 68.0;
    let pw = panel_w * s;
    let ph = panel_h * s;

    // Боковые деревянные контрфорсы
    for sx in [-pw * 0.5 - 4.0 * s, pw * 0.5 + 4.0 * s] {
        mb.push_box(Vec3::new(sx, 1.4, 30.0 * s), Vec3::new(20.0 * s, 2.8, 84.0 * s), Color::srgb_u8(0x92, 0x40, 0x0E));
    }

    // Внешняя янтарная рама улья + внутренняя сотовая панель (лежит слегка наклонённой к северу -Z)
    mb.push_box(Vec3::new(0.0, 0.55, -ph * 0.5), Vec3::new(pw, 1.1, ph), THEME.world.hive_frame_outer);
    mb.push_box(Vec3::new(0.0, 0.85, -ph * 0.5), Vec3::new(pw - 12.0 * s, 0.65, ph - 14.0 * s), THEME.world.hive_frame_bevel);
    mb.push_box(Vec3::new(0.0, 1.05, -ph * 0.5), Vec3::new(pw - 24.0 * s, 0.45, ph - 24.0 * s), THEME.world.hive_backplate);

    // Крыша-козырёк улья + золотистые потёки мёда
    mb.push_box(Vec3::new(0.0, 1.45, -ph - 5.0 * s), Vec3::new(pw + 28.0 * s, 1.4, 22.0 * s), THEME.world.hive_roof);
    for drip_x in [-155.0_f32, -105.0, -55.0, -5.0, 45.0, 95.0, 145.0] {
        let len = 14.0 + (((drip_x.abs() as i32) & 3) as f32) * 3.0;
        mb.push_box(
            Vec3::new(drip_x * s, 1.55, -ph + (len * 0.4) * s),
            Vec3::new(12.0 * s, 0.4, len * s),
            Color::srgb_u8(0xFE, 0xF0, 0x8A),
        );
    }

    mb.build()
}

fn build_hex_cell_mesh(fill: Color, border: Color, border_thick: f32) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    let r = WORLD_HIVE_HEX_R * s * 0.94;
    let inner = (r - border_thick * s).max(0.2);

    // Заполненный 6-угольник
    let c = Vec3::new(0.0, 0.04, 0.0);
    for i in 0..6usize {
        let a0 = (i as f32) * std::f32::consts::TAU / 6.0 + std::f32::consts::FRAC_PI_6;
        let a1 = ((i + 1) as f32) * std::f32::consts::TAU / 6.0 + std::f32::consts::FRAC_PI_6;
        mb.push_tri_oriented(
            c,
            Vec3::new(a1.cos() * inner, 0.04, a1.sin() * inner),
            Vec3::new(a0.cos() * inner, 0.04, a0.sin() * inner),
            Vec3::Y,
            fill,
        );
    }
    mb.push_ring_band(Vec3::new(0.0, 0.07, 0.0), inner, r, 0.06, 6, border);
    mb.build()
}

/// Строит 3D-меш полевого моба (`drawMobBodyStatic` L1833–2002 — все 9 видов).
pub fn build_mob_mesh(kind: MobKind, fill_body: Color) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD * 1.18;
    let dark = darken(fill_body, 0.72);

    match kind {
        MobKind::Spider => {
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 12.0 * s, -5.0 * s), Vec3::new(11.5 * s, 9.0 * s, 11.5 * s), 0.0, 0.0, 0.0, 3, 10, fill_body);
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 11.0 * s, 5.0 * s), Vec3::new(13.5 * s, 10.5 * s, 13.5 * s), 0.0, 0.0, 0.0, 3, 12, fill_body);
            // Красные песочные часы на брюшке
            mb.push_box(Vec3::new(0.0, 21.5 * s, 5.0 * s), Vec3::new(6.0 * s, 1.8 * s, 7.0 * s), Color::srgb_u8(0xEF, 0x44, 0x44));
            // 8 лапок паука
            for leg in [-1.5_f32, -0.5, 0.5, 1.5] {
                for side in [-1.0_f32, 1.0] {
                    mb.push_box(Vec3::new(side * 15.0 * s, 9.0 * s, leg * 5.0 * s), Vec3::new(14.0 * s, 3.2 * s, 3.2 * s), dark);
                }
            }
            // Глаза и белые клыки
            mb.push_oriented_ellipsoid(Vec3::new(-4.5 * s, 14.0 * s, 12.5 * s), Vec3::splat(2.3 * s), 0.0, 0.0, 0.0, 2, 6, THEME.characters.mob_eye_dark);
            mb.push_oriented_ellipsoid(Vec3::new(4.5 * s, 14.0 * s, 12.5 * s), Vec3::splat(2.3 * s), 0.0, 0.0, 0.0, 2, 6, THEME.characters.mob_eye_dark);
            mb.push_tapered_cylinder(Vec2::new(-3.2 * s, 15.5 * s), 4.0 * s, 10.0 * s, 1.8 * s, 0.3 * s, 5, Color::srgb_u8(0xF8, 0xFA, 0xFC), true);
            mb.push_tapered_cylinder(Vec2::new(3.2 * s, 15.5 * s), 4.0 * s, 10.0 * s, 1.8 * s, 0.3 * s, 5, Color::srgb_u8(0xF8, 0xFA, 0xFC), true);
        }
        MobKind::Mantis => {
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 12.0 * s, -2.0 * s), Vec3::new(13.0 * s, 10.0 * s, 12.0 * s), 0.0, 0.0, 0.0, 3, 10, fill_body);
            mb.push_box(Vec3::new(0.0, 20.0 * s, 8.0 * s), Vec3::new(15.0 * s, 13.0 * s, 12.0 * s), fill_body);
            for side in [-1.0_f32, 1.0] {
                mb.push_box(Vec3::new(side * 12.0 * s, 11.0 * s, 4.0 * s), Vec3::new(10.0 * s, 3.6 * s, 4.0 * s), Color::srgb_u8(0x15, 0x80, 0x3D));
                mb.push_oriented_ellipsoid(Vec3::new(side * 6.0 * s, 23.0 * s, 13.0 * s), Vec3::splat(3.2 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xFE, 0xF0, 0x8A));
            }
        }
        _ => {
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 11.5 * s, 0.0), Vec3::new(16.5 * s, 11.5 * s, 14.0 * s), 0.0, 0.0, 0.0, 3, 12, fill_body);
            if matches!(
                kind,
                MobKind::Ladybug | MobKind::RhinoBeetle | MobKind::Scorpion | MobKind::Ant | MobKind::MiniCrab
            ) {
                for side in [-1.0_f32, 1.0] {
                    for oz in [-6.0 * s, 0.0, 6.0 * s] {
                        mb.push_box(Vec3::new(side * 16.5 * s, 6.0 * s, oz), Vec3::new(8.0 * s, 2.8 * s, 2.8 * s), INK_DARK);
                    }
                }
            }
            match kind {
                MobKind::Ladybug => {
                    mb.push_box(Vec3::new(0.0, 22.8 * s, 0.0), Vec3::new(2.0 * s, 1.2 * s, 24.0 * s), INK_DARK);
                    mb.push_oriented_ellipsoid(Vec3::new(0.0, 13.0 * s, 11.0 * s), Vec3::new(9.0 * s, 6.5 * s, 5.5 * s), 0.0, 0.0, 0.0, 2, 8, Color::srgb_u8(0x1E, 0x29, 0x3B));
                    for (sx, sz) in [(-6.5 * s, -2.0 * s), (6.5 * s, -2.0 * s), (-4.5 * s, 6.0 * s), (4.5 * s, 6.0 * s)] {
                        mb.push_oriented_ellipsoid(Vec3::new(sx, 21.8 * s, sz), Vec3::splat(2.6 * s), 0.0, 0.0, 0.0, 2, 6, THEME.characters.mob_ladybug_spot);
                    }
                }
                MobKind::RhinoBeetle => {
                    mb.push_tapered_cylinder(Vec2::new(0.0, 12.0 * s), 12.0 * s, 28.0 * s, 4.2 * s, 0.5 * s, 6, THEME.characters.mob_rhino_horn, true);
                }
                MobKind::Scorpion => {
                    mb.push_oriented_ellipsoid(Vec3::new(-17.0 * s, 10.0 * s, 7.0 * s), Vec3::splat(4.8 * s), 0.0, 0.0, 0.0, 2, 6, fill_body);
                    mb.push_oriented_ellipsoid(Vec3::new(17.0 * s, 10.0 * s, 7.0 * s), Vec3::splat(4.8 * s), 0.0, 0.0, 0.0, 2, 6, fill_body);
                    // Поднятый хвост-жало
                    mb.push_box(Vec3::new(0.0, 20.0 * s, -12.0 * s), Vec3::new(5.0 * s, 14.0 * s, 5.0 * s), fill_body);
                    mb.push_oriented_ellipsoid(Vec3::new(0.0, 28.0 * s, -6.0 * s), Vec3::splat(5.0 * s), 0.0, 0.0, 0.0, 2, 8, THEME.characters.mob_scorpion_stinger);
                }
                MobKind::Werewolf => {
                    mb.push_tapered_cylinder(Vec2::new(-11.0 * s, -4.0 * s), 16.0 * s, 30.0 * s, 4.2 * s, 0.4 * s, 5, fill_body, true);
                    mb.push_tapered_cylinder(Vec2::new(11.0 * s, -4.0 * s), 16.0 * s, 30.0 * s, 4.2 * s, 0.4 * s, 5, fill_body, true);
                    mb.push_oriented_ellipsoid(Vec3::new(0.0, 10.0 * s, 12.0 * s), Vec3::new(7.5 * s, 5.5 * s, 5.5 * s), 0.0, 0.0, 0.0, 2, 8, Color::srgb_u8(0xCB, 0xD5, 0xE1));
                }
                MobKind::Ant => {
                    mb.push_oriented_ellipsoid(Vec3::new(0.0, 13.0 * s, 13.0 * s), Vec3::splat(6.8 * s), 0.0, 0.0, 0.0, 2, 8, fill_body);
                    mb.push_tapered_cylinder(Vec2::new(-6.0 * s, 18.0 * s), 8.0 * s, 16.0 * s, 2.5 * s, 0.3 * s, 5, THEME.characters.mob_ant_mandible, true);
                    mb.push_tapered_cylinder(Vec2::new(6.0 * s, 18.0 * s), 8.0 * s, 16.0 * s, 2.5 * s, 0.3 * s, 5, THEME.characters.mob_ant_mandible, true);
                }
                MobKind::CaveMonster => {
                    mb.push_tapered_cylinder(Vec2::new(-6.0 * s, 0.0), 17.0 * s, 33.0 * s, 4.5 * s, 0.5 * s, 5, THEME.characters.mob_cave_crystal, true);
                    mb.push_tapered_cylinder(Vec2::new(6.0 * s, 0.0), 17.0 * s, 35.0 * s, 4.8 * s, 0.5 * s, 5, THEME.characters.mob_cave_crystal, true);
                }
                MobKind::MiniCrab => {
                    mb.push_oriented_ellipsoid(Vec3::new(-19.5 * s, 11.0 * s, 6.0 * s), Vec3::splat(6.8 * s), 0.0, 0.0, 0.0, 2, 8, THEME.characters.mob_crab_claw);
                    mb.push_oriented_ellipsoid(Vec3::new(19.5 * s, 11.0 * s, 6.0 * s), Vec3::splat(6.8 * s), 0.0, 0.0, 0.0, 2, 8, THEME.characters.mob_crab_claw);
                }
                _ => {}
            }
            let eye_c = if matches!(kind, MobKind::Werewolf | MobKind::CaveMonster | MobKind::Scorpion) {
                THEME.characters.mob_eye_dark
            } else {
                THEME.characters.mob_eye_light
            };
            mb.push_oriented_ellipsoid(Vec3::new(-5.0 * s, 15.0 * s, 13.5 * s), Vec3::splat(2.5 * s), 0.0, 0.0, 0.0, 2, 6, eye_c);
            mb.push_oriented_ellipsoid(Vec3::new(5.0 * s, 15.0 * s, 13.5 * s), Vec3::splat(2.5 * s), 0.0, 0.0, 0.0, 2, 6, eye_c);
        }
    }

    mb.build()
}

/// Строит 3D-меш босса (все 7 `BossKind` + Phase 2 цветовые акценты + hit_flash).
pub fn build_boss_mesh(catalog: &GameCatalog, kind: BossKind, phase: u8, hit_flash: bool) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD * 1.16;
    let def = catalog.boss_by_id.get(&kind);
    let body_raw = def
        .map(|b| parse_theme_color_or(&b.body_color, THEME.ui.amber_warm))
        .unwrap_or(THEME.ui.amber_warm);
    let accent = def
        .map(|b| parse_theme_color_or(&b.accent_color, THEME.ui.gold))
        .unwrap_or(THEME.ui.gold);
    let body_fill = if hit_flash {
        THEME.characters.boss_hit_flash
    } else {
        body_raw
    };

    match kind {
        BossKind::KingBeetle => {
            mb.push_box(Vec3::new(0.0, 12.0 * s, -18.0 * s), Vec3::new(62.0 * s, 6.0 * s, 34.0 * s), Color::srgb_u8(0xDC, 0x26, 0x26));
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 22.0 * s, 0.0), Vec3::new(37.0 * s, 26.0 * s, 33.0 * s), 0.0, 0.0, 0.0, 4, 14, body_fill);
            mb.push_box(Vec3::new(0.0, 47.0 * s, 0.0), Vec3::new(5.0 * s, 4.0 * s, 52.0 * s), THEME.characters.king_beetle_stripe);
            // Золотые рога оленя + корона
            for sx in [-18.0 * s, 18.0 * s] {
                mb.push_tapered_cylinder(Vec2::new(sx, 14.0 * s), 34.0 * s, 64.0 * s, 6.0 * s, 1.0 * s, 6, THEME.characters.king_beetle_gold, true);
            }
            mb.push_tapered_cylinder(Vec2::ZERO, 44.0 * s, 56.0 * s, 15.0 * s, 17.0 * s, 6, THEME.characters.king_beetle_gold, true);
            mb.push_oriented_ellipsoid(Vec3::new(-12.0 * s, 28.0 * s, 31.0 * s), Vec3::splat(3.8 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xFE, 0xF0, 0x8A));
            mb.push_oriented_ellipsoid(Vec3::new(12.0 * s, 28.0 * s, 31.0 * s), Vec3::splat(3.8 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xFE, 0xF0, 0x8A));
        }
        BossKind::StumpSnail => {
            mb.push_box(Vec3::new(0.0, 12.0 * s, 0.0), Vec3::new(78.0 * s, 22.0 * s, 38.0 * s), body_fill);
            mb.push_oriented_ellipsoid(Vec3::new(-6.0 * s, 36.0 * s, -4.0 * s), Vec3::splat(30.0 * s), 0.0, 0.0, 0.0, 4, 14, THEME.characters.snail_shell);
            mb.push_ring_band(Vec3::new(-6.0 * s, 36.0 * s, 26.5 * s), 12.0 * s, 19.0 * s, 4.0 * s, 16, THEME.characters.snail_shell_spiral);
            mb.push_box(Vec3::new(24.0 * s, 28.0 * s, 8.0 * s), Vec3::new(20.0 * s, 24.0 * s, 20.0 * s), body_fill);
            for sx in [20.0 * s, 30.0 * s] {
                mb.push_box(Vec3::new(sx, 43.0 * s, 10.0 * s), Vec3::new(3.5 * s, 12.0 * s, 3.5 * s), INK_DARK);
                mb.push_oriented_ellipsoid(Vec3::new(sx, 50.0 * s, 10.0 * s), Vec3::splat(3.8 * s), 0.0, 0.0, 0.0, 2, 6, Color::WHITE);
            }
        }
        BossKind::CommandoChick | BossKind::MondoChick => {
            let sz = if kind == BossKind::MondoChick { 1.24 } else { 0.98 };
            let c = s * sz;
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 24.0 * c, 0.0), Vec3::new(30.0 * c, 27.0 * c, 26.0 * c), 0.0, 0.0, 0.0, 4, 14, body_fill);
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 51.0 * c, 0.0), Vec3::splat(22.5 * c), 0.0, 0.0, 0.0, 4, 14, body_fill);
            mb.push_oriented_ellipsoid(Vec3::new(-29.0 * c, 24.0 * c, 0.0), Vec3::new(9.5 * c, 15.0 * c, 10.0 * c), 0.0, 0.0, 0.35, 3, 10, accent);
            mb.push_oriented_ellipsoid(Vec3::new(29.0 * c, 24.0 * c, 0.0), Vec3::new(9.5 * c, 15.0 * c, 10.0 * c), 0.0, 0.0, -0.35, 3, 10, accent);
            if kind == BossKind::CommandoChick {
                mb.push_oriented_ellipsoid(Vec3::new(0.0, 62.0 * c, 0.0), Vec3::new(23.5 * c, 14.0 * c, 23.5 * c), 0.0, 0.0, 0.0, 3, 12, THEME.characters.chick_helmet);
            } else {
                mb.push_tapered_cylinder(Vec2::ZERO, 68.0 * c, 82.0 * c, 15.0 * c, 17.0 * c, 6, THEME.characters.mondo_crown, true);
            }
            mb.push_tapered_cylinder(Vec2::new(0.0, 23.0 * c), 44.0 * c, 51.0 * c, 7.0 * c, 1.0 * s, 4, THEME.characters.chick_beak, true);
            mb.push_oriented_ellipsoid(Vec3::new(-8.8 * c, 54.0 * c, 20.0 * c), Vec3::splat(3.4 * c), 0.0, 0.0, 0.0, 2, 6, INK_DARK);
            mb.push_oriented_ellipsoid(Vec3::new(8.8 * c, 54.0 * c, 20.0 * c), Vec3::splat(3.4 * c), 0.0, 0.0, 0.0, 2, 6, INK_DARK);
        }
        BossKind::CoconutCrab => {
            for side in [-1.0_f32, 1.0] {
                for oz in [-12.0 * s, 8.0 * s] {
                    mb.push_box(Vec3::new(side * 38.0 * s, 10.0 * s, oz), Vec3::new(22.0 * s, 6.0 * s, 6.0 * s), body_fill);
                }
            }
            mb.push_oriented_ellipsoid(Vec3::new(-41.0 * s, 26.0 * s, 14.0 * s), Vec3::splat(15.5 * s), 0.0, 0.0, 0.0, 3, 10, body_fill);
            mb.push_oriented_ellipsoid(Vec3::new(41.0 * s, 26.0 * s, 14.0 * s), Vec3::splat(15.5 * s), 0.0, 0.0, 0.0, 3, 10, body_fill);
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 26.0 * s, 0.0), Vec3::new(36.0 * s, 28.0 * s, 32.0 * s), 0.0, 0.0, 0.0, 4, 14, THEME.characters.coconut_shell);
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 18.0 * s, 18.0 * s), Vec3::new(24.0 * s, 14.0 * s, 14.0 * s), 0.0, 0.0, 0.0, 3, 10, THEME.characters.coconut_meat);
            mb.push_oriented_ellipsoid(Vec3::new(-10.5 * s, 28.0 * s, 30.0 * s), Vec3::splat(4.0 * s), 0.0, 0.0, 0.0, 2, 6, THEME.characters.mob_eye_dark);
            mb.push_oriented_ellipsoid(Vec3::new(10.5 * s, 28.0 * s, 30.0 * s), Vec3::splat(4.0 * s), 0.0, 0.0, 0.0, 2, 6, THEME.characters.mob_eye_dark);
        }
        BossKind::ViciousBee => {
            mb.push_oriented_ellipsoid(Vec3::new(-14.0 * s, 40.0 * s, -16.0 * s), Vec3::new(21.0 * s, 2.5 * s, 12.0 * s), 0.0, -0.35, 0.25, 2, 10, Color::srgba(244.0 / 255.0, 63.0 / 255.0, 94.0 / 255.0, 0.65));
            mb.push_oriented_ellipsoid(Vec3::new(-14.0 * s, 40.0 * s, 16.0 * s), Vec3::new(21.0 * s, 2.5 * s, 12.0 * s), 0.0, 0.35, 0.25, 2, 10, Color::srgba(244.0 / 255.0, 63.0 / 255.0, 94.0 / 255.0, 0.65));
            mb.push_box(Vec3::new(0.0, 24.0 * s, 0.0), Vec3::new(62.0 * s, 38.0 * s, 38.0 * s), body_fill);
            mb.push_box(Vec3::new(-14.0 * s, 24.0 * s, 0.0), Vec3::new(9.0 * s, 38.5 * s, 38.5 * s), accent);
            mb.push_box(Vec3::new(4.0 * s, 24.0 * s, 0.0), Vec3::new(9.0 * s, 38.5 * s, 38.5 * s), accent);
            mb.push_tapered_cylinder(Vec2::new(-39.0 * s, 0.0), 20.0 * s, 28.0 * s, 6.0 * s, 0.5 * s, 5, THEME.characters.vicious_spike, true);
            mb.push_oriented_ellipsoid(Vec3::new(31.5 * s, 28.0 * s, -8.0 * s), Vec3::splat(4.0 * s), 0.0, 0.0, 0.0, 2, 6, THEME.characters.mob_eye_dark);
            mb.push_oriented_ellipsoid(Vec3::new(31.5 * s, 28.0 * s, 8.0 * s), Vec3::splat(4.0 * s), 0.0, 0.0, 0.0, 2, 6, THEME.characters.mob_eye_dark);
        }
        BossKind::TunnelGolem => {
            // Каменная арка туннеля сзади
            mb.push_box(Vec3::new(-58.0 * s, 26.0 * s, -28.0 * s), Vec3::new(16.0 * s, 52.0 * s, 24.0 * s), THEME.characters.tunnel_arch);
            mb.push_box(Vec3::new(58.0 * s, 26.0 * s, -28.0 * s), Vec3::new(16.0 * s, 52.0 * s, 24.0 * s), THEME.characters.tunnel_arch);
            mb.push_box(Vec3::new(0.0, 56.0 * s, -28.0 * s), Vec3::new(132.0 * s, 18.0 * s, 24.0 * s), THEME.characters.tunnel_arch);

            let shard_col = if phase == 2 {
                Color::srgb_u8(0xF4, 0x3F, 0x5E)
            } else {
                Color::srgb_u8(0x38, 0xBD, 0xF8)
            };
            let core_col = if phase == 2 {
                Color::srgb_u8(0xFB, 0x71, 0x85)
            } else {
                Color::srgb_u8(0x7D, 0xD3, 0xFC)
            };
            // Плавающие кристаллы на плечах
            for side in [-1.0_f32, 1.0] {
                mb.push_tapered_cylinder(Vec2::new(side * 36.0 * s, 0.0), 32.0 * s, 68.0 * s, 9.0 * s, 0.6 * s, 4, shard_col, true);
                mb.push_box(Vec3::new(side * 33.0 * s, 16.0 * s, 6.0 * s), Vec3::new(16.0 * s, 30.0 * s, 16.0 * s), Color::srgb_u8(0x1E, 0x29, 0x3B));
            }
            // Массивный торс + руническое ядро + шлем
            mb.push_box(Vec3::new(0.0, 26.0 * s, 0.0), Vec3::new(58.0 * s, 48.0 * s, 32.0 * s), body_fill);
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 24.0 * s, 16.5 * s), Vec3::splat(11.0 * s), 0.0, 0.0, 0.0, 3, 10, Color::srgb_u8(0x0F, 0x17, 0x2A));
            mb.push_oriented_ellipsoid(Vec3::new(0.0, 24.0 * s, 18.0 * s), Vec3::splat(6.2 * s), 0.0, 0.0, 0.0, 2, 8, core_col);
            mb.push_box(Vec3::new(0.0, 62.0 * s, 0.0), Vec3::new(42.0 * s, 28.0 * s, 28.0 * s), body_fill);
            mb.push_box(Vec3::new(0.0, 62.0 * s, 14.2 * s), Vec3::new(28.0 * s, 8.5 * s, 2.5 * s), Color::srgb_u8(0x0F, 0x17, 0x2A));
            mb.push_oriented_ellipsoid(Vec3::new(-7.0 * s, 62.0 * s, 15.6 * s), Vec3::splat(3.0 * s), 0.0, 0.0, 0.0, 2, 6, shard_col);
            mb.push_oriented_ellipsoid(Vec3::new(7.0 * s, 62.0 * s, 15.6 * s), Vec3::splat(3.0 * s), 0.0, 0.0, 0.0, 2, 6, shard_col);
        }
    }

    mb.build()
}

/// Строит 3D-меш Robo-моба (`drawRoboMobs` L2347–2444).
pub fn build_robo_mob_mesh(catalog: &GameCatalog, kind: RoboMobKind, hit_flash: bool) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD * 1.16;
    let def = catalog.robo.robo_mobs.get(&kind);
    let body_raw = def
        .map(|d| parse_theme_color_or(&d.body_color, THEME.ui.sky))
        .unwrap_or(THEME.ui.sky);
    let accent = def
        .map(|d| parse_theme_color_or(&d.accent_color, Color::srgb_u8(0x22, 0xD3, 0xEE)))
        .unwrap_or(Color::srgb_u8(0x22, 0xD3, 0xEE));
    let body_fill = if hit_flash {
        THEME.characters.mob_hit_flash
    } else {
        body_raw
    };

    if matches!(kind, RoboMobKind::Cogmower | RoboMobKind::GoldenCogmower) {
        mb.push_tapered_cylinder(Vec2::ZERO, 4.0 * s, 14.0 * s, 15.2 * s, 15.2 * s, 16, body_fill, true);
        mb.push_tapered_cylinder(Vec2::ZERO, 14.0 * s, 17.0 * s, 6.8 * s, 6.8 * s, 12, accent, true);
        for t in 0..8usize {
            let a = (t as f32) * std::f32::consts::TAU / 8.0;
            mb.push_box(Vec3::new(a.cos() * 17.0 * s, 9.0 * s, a.sin() * 17.0 * s), Vec3::new(6.8 * s, 7.0 * s, 6.8 * s), accent);
        }
    } else {
        let sc = if kind == RoboMobKind::MegaMechsquito { 1.28 * s } else { s };
        mb.push_box(Vec3::new(0.0, 18.0 * sc, 0.0), Vec3::new(30.0 * sc, 20.0 * sc, 22.0 * sc), body_fill);
        mb.push_box(Vec3::new(0.0, 20.0 * sc, 11.2 * sc), Vec3::new(20.0 * sc, 6.2 * sc, 2.4 * sc), Color::srgb_u8(0x0F, 0x17, 0x2A));
        mb.push_oriented_ellipsoid(Vec3::new(-4.5 * sc, 20.0 * sc, 12.6 * sc), Vec3::splat(2.1 * sc), 0.0, 0.0, 0.0, 2, 6, accent);
        mb.push_oriented_ellipsoid(Vec3::new(4.5 * sc, 20.0 * sc, 12.6 * sc), Vec3::splat(2.1 * sc), 0.0, 0.0, 0.0, 2, 6, accent);
        mb.push_oriented_ellipsoid(Vec3::new(-14.0 * sc, 28.0 * sc, -4.0 * sc), Vec3::new(11.0 * sc, 2.0 * sc, 5.5 * sc), 0.0, -0.35, 0.25, 2, 8, Color::srgba(56.0 / 255.0, 189.0 / 255.0, 248.0 / 255.0, 0.72));
        mb.push_oriented_ellipsoid(Vec3::new(14.0 * sc, 28.0 * sc, -4.0 * sc), Vec3::new(11.0 * sc, 2.0 * sc, 5.5 * sc), 0.0, 0.35, -0.25, 2, 8, Color::srgba(56.0 / 255.0, 189.0 / 255.0, 248.0 / 255.0, 0.72));
        mb.push_tapered_cylinder(Vec2::new(0.0, -14.0 * sc), 12.0 * sc, 18.0 * sc, 3.2 * sc, 0.5 * sc, 5, accent, true);
    }

    mb.build()
}

/// Строит 3D-меш муравья из Ant Challenge (`drawAntChallengeMobs` L2446–2542).
pub fn build_ant_mob_mesh(catalog: &GameCatalog, kind: AntMobVariantKind, hit_flash: bool) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let is_giant = kind == AntMobVariantKind::GiantAnt;
    let is_flying = kind == AntMobVariantKind::FlyingAnt;
    let scale = if is_giant {
        1.44 * 1.08
    } else if kind == AntMobVariantKind::ArmyAnt {
        1.18 * 1.08
    } else {
        1.04 * 1.08
    };
    let s = SIM_TO_WORLD * scale;

    let def = catalog.ant_mob_by_kind.get(&kind);
    let fill = if hit_flash {
        THEME.characters.mob_hit_flash
    } else {
        def.map(|d| parse_theme_color_or(&d.body_color, THEME.ui.danger))
            .unwrap_or(THEME.ui.danger)
    };
    let accent = if hit_flash {
        THEME.characters.mob_hit_flash
    } else {
        def.map(|d| parse_theme_color_or(&d.accent_color, THEME.ui.amber))
            .unwrap_or(THEME.ui.amber)
    };

    // Ножки (6 штук)
    for l in [-1.0_f32, 0.0, 1.0] {
        for side in [-1.0_f32, 1.0] {
            mb.push_box(Vec3::new(side * 10.5 * s, 5.5 * s, l * 6.0 * s), Vec3::new(10.0 * s, 2.8 * s, 2.8 * s), INK_DARK);
        }
    }
    if is_flying {
        mb.push_oriented_ellipsoid(Vec3::new(-12.0 * s, 20.0 * s, -2.0 * s), Vec3::new(10.0 * s, 2.0 * s, 4.8 * s), 0.0, -0.35, 0.25, 2, 8, Color::srgba(224.0 / 255.0, 242.0 / 255.0, 254.0 / 255.0, 0.85));
        mb.push_oriented_ellipsoid(Vec3::new(12.0 * s, 20.0 * s, -2.0 * s), Vec3::new(10.0 * s, 2.0 * s, 4.8 * s), 0.0, 0.35, -0.25, 2, 8, Color::srgba(224.0 / 255.0, 242.0 / 255.0, 254.0 / 255.0, 0.85));
    }

    // Брюшко, грудь, голова и усики
    mb.push_oriented_ellipsoid(Vec3::new(0.0, 11.0 * s, -9.0 * s), Vec3::new(9.2 * s, 8.8 * s, 10.2 * s), 0.0, 0.0, 0.0, 3, 10, fill);
    mb.push_box(Vec3::new(0.0, 12.5 * s, -9.0 * s), Vec3::new(13.5 * s, 4.5 * s, 4.5 * s), accent);
    mb.push_oriented_ellipsoid(Vec3::new(0.0, 13.0 * s, 0.5 * s), Vec3::splat(7.0 * s), 0.0, 0.0, 0.0, 2, 8, fill);
    mb.push_oriented_ellipsoid(Vec3::new(0.0, 15.0 * s, 10.5 * s), Vec3::new(7.8 * s, 7.0 * s, 7.0 * s), 0.0, 0.0, 0.0, 3, 10, fill);
    mb.push_tapered_cylinder(Vec2::new(-5.0 * s, 14.0 * s), 19.0 * s, 27.0 * s, 2.0 * s, 0.4 * s, 5, accent, true);
    mb.push_tapered_cylinder(Vec2::new(5.0 * s, 14.0 * s), 19.0 * s, 27.0 * s, 2.0 * s, 0.4 * s, 5, accent, true);
    mb.push_oriented_ellipsoid(Vec3::new(-2.8 * s, 17.0 * s, 16.5 * s), Vec3::splat(2.0 * s), 0.0, 0.0, 0.0, 2, 6, THEME.effects.token_bg);
    mb.push_oriented_ellipsoid(Vec3::new(2.8 * s, 17.0 * s, 16.5 * s), Vec3::splat(2.0 * s), 0.0, 0.0, 0.0, 2, 6, THEME.effects.token_bg);

    mb.build()
}

fn build_disc_mesh(radius: f32, y: f32, segs: usize, color: Color) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = segs.max(8);
    let c = Vec3::new(0.0, y, 0.0);
    for i in 0..s {
        let a0 = (i as f32) * std::f32::consts::TAU / (s as f32);
        let a1 = ((i + 1) as f32) * std::f32::consts::TAU / (s as f32);
        mb.push_tri_oriented(
            c,
            Vec3::new(a1.cos() * radius, y, a1.sin() * radius),
            Vec3::new(a0.cos() * radius, y, a0.sin() * radius),
            Vec3::Y,
            color,
        );
    }
    mb.build()
}

fn build_ring_mesh(inner_r: f32, outer_r: f32, y: f32, segs: usize, color: Color) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    mb.push_ring_band(Vec3::new(0.0, y, 0.0), inner_r, outer_r, 0.03, segs, color);
    mb.build()
}

#[derive(Resource, Default)]
struct CharactersAssetCache {
    initialized: bool,
    player_chassis_cache: HashMap<(Option<MaskId>, Option<BootsId>, Option<BeltId>, Option<GuardId>), Handle<Mesh>>,
    backpack_cache: HashMap<BackpackId, Handle<Mesh>>,
    tool_cache: HashMap<ToolId, Handle<Mesh>>,
    bee_body_cache: HashMap<(BeeSpeciesId, bool), Handle<Mesh>>,
    hive_wall_cache: HashMap<usize, Handle<Mesh>>,
    hex_cell_cache: HashMap<(u32, u32, u8), Handle<Mesh>>,
    mob_cache: HashMap<(MobKind, u8), Handle<Mesh>>,
    boss_cache: HashMap<(BossKind, u8, bool), Handle<Mesh>>,
    robo_mob_cache: HashMap<(RoboMobKind, bool), Handle<Mesh>>,
    ant_mob_cache: HashMap<(AntMobVariantKind, bool), Handle<Mesh>>,
    unlit_mat_cache: HashMap<(u32, u8), Handle<StandardMaterial>>,
    mat_vtx_opaque: Handle<StandardMaterial>,
    mat_vtx_transparent: Handle<StandardMaterial>,
    mat_shadow: Handle<StandardMaterial>,
    mesh_bee_wings: Handle<Mesh>,
    mesh_shadow_disc: Handle<Mesh>,
    mesh_unit_box: Handle<Mesh>,
    mesh_unit_sphere: Handle<Mesh>,
    mesh_ring_unit: Handle<Mesh>,
    last_hive_cells_hash: Option<u64>,
}

impl CharactersAssetCache {
    fn ensure_shared(
        &mut self,
        meshes: &mut Assets<Mesh>,
        materials: &mut Assets<StandardMaterial>,
    ) {
        if self.initialized {
            return;
        }
        self.initialized = true;
        self.mat_vtx_opaque = materials.add(StandardMaterial {
            base_color: Color::WHITE,
            perceptual_roughness: 0.72,
            ..default()
        });
        self.mat_vtx_transparent = materials.add(StandardMaterial {
            base_color: Color::srgba(1.0, 1.0, 1.0, 0.78),
            alpha_mode: AlphaMode::Blend,
            unlit: true,
            ..default()
        });
        self.mat_shadow = materials.add(StandardMaterial {
            base_color: THEME.characters.shadow,
            alpha_mode: AlphaMode::Blend,
            unlit: true,
            ..default()
        });
        self.mesh_bee_wings = meshes.add(build_bee_wing_mesh());
        self.mesh_shadow_disc = meshes.add(build_disc_mesh(1.0, 0.02, 20, Color::WHITE));
        self.mesh_unit_box = meshes.add(Cuboid::new(1.0, 1.0, 1.0));
        self.mesh_unit_sphere = meshes.add(Sphere::new(1.0));
        self.mesh_ring_unit = meshes.add(build_ring_mesh(0.86, 1.0, 0.03, 24, Color::WHITE));
    }

    fn get_unlit_mat(
        &mut self,
        materials: &mut Assets<StandardMaterial>,
        color: Color,
        alpha: f32,
    ) -> Handle<StandardMaterial> {
        let rgba = Srgba::from(color).to_u8_array();
        let rgb_key = u32::from_be_bytes([rgba[0], rgba[1], rgba[2], 255]);
        let a_bucket = (alpha.clamp(0.0, 1.0) * 16.0).round() as u8;
        let qa = (a_bucket as f32) / 16.0;
        self.unlit_mat_cache
            .entry((rgb_key, a_bucket))
            .or_insert_with(|| {
                materials.add(StandardMaterial {
                    base_color: Color::srgba_u8(rgba[0], rgba[1], rgba[2], (qa * 255.0).round() as u8),
                    alpha_mode: if a_bucket < 16 {
                        AlphaMode::Blend
                    } else {
                        AlphaMode::Opaque
                    },
                    unlit: true,
                    ..default()
                })
            })
            .clone()
    }
}

fn color_u32(c: Color) -> u32 {
    u32::from_be_bytes(Srgba::from(c).to_u8_array())
}

#[derive(Component)]
struct PlayerRootMarker {
    last_chassis_key: (Option<MaskId>, Option<BootsId>, Option<BeltId>, Option<GuardId>),
    last_backpack_id: BackpackId,
    last_tool_id: ToolId,
}

#[derive(Component)]
struct PlayerChassisChildMarker;

#[derive(Component)]
struct PlayerBackpackChildMarker;

#[derive(Component)]
struct PlayerToolPivotMarker;

#[derive(Component)]
struct PlayerShadowChildMarker;

#[derive(Component)]
struct BeeRootMarker {
    uid: String,
    last_species: BeeSpeciesId,
    last_gifted: bool,
}

#[derive(Component)]
struct BeeBodyChildMarker;

#[derive(Component)]
struct BeeWingChildMarker;

#[derive(Component)]
struct BeePollenOrbChildMarker;

#[derive(Component)]
struct HiveStaticWallMarker {
    last_key: u64,
}

#[derive(Component)]
struct DynamicCharFxMarker;

#[derive(Component)]
struct HiveCellFxMarker;

#[derive(Component)]
struct CharLabelUiSlot(usize);

const MAX_CHAR_LABEL_SLOTS: usize = 160;

#[derive(Resource, Default)]
struct PendingCharLabels {
    items: Vec<(Vec3, String, Color, f32)>,
}

fn setup_char_labels_ui(mut commands: Commands) {
    for idx in 0..MAX_CHAR_LABEL_SLOTS {
        commands.spawn((
            CharLabelUiSlot(idx),
            Node {
                position_type: PositionType::Absolute,
                left: Val::Px(0.0),
                top: Val::Px(0.0),
                ..default()
            },
            Text::new(""),
            TextFont {
                font_size: FontSize::Px(11.5),
                ..default()
            },
            TextColor(THEME.ui.cream_text),
            Visibility::Hidden,
        ));
    }
}

fn ascii_safe_label(raw: &str) -> String {
    if raw.is_ascii() {
        return raw.to_string();
    }
    let mut out = String::with_capacity(raw.len());
    for ch in raw.chars() {
        let rep = match ch {
            'А' | 'а' => "a",
            'Б' | 'б' => "b",
            'В' | 'в' => "v",
            'Г' | 'г' => "g",
            'Д' | 'д' => "d",
            'Е' | 'е' | 'Ё' | 'ё' => "e",
            'Ж' | 'ж' => "zh",
            'З' | 'з' => "z",
            'И' | 'и' | 'Й' | 'й' => "i",
            'К' | 'к' => "k",
            'Л' | 'л' => "l",
            'М' | 'м' => "m",
            'Н' | 'н' => "n",
            'О' | 'о' => "o",
            'П' | 'п' => "p",
            'Р' | 'р' => "r",
            'С' | 'с' => "s",
            'Т' | 'т' => "t",
            'У' | 'у' => "u",
            'Ф' | 'ф' => "f",
            'Х' | 'х' => "h",
            'Ц' | 'ц' => "ts",
            'Ч' | 'ч' => "ch",
            'Ш' | 'ш' => "sh",
            'Щ' | 'щ' => "sch",
            'Ы' | 'ы' => "y",
            'Э' | 'э' => "e",
            'Ю' | 'ю' => "yu",
            'Я' | 'я' => "ya",
            'Ъ' | 'ъ' | 'Ь' | 'ь' => "",
            '·' => "-",
            c if c.is_ascii() => {
                out.push(c);
                continue;
            }
            _ => "",
        };
        out.push_str(rep);
    }
    out
}

/// Синхронизирует 3D-модель игрока, рюкзак с цветной пыльцой, броню, маску и анимированный инструмент.
fn sync_player_render_system(
    mut commands: Commands,
    sim: Res<SimEngineResource>,
    pending: Res<PendingRenderEvents>,
    mut cache: ResMut<CharactersAssetCache>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    mut root_q: Query<
        (Entity, &mut Transform, &mut PlayerRootMarker, &Children),
        (
            Without<PlayerChassisChildMarker>,
            Without<PlayerBackpackChildMarker>,
            Without<PlayerToolPivotMarker>,
            Without<PlayerShadowChildMarker>,
        ),
    >,
    mut chassis_q: Query<
        &mut Mesh3d,
        (
            With<PlayerChassisChildMarker>,
            Without<PlayerRootMarker>,
            Without<PlayerBackpackChildMarker>,
            Without<PlayerToolPivotMarker>,
            Without<PlayerShadowChildMarker>,
        ),
    >,
    mut bp_q: Query<
        (&mut Mesh3d, &mut Transform),
        (
            With<PlayerBackpackChildMarker>,
            Without<PlayerChassisChildMarker>,
            Without<PlayerToolPivotMarker>,
            Without<PlayerRootMarker>,
            Without<PlayerShadowChildMarker>,
        ),
    >,
    mut tool_q: Query<
        (&mut Mesh3d, &mut Transform),
        (
            With<PlayerToolPivotMarker>,
            Without<PlayerChassisChildMarker>,
            Without<PlayerBackpackChildMarker>,
            Without<PlayerRootMarker>,
            Without<PlayerShadowChildMarker>,
        ),
    >,
    mut shadow_q: Query<
        &mut Transform,
        (
            With<PlayerShadowChildMarker>,
            Without<PlayerRootMarker>,
            Without<PlayerChassisChildMarker>,
            Without<PlayerBackpackChildMarker>,
            Without<PlayerToolPivotMarker>,
        ),
    >,
) {
    cache.ensure_shared(&mut meshes, &mut materials);
    let w = sim.engine.world();
    let save = sim.engine.save();
    let cat = sim.engine.catalog();

    let walk_bob = if w.player_altitude > 1.0 {
        0.0
    } else if w.is_walking {
        w.run_cycle.sin().abs() * 5.0 * w.walk_speed_ratio
    } else {
        (w.elapsed_sec * 2.6).sin().abs() * 1.3
    };
    let jump_alt = w.player_altitude.max(0.0);
    let body_y = ((walk_bob + jump_alt) as f32) * SIM_TO_WORLD;
    let alt_shadow_scale = (1.0 - (jump_alt as f32) / 220.0).max(0.45);
    let alt_scale_boost = 1.0 + ((jump_alt as f32) / 480.0).min(0.22);
    let facing_x = if w.player_facing < 0 { -1.0_f32 } else { 1.0_f32 };

    let chassis_key = (save.mask_id, save.boots_id, save.belt_id, save.guard_id);
    let backpack_id = save.backpack_id;
    let tool_id = get_current_tool(cat, save).map(|t| t.id).unwrap_or(ToolId::Scoop);

    let chassis_mesh = cache
        .player_chassis_cache
        .entry(chassis_key)
        .or_insert_with(|| meshes.add(build_player_chassis_mesh(cat, save.mask_id, save.boots_id, save.belt_id, save.guard_id)))
        .clone();
    let bp_mesh = cache
        .backpack_cache
        .entry(backpack_id)
        .or_insert_with(|| meshes.add(build_backpack_shell_mesh(cat, backpack_id)))
        .clone();
    let tool_mesh = cache
        .tool_cache
        .entry(tool_id)
        .or_insert_with(|| meshes.add(build_equipped_tool_mesh(cat, tool_id)))
        .clone();

    let swing_prog = if w.swing_anim_timer > 0.0 {
        ((1.0 - w.swing_anim_timer / w.swing_anim_duration.max(0.05)) * std::f64::consts::PI).sin() as f32
    } else {
        0.0
    };
    let pack_scale = (1.0 + (pending.backpack_pulse as f32) * 0.12) * (THEME.scales.player as f32);
    let player_world = sim_to_world_xz(w.player_x, w.player_y, 0.0);

    if let Ok((_ent, mut root_tf, mut marker, children)) = root_q.single_mut() {
        root_tf.translation = player_world + Vec3::new(0.0, body_y, 0.0);
        root_tf.scale = Vec3::new(
            facing_x * (w.scale_x as f32) * alt_scale_boost,
            (w.scale_y as f32) * alt_scale_boost,
            alt_scale_boost,
        );

        let chassis_changed = marker.last_chassis_key != chassis_key;
        let bp_changed = marker.last_backpack_id != backpack_id;
        let tool_changed = marker.last_tool_id != tool_id;
        marker.last_chassis_key = chassis_key;
        marker.last_backpack_id = backpack_id;
        marker.last_tool_id = tool_id;

        for child in children.iter() {
            if chassis_changed {
                if let Ok(mut m) = chassis_q.get_mut(child) {
                    m.0 = chassis_mesh.clone();
                }
            }
            if let Ok((mut m, mut tf)) = bp_q.get_mut(child) {
                if bp_changed {
                    m.0 = bp_mesh.clone();
                }
                tf.scale = Vec3::splat(pack_scale);
            }
            if let Ok((mut m, mut tf)) = tool_q.get_mut(child) {
                if tool_changed {
                    m.0 = tool_mesh.clone();
                }
                let arm_swing = swing_prog * 1.32 - 0.48;
                tf.rotation = Quat::from_rotation_z(-arm_swing);
                if tool_id == ToolId::PetalWand {
                    tf.rotate_z((w.elapsed_sec as f32) * 0.15);
                }
            }
            if let Ok(mut stf) = shadow_q.get_mut(child) {
                stf.translation = Vec3::new(0.0, -body_y + 0.02, 0.0);
                stf.scale = Vec3::new(
                    (THEME.scales.player_shadow_rx as f32) * SIM_TO_WORLD * alt_shadow_scale,
                    1.0,
                    (THEME.scales.player_shadow_ry as f32) * SIM_TO_WORLD * alt_shadow_scale,
                );
            }
        }
    } else {
        commands
            .spawn((
                PlayerRootMarker {
                    last_chassis_key: chassis_key,
                    last_backpack_id: backpack_id,
                    last_tool_id: tool_id,
                },
                Transform::from_translation(player_world + Vec3::new(0.0, body_y, 0.0)),
                Visibility::Inherited,
            ))
            .with_children(|p| {
                p.spawn((
                    PlayerChassisChildMarker,
                    Mesh3d(chassis_mesh),
                    MeshMaterial3d(cache.mat_vtx_opaque.clone()),
                    Transform::default(),
                ));
                let bp_x = -14.0 * SIM_TO_WORLD * (THEME.scales.player as f32);
                let bp_y = 32.0 * SIM_TO_WORLD * (THEME.scales.player as f32);
                p.spawn((
                    PlayerBackpackChildMarker,
                    Mesh3d(bp_mesh),
                    MeshMaterial3d(cache.mat_vtx_opaque.clone()),
                    Transform::from_xyz(bp_x, bp_y, -0.1).with_scale(Vec3::splat(pack_scale)),
                ));
                let hand_x = 12.5 * SIM_TO_WORLD * (THEME.scales.player as f32);
                let hand_y = 26.0 * SIM_TO_WORLD * (THEME.scales.player as f32);
                p.spawn((
                    PlayerToolPivotMarker,
                    Mesh3d(tool_mesh),
                    MeshMaterial3d(cache.mat_vtx_opaque.clone()),
                    Transform::from_xyz(hand_x, hand_y, 0.25)
                        .with_rotation(Quat::from_rotation_z(0.48)),
                ));
                p.spawn((
                    PlayerShadowChildMarker,
                    Mesh3d(cache.mesh_shadow_disc.clone()),
                    MeshMaterial3d(cache.mat_shadow.clone()),
                    Transform::from_xyz(0.0, 0.02, 0.0).with_scale(Vec3::new(
                        (THEME.scales.player_shadow_rx as f32) * SIM_TO_WORLD,
                        1.0,
                        (THEME.scales.player_shadow_ry as f32) * SIM_TO_WORLD,
                    )),
                ));
            });
    }

    // Цветной индикатор заполнения рюкзака + бафф-ауры игрока
    let cap = get_backpack_capacity(cat, save, Some(&w.buffs), w.elapsed_sec).max(1.0);
    let fill_ratio = (save.pollen / cap).clamp(0.0, 1.0) as f32;
    if fill_ratio > 0.01 {
        let bp_def = get_backpack(cat, save.backpack_id).ok();
        let pack_h = match save.backpack_id {
            BackpackId::Pouch => 21.0,
            BackpackId::MegaJug | BackpackId::Compressor | BackpackId::EliteBarrel => 30.0,
            BackpackId::PortOHive | BackpackId::PorcelainPortOHive | BackpackId::CoconutCanister => 34.0,
            _ => 26.0,
        };
        let pack_w = match save.backpack_id {
            BackpackId::Pouch => 13.0,
            BackpackId::Jar => 16.0,
            BackpackId::Compressor | BackpackId::EliteBarrel => 20.0,
            BackpackId::PortOHive | BackpackId::PorcelainPortOHive | BackpackId::CoconutCanister => 23.0,
            _ => 17.0,
        };
        let _ = bp_def;
        let s = SIM_TO_WORLD * (THEME.scales.player as f32);
        let win_h = (pack_h - 11.0) * s;
        let filled_h = (win_h * fill_ratio).max(0.08);
        let bx = player_world.x + facing_x * (-14.0 - pack_w * 0.56) * s;
        let bz = player_world.z - 0.1;
        let by_base = body_y + 32.0 * s - win_h * 0.5;
        let total_c = w.backpack_pollen_colors.white + w.backpack_pollen_colors.blue + w.backpack_pollen_colors.red;
        if total_c > 0.01 {
            let mut cursor_y = by_base;
            for (amt, col) in [
                (w.backpack_pollen_colors.white, Color::WHITE),
                (w.backpack_pollen_colors.blue, Color::srgb_u8(0x38, 0xBD, 0xF8)),
                (w.backpack_pollen_colors.red, Color::srgb_u8(0xFB, 0x71, 0x85)),
            ] {
                let frac = (amt / total_c) as f32;
                let sh = filled_h * frac;
                if sh < 0.02 {
                    continue;
                }
                let mat = cache.get_unlit_mat(&mut materials, col, 1.0);
                commands.spawn((
                    DynamicCharFxMarker,
                    Mesh3d(cache.mesh_unit_box.clone()),
                    MeshMaterial3d(mat),
                    Transform::from_xyz(bx, cursor_y + sh * 0.5, bz)
                        .with_scale(Vec3::new(0.08, sh, 6.5 * s)),
                ));
                cursor_y += sh;
            }
        } else {
            let mat = cache.get_unlit_mat(&mut materials, THEME.ui.gold, 1.0);
            commands.spawn((
                DynamicCharFxMarker,
                Mesh3d(cache.mesh_unit_box.clone()),
                MeshMaterial3d(mat),
                Transform::from_xyz(bx, by_base + filled_h * 0.5, bz)
                    .with_scale(Vec3::new(0.08, filled_h, 6.5 * s)),
            ));
        }
    }

    let pollen_mark = get_active_buff_stacks(Some(&w.buffs), BuffId::PollenMark, w.elapsed_sec) > 0
        || get_active_buff_stacks(Some(&w.buffs), BuffId::Inspire, w.elapsed_sec) > 0;
    let honey_mark = get_active_buff_stacks(Some(&w.buffs), BuffId::HoneyMark, w.elapsed_sec) > 0;
    if pollen_mark && w.player_altitude < 20.0 {
        let mat = cache.get_unlit_mat(&mut materials, THEME.effects.pollen_mark_aura, 0.85);
        commands.spawn((
            DynamicCharFxMarker,
            Mesh3d(cache.mesh_ring_unit.clone()),
            MeshMaterial3d(mat),
            Transform::from_translation(player_world + Vec3::new(0.0, 0.06, 0.0))
                .with_scale(Vec3::splat(46.0 * SIM_TO_WORLD)),
        ));
    }
    if honey_mark && w.player_altitude < 20.0 {
        let mat = cache.get_unlit_mat(&mut materials, THEME.effects.honey_mark_aura, 0.85);
        commands.spawn((
            DynamicCharFxMarker,
            Mesh3d(cache.mesh_ring_unit.clone()),
            MeshMaterial3d(mat),
            Transform::from_translation(player_world + Vec3::new(0.0, 0.1, 0.0))
                .with_scale(Vec3::splat(38.0 * SIM_TO_WORLD)),
        ));
    }
}

/// Синхронизирует всех пчёл роя в 3D (корпус, крылья, переносимая пыльца, ауры, лучи сбора).
fn sync_bees_render_system(
    mut commands: Commands,
    sim: Res<SimEngineResource>,
    mut cache: ResMut<CharactersAssetCache>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    mut bees_q: Query<
        (Entity, &mut Transform, &mut BeeRootMarker, &Children),
        (
            Without<BeeBodyChildMarker>,
            Without<BeeWingChildMarker>,
            Without<BeePollenOrbChildMarker>,
        ),
    >,
    mut body_q: Query<
        &mut Mesh3d,
        (
            With<BeeBodyChildMarker>,
            Without<BeeRootMarker>,
            Without<BeeWingChildMarker>,
            Without<BeePollenOrbChildMarker>,
        ),
    >,
    mut wing_q: Query<
        &mut Transform,
        (
            With<BeeWingChildMarker>,
            Without<BeeRootMarker>,
            Without<BeeBodyChildMarker>,
            Without<BeePollenOrbChildMarker>,
        ),
    >,
    mut orb_q: Query<
        &mut Visibility,
        (
            With<BeePollenOrbChildMarker>,
            Without<BeeRootMarker>,
            Without<BeeBodyChildMarker>,
            Without<BeeWingChildMarker>,
        ),
    >,
) {
    cache.ensure_shared(&mut meshes, &mut materials);
    let w = sim.engine.world();
    let cat = sim.engine.catalog();
    let swarm = &sim.engine.swarm().bee_actors;

    let mut active_by_uid: HashMap<&str, &BeeActor> = HashMap::with_capacity(swarm.len());
    for b in swarm {
        active_by_uid.insert(b.uid.as_str(), b);
    }

    let mut existing_uids = HashSet::with_capacity(swarm.len());
    for (ent, mut root_tf, mut marker, children) in &mut bees_q {
        let Some(&bee) = active_by_uid.get(marker.uid.as_str()) else {
            commands.entity(ent).despawn();
            continue;
        };
        existing_uids.insert(bee.uid.clone());
        let Some(sp) = cat.bee_species.get(&bee.species_id) else {
            continue;
        };
        let is_royal = bee.species_id == BeeSpeciesId::Royal;
        let is_mythic = sp.rarity == RarityTier::Mythic;
        let base_scale = if is_royal || is_mythic {
            THEME.scales.bee_royal_or_mythic
        } else if matches!(bee.species_id, BeeSpeciesId::Bomber | BeeSpeciesId::Bumble) {
            THEME.scales.bee_bomber
        } else {
            THEME.scales.bee_base
        };
        let sc = (base_scale * if bee.gifted { THEME.scales.bee_gifted_mult } else { 1.0 }) as f32;
        let facing_x = if bee.vx >= -5.0 { 1.0_f32 } else { -1.0_f32 };
        let y_up = 0.72 + (bee.altitude as f32) * SIM_TO_WORLD;
        root_tf.translation = sim_to_world_xz(bee.x, bee.y, y_up);
        root_tf.scale = Vec3::new(facing_x * sc, sc, sc);

        let needs_mesh = marker.last_species != bee.species_id || marker.last_gifted != bee.gifted;
        marker.last_species = bee.species_id;
        marker.last_gifted = bee.gifted;

        let flap = (bee.wing_phase.sin() as f32) * 0.45;
        let carry_vis = if bee.convert_pollen_carry > 0.0 {
            Visibility::Inherited
        } else {
            Visibility::Hidden
        };
        for child in children.iter() {
            if needs_mesh {
                if let Ok(mut m) = body_q.get_mut(child) {
                    let mh = cache
                        .bee_body_cache
                        .entry((bee.species_id, bee.gifted))
                        .or_insert_with(|| meshes.add(build_bee_body_mesh(sp, bee.gifted)))
                        .clone();
                    m.0 = mh;
                }
            }
            if let Ok(mut wtf) = wing_q.get_mut(child) {
                wtf.rotation = Quat::from_rotation_x(flap);
            }
            if let Ok(mut ovis) = orb_q.get_mut(child) {
                *ovis = carry_vis;
            }
        }
    }

    for bee in swarm {
        let Some(sp) = cat.bee_species.get(&bee.species_id) else {
            continue;
        };
        let is_royal = bee.species_id == BeeSpeciesId::Royal;
        let is_mythic = sp.rarity == RarityTier::Mythic;
        let base_scale = if is_royal || is_mythic {
            THEME.scales.bee_royal_or_mythic
        } else if matches!(bee.species_id, BeeSpeciesId::Bomber | BeeSpeciesId::Bumble) {
            THEME.scales.bee_bomber
        } else {
            THEME.scales.bee_base
        };
        let sc = (base_scale * if bee.gifted { THEME.scales.bee_gifted_mult } else { 1.0 }) as f32;
        let y_up = 0.72 + (bee.altitude as f32) * SIM_TO_WORLD;

        if !existing_uids.contains(&bee.uid) {
            let mh = cache
                .bee_body_cache
                .entry((bee.species_id, bee.gifted))
                .or_insert_with(|| meshes.add(build_bee_body_mesh(sp, bee.gifted)))
                .clone();
            let orb_mat = cache.get_unlit_mat(&mut materials, Color::srgb_u8(0xFA, 0xCC, 0x15), 1.0);
            let facing_x = if bee.vx >= -5.0 { 1.0_f32 } else { -1.0_f32 };
            commands
                .spawn((
                    BeeRootMarker {
                        uid: bee.uid.clone(),
                        last_species: bee.species_id,
                        last_gifted: bee.gifted,
                    },
                    Transform::from_translation(sim_to_world_xz(bee.x, bee.y, y_up))
                        .with_scale(Vec3::new(facing_x * sc, sc, sc)),
                    Visibility::Inherited,
                ))
                .with_children(|p| {
                    p.spawn((
                        BeeBodyChildMarker,
                        Mesh3d(mh),
                        MeshMaterial3d(cache.mat_vtx_opaque.clone()),
                        Transform::default(),
                    ));
                    p.spawn((
                        BeeWingChildMarker,
                        Mesh3d(cache.mesh_bee_wings.clone()),
                        MeshMaterial3d(cache.mat_vtx_transparent.clone()),
                        Transform::from_xyz(-0.15, 0.56, 0.0),
                    ));
                    p.spawn((
                        BeePollenOrbChildMarker,
                        Mesh3d(cache.mesh_unit_sphere.clone()),
                        MeshMaterial3d(orb_mat),
                        Transform::from_xyz(0.1, -0.62, 0.0).with_scale(Vec3::splat(5.2 * SIM_TO_WORLD)),
                        if bee.convert_pollen_carry > 0.0 {
                            Visibility::Inherited
                        } else {
                            Visibility::Hidden
                        },
                    ));
                });
        }

        // Тень под пчелой + ауры (Gifted, Radioactive, Royal) + луч сбора пыльцы + шлейф рывка
        let shadow_scale = (1.0 - (bee.altitude as f32) / 84.0).max(0.45) * sc;
        commands.spawn((
            DynamicCharFxMarker,
            Mesh3d(cache.mesh_shadow_disc.clone()),
            MeshMaterial3d(cache.mat_shadow.clone()),
            Transform::from_translation(sim_to_world_xz(bee.x, bee.y + 12.0, 0.02))
                .with_scale(Vec3::new(13.0 * SIM_TO_WORLD * shadow_scale, 1.0, 5.2 * SIM_TO_WORLD * shadow_scale)),
        ));

        if bee.gifted {
            let pulse = (19.0 + (w.elapsed_sec * 5.0 + bee.wing_phase * 0.1).sin() * 2.5) * ((sc as f64) / 1.15);
            let mat = cache.get_unlit_mat(&mut materials, THEME.characters.bee_gifted_aura_stroke, 0.72);
            commands.spawn((
                DynamicCharFxMarker,
                Mesh3d(cache.mesh_ring_unit.clone()),
                MeshMaterial3d(mat),
                Transform::from_translation(sim_to_world_xz(bee.x, bee.y, y_up - 0.15))
                    .with_scale(Vec3::splat((pulse as f32) * SIM_TO_WORLD)),
            ));
        }
        if bee.radioactive {
            let rad_r = (17.0 + (w.elapsed_sec * 7.0 + bee.wing_phase * 0.1).sin() * 2.0) * ((sc as f64) / 1.15);
            let mat = cache.get_unlit_mat(&mut materials, THEME.effects.radioactive_stroke, 0.8);
            commands.spawn((
                DynamicCharFxMarker,
                Mesh3d(cache.mesh_ring_unit.clone()),
                MeshMaterial3d(mat),
                Transform::from_translation(sim_to_world_xz(bee.x, bee.y, y_up - 0.1))
                    .with_scale(Vec3::splat((rad_r as f32) * SIM_TO_WORLD)),
            ));
        }
        if is_royal {
            let mat = cache.get_unlit_mat(&mut materials, THEME.characters.bee_royal_aura, 0.55);
            commands.spawn((
                DynamicCharFxMarker,
                Mesh3d(cache.mesh_ring_unit.clone()),
                MeshMaterial3d(mat),
                Transform::from_translation(sim_to_world_xz(bee.x, bee.y, 0.04))
                    .with_scale(Vec3::splat(185.0 * SIM_TO_WORLD)),
            ));
        }
        if bee.state == BeeState::Harvesting {
            if let Some(target_key) = &bee.target_flower_key {
                if let Some(fl) = w.flowers.get(target_key) {
                    let a = sim_to_world_xz(bee.x, bee.y, y_up - 0.1);
                    let b = sim_to_world_xz(fl.x, fl.y, 0.3);
                    let mid = (a + b) * 0.5;
                    let len = a.distance(b).max(0.1);
                    let accent = parse_theme_color_or(&sp.accent_color, THEME.ui.gold);
                    let mat = cache.get_unlit_mat(&mut materials, accent, 0.9);
                    commands.spawn((
                        DynamicCharFxMarker,
                        Mesh3d(cache.mesh_unit_box.clone()),
                        MeshMaterial3d(mat),
                        Transform::from_translation(mid)
                            .looking_at(b, Vec3::Y)
                            .with_scale(Vec3::new(0.14, 0.14, len)),
                    ));
                }
            }
        }
        if bee.combat_dash_phase > 0.08 {
            let vm = bee.vx.hypot(bee.vy).max(1.0);
            let ux = bee.vx / vm;
            let uy = bee.vy / vm;
            let a = sim_to_world_xz(bee.x - ux * 10.0, bee.y - uy * 10.0, y_up);
            let b = sim_to_world_xz(bee.x - ux * 36.0, bee.y - uy * 36.0, y_up);
            let mid = (a + b) * 0.5;
            let len = a.distance(b).max(0.1);
            let accent = parse_theme_color_or(&sp.accent_color, THEME.ui.gold);
            let mat = cache.get_unlit_mat(&mut materials, accent, bee.combat_dash_phase.min(0.85) as f32);
            commands.spawn((
                DynamicCharFxMarker,
                Mesh3d(cache.mesh_unit_box.clone()),
                MeshMaterial3d(mat),
                Transform::from_translation(mid)
                    .looking_at(b, Vec3::Y)
                    .with_scale(Vec3::new(0.14, 0.14, len)),
            ));
        }
    }
}

/// Синхронизирует 3D-улей (`drawBssHive` L1414–1597): площадку конвертации, стену и до 100 сот с мини-пчёлами.
fn sync_hive_render_system(
    mut commands: Commands,
    sim: Res<SimEngineResource>,
    mut cache: ResMut<CharactersAssetCache>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    mut labels: ResMut<PendingCharLabels>,
    mut wall_q: Query<(&mut Mesh3d, &mut HiveStaticWallMarker)>,
    old_hive_fx_q: Query<Entity, With<HiveCellFxMarker>>,
) {
    cache.ensure_shared(&mut meshes, &mut materials);
    let w = sim.engine.world();
    let save = sim.engine.save();
    let cat = sim.engine.catalog();
    let plaza = &cat.constants.hive_plaza;

    // 1) Площадка конвертации улья на площади
    let dist_to_pad = (w.player_x - plaza.pad_x).hypot(w.player_y - plaza.pad_y);
    let in_zone = dist_to_pad <= HIVE_ZONE_RADIUS;
    let pad_pulse = (1.0 + (w.elapsed_sec * 3.5).sin() * 0.04) as f32;
    let pad_fill = if in_zone {
        THEME.world.hive_pad_active_fill
    } else {
        THEME.world.hive_pad_idle_fill
    };
    let pad_stroke = if in_zone {
        THEME.world.hive_pad_active_stroke
    } else {
        THEME.world.hive_pad_idle_stroke
    };
    let rx = (HIVE_ZONE_RADIUS as f32) * SIM_TO_WORLD * pad_pulse;
    let rz = rx * 0.54;
    let pad_mat = cache.get_unlit_mat(&mut materials, pad_fill, 0.65);
    let stroke_mat = cache.get_unlit_mat(&mut materials, pad_stroke, 1.0);
    let pad_pos = sim_to_world_xz(plaza.pad_x, plaza.pad_y, 0.04);
    commands.spawn((
        DynamicCharFxMarker,
        Mesh3d(cache.mesh_shadow_disc.clone()),
        MeshMaterial3d(pad_mat),
        Transform::from_translation(pad_pos).with_scale(Vec3::new(rx, 1.0, rz)),
    ));
    commands.spawn((
        DynamicCharFxMarker,
        Mesh3d(cache.mesh_ring_unit.clone()),
        MeshMaterial3d(stroke_mat),
        Transform::from_translation(pad_pos + Vec3::new(0.0, 0.03, 0.0))
            .with_scale(Vec3::new(rx, 1.0, rz)),
    ));
    let pad_text = if w.converting {
        "BEES CONVERTING HONEY..."
    } else if in_zone {
        "HIVE: CONVERT [E]"
    } else {
        "HIVE: STAND HERE"
    };
    let pad_text_col = if in_zone {
        THEME.world.hive_pad_active_text
    } else {
        THEME.world.hive_pad_idle_text
    };
    labels.items.push((pad_pos + Vec3::new(0.0, 0.4, 0.0), pad_text.to_string(), pad_text_col, 12.0));

    // 2) Стена улья (пересоздаётся только при изменении visible_rows)
    let max_slots = cat.constants.max_hive_slots.max(10) as usize;
    let unlocked_slots = save.hive_slots.clamp(10, cat.constants.max_hive_slots) as usize;
    let max_rows = max_slots.div_ceil(WORLD_HIVE_COLS);
    let visible_rows = ((unlocked_slots + WORLD_HIVE_COLS).div_ceil(WORLD_HIVE_COLS))
        .max(4)
        .min(max_rows);
    let visible_slots = max_slots.min(visible_rows * WORLD_HIVE_COLS);

    if let Some((mut wall_mesh, mut wall_marker)) = wall_q.iter_mut().next() {
        if wall_marker.last_key != visible_rows as u64 {
            let mh = cache
                .hive_wall_cache
                .entry(visible_rows)
                .or_insert_with(|| meshes.add(build_hive_wall_mesh(visible_rows)))
                .clone();
            wall_mesh.0 = mh;
            wall_marker.last_key = visible_rows as u64;
        }
    } else {
        let mh = cache
            .hive_wall_cache
            .entry(visible_rows)
            .or_insert_with(|| meshes.add(build_hive_wall_mesh(visible_rows)))
            .clone();
        commands.spawn((
            HiveStaticWallMarker {
                last_key: visible_rows as u64,
            },
            Mesh3d(mh),
            MeshMaterial3d(cache.mat_vtx_opaque.clone()),
            Transform::from_translation(sim_to_world_xz(plaza.hive_x, plaza.hive_y + 155.0, 0.0)),
        ));
    }

    // 3) Соты улья + миниатюры пчёл (перестраиваются только при реальном изменении состава улья/выбора)
    let slot_map = get_hive_slot_map(cat, &save.bees, cat.constants.max_hive_slots);
    let mut hasher = DefaultHasher::new();
    unlocked_slots.hash(&mut hasher);
    visible_slots.hash(&mut hasher);
    w.selected_bee_uid.hash(&mut hasher);
    for (idx, maybe_bee) in slot_map.iter().enumerate().take(visible_slots) {
        idx.hash(&mut hasher);
        let owned = if idx < unlocked_slots { *maybe_bee } else { None };
        if let Some(bee) = owned {
            true.hash(&mut hasher);
            bee.uid.hash(&mut hasher);
            bee.species_id.hash(&mut hasher);
            bee.gifted.hash(&mut hasher);
            bee.mutation.as_ref().map(|m| m.kind).hash(&mut hasher);
            get_equipped_beequip_for_bee(Some(save), &bee.uid)
                .map(|b| b.beequip_id.as_str())
                .hash(&mut hasher);
        } else {
            false.hash(&mut hasher);
        }
    }
    let hive_hash = hasher.finish();

    if cache.last_hive_cells_hash != Some(hive_hash) {
        cache.last_hive_cells_hash = Some(hive_hash);
        for ent in &old_hive_fx_q {
            commands.entity(ent).despawn();
        }

        for (idx, maybe_bee) in slot_map.iter().enumerate().take(visible_slots) {
            let cell_pos = get_hive_cell_world_position(cat, idx);
            let row = idx / WORLD_HIVE_COLS;
            let is_unlocked = idx < unlocked_slots;
            let owned = if is_unlocked { *maybe_bee } else { None };
            let is_selected = owned
                .zip(w.selected_bee_uid.as_ref())
                .is_some_and(|(b, sel)| &b.uid == sel);
            let is_gifted = owned.and_then(|b| b.gifted).unwrap_or(false);

            let fill_col = if owned.is_some() {
                Color::srgb_u8(0x45, 0x1A, 0x03)
            } else if is_unlocked {
                THEME.world.hive_empty_cell
            } else {
                Color::srgba(120.0 / 255.0, 53.0 / 255.0, 15.0 / 255.0, 0.55)
            };
            let border_col = if is_selected {
                Color::srgb_u8(0x22, 0xD3, 0xEE)
            } else if is_gifted {
                THEME.world.hive_gifted_border
            } else if owned.is_some() {
                INK_DARK
            } else if is_unlocked {
                THEME.world.hive_empty_highlight
            } else {
                Color::srgba(202.0 / 255.0, 138.0 / 255.0, 4.0 / 255.0, 0.35)
            };
            let border_thick = if is_selected { 4u8 } else if is_gifted { 3u8 } else { 2u8 };
            let hex_mh = cache
                .hex_cell_cache
                .entry((color_u32(fill_col), color_u32(border_col), border_thick))
                .or_insert_with(|| meshes.add(build_hex_cell_mesh(fill_col, border_col, border_thick as f32)))
                .clone();

            let cell_y_up = 1.32 + (row as f32) * 0.08;
            let cell_world = sim_to_world_xz(cell_pos.x, cell_pos.y, cell_y_up);
            commands.spawn((
                HiveCellFxMarker,
                Mesh3d(hex_mh),
                MeshMaterial3d(cache.mat_vtx_opaque.clone()),
                Transform::from_translation(cell_world),
            ));

            if let Some(bee) = owned {
                if let Some(sp) = cat.bee_species.get(&bee.species_id) {
                    let bee_mh = cache
                        .bee_body_cache
                        .entry((bee.species_id, is_gifted))
                        .or_insert_with(|| meshes.add(build_bee_body_mesh(sp, is_gifted)))
                        .clone();
                    commands.spawn((
                        HiveCellFxMarker,
                        Mesh3d(bee_mh),
                        MeshMaterial3d(cache.mat_vtx_opaque.clone()),
                        Transform::from_translation(cell_world + Vec3::new(0.0, 0.65, 0.0))
                            .with_scale(Vec3::splat(1.12)),
                    ));
                }
                if let Some(mut_meta) = bee.mutation.as_ref().and_then(|m| cat.events.bee_mutation_meta.get(&m.kind)) {
                    let mcol = parse_theme_color_or(&mut_meta.color, THEME.ui.emerald);
                    let mat = cache.get_unlit_mat(&mut materials, mcol, 1.0);
                    commands.spawn((
                        HiveCellFxMarker,
                        Mesh3d(cache.mesh_unit_sphere.clone()),
                        MeshMaterial3d(mat),
                        Transform::from_translation(cell_world + Vec3::new(-0.85, 0.25, -0.75))
                            .with_scale(Vec3::splat(4.5 * SIM_TO_WORLD)),
                    ));
                }
                if let Some(bq) = get_equipped_beequip_for_bee(Some(save), &bee.uid) {
                    if let Some(bq_def) = parse_beequip_id(&bq.beequip_id).and_then(|id| cat.beequip_by_id.get(&id)) {
                        let bcol = parse_theme_color_or(&bq_def.color, THEME.ui.sky);
                        let mat = cache.get_unlit_mat(&mut materials, bcol, 1.0);
                        commands.spawn((
                            HiveCellFxMarker,
                            Mesh3d(cache.mesh_unit_sphere.clone()),
                            MeshMaterial3d(mat),
                            Transform::from_translation(cell_world + Vec3::new(-0.85, 0.25, 0.75))
                                .with_scale(Vec3::splat(4.5 * SIM_TO_WORLD)),
                        ));
                    }
                }
            }
        }
    }

    // Подписи уровней сот добавляем только когда улей в области видимости камеры
    let zoom = w.camera_zoom.max(0.25);
    let view_min_x = w.camera_x - 320.0;
    let view_max_x = w.camera_x + w.width / zoom + 320.0;
    let view_min_y = w.camera_y - 320.0;
    let view_max_y = w.camera_y + w.height / zoom + 320.0;
    if plaza.hive_x >= view_min_x
        && plaza.hive_x <= view_max_x
        && plaza.hive_y >= view_min_y
        && plaza.hive_y <= view_max_y
    {
        for (idx, maybe_bee) in slot_map.iter().enumerate().take(visible_slots) {
            if idx >= unlocked_slots {
                continue;
            }
            if let Some(bee) = maybe_bee {
                let cell_pos = get_hive_cell_world_position(cat, idx);
                let row = idx / WORLD_HIVE_COLS;
                let cell_y_up = 1.32 + (row as f32) * 0.08;
                let cell_world = sim_to_world_xz(cell_pos.x, cell_pos.y, cell_y_up);
                labels.items.push((
                    cell_world + Vec3::new(0.0, 0.35, 0.75),
                    format!("{}", bee.level),
                    Color::srgb_u8(0xFE, 0xF9, 0xC3),
                    12.5,
                ));
            }
        }
    }
}

/// Синхронизирует 9 полевых мобов, 7 боссов, 4 Robo-мобов, 5 Ant-мобов + полосы HP и подписи.
fn sync_mobs_bosses_and_challenge_chars_system(
    mut commands: Commands,
    sim: Res<SimEngineResource>,
    mut cache: ResMut<CharactersAssetCache>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    mut hotspots: ResMut<EntityHotspotRegistry>,
    mut labels: ResMut<PendingCharLabels>,
    old_fx_q: Query<Entity, With<DynamicCharFxMarker>>,
) {
    cache.ensure_shared(&mut meshes, &mut materials);
    for ent in &old_fx_q {
        commands.entity(ent).despawn();
    }
    hotspots.frame_hotspots.clear();
    labels.items.clear();

    let w = sim.engine.world();
    let cat = sim.engine.catalog();
    if w.phase != GamePhase::Playing && w.phase != GamePhase::Paused {
        return;
    }
    let zoom = w.camera_zoom.max(0.25);
    let view_min_x = w.camera_x - 130.0;
    let view_max_x = w.camera_x + w.width / zoom + 130.0;
    let view_min_y = w.camera_y - 130.0;
    let view_max_y = w.camera_y + w.height / zoom + 130.0;

    let ctrl = sim.engine.mobs_and_bosses();

    // 1) Полевые мобы
    for mob in &ctrl.mobs {
        if mob.hp <= 0.0
            || mob.x < view_min_x
            || mob.x > view_max_x
            || mob.y < view_min_y
            || mob.y > view_max_y
        {
            continue;
        }
        let Some(def) = cat.entities.mobs.get(&mob.kind) else {
            continue;
        };
        let bob = (mob.bob_phase.sin() * 2.5) as f32 * SIM_TO_WORLD;
        let tint_bucket: u8 = if mob.hit_flash > 0.0 {
            1
        } else if mob.windup_timer.is_some_and(|t| t > 0.0) {
            2
        } else {
            0
        };
        let fill_body = match tint_bucket {
            1 => THEME.characters.mob_hit_flash,
            2 => Color::srgb_u8(0xFB, 0x92, 0x3C),
            _ => parse_theme_color_or(&def.body_color, THEME.ui.danger),
        };
        let mh = cache
            .mob_cache
            .entry((mob.kind, tint_bucket))
            .or_insert_with(|| meshes.add(build_mob_mesh(mob.kind, fill_body)))
            .clone();

        // Индикатор телеграфа выпада моба
        if let (Some(wt), Some(wd)) = (mob.windup_timer, mob.windup_duration) {
            if wt > 0.0 && wd > 0.0 {
                let prog = (1.0 - wt / wd).clamp(0.0, 1.0) as f32;
                let mat = cache.get_unlit_mat(&mut materials, Color::srgb_u8(0xEF, 0x44, 0x44), 0.75);
                commands.spawn((
                    DynamicCharFxMarker,
                    Mesh3d(cache.mesh_ring_unit.clone()),
                    MeshMaterial3d(mat),
                    Transform::from_translation(sim_to_world_xz(mob.x, mob.y, 0.05))
                        .with_scale(Vec3::splat((26.0 + prog * 8.0) * SIM_TO_WORLD)),
                ));
                if let (Some(tx), Some(ty)) = (mob.target_x, mob.target_y) {
                    let d = (tx - mob.x).hypot(ty - mob.y);
                    if d > 8.0 {
                        let a = sim_to_world_xz(mob.x, mob.y, 0.1);
                        let dash_len = d.clamp(70.0, 185.0);
                        let ux = (tx - mob.x) / d;
                        let uz = (ty - mob.y) / d;
                        let b = sim_to_world_xz(mob.x + ux * dash_len, mob.y + uz * dash_len, 0.1);
                        let line_mat = cache.get_unlit_mat(&mut materials, Color::srgb_u8(0xF9, 0x73, 0x16), 0.85);
                        commands.spawn((
                            DynamicCharFxMarker,
                            Mesh3d(cache.mesh_unit_box.clone()),
                            MeshMaterial3d(line_mat),
                            Transform::from_translation((a + b) * 0.5)
                                .looking_at(b, Vec3::Y)
                                .with_scale(Vec3::new(0.22, 0.08, a.distance(b).max(0.2))),
                        ));
                    }
                }
            }
        }

        // Тень + меш моба
        commands.spawn((
            DynamicCharFxMarker,
            Mesh3d(cache.mesh_shadow_disc.clone()),
            MeshMaterial3d(cache.mat_shadow.clone()),
            Transform::from_translation(sim_to_world_xz(mob.x, mob.y, 0.02))
                .with_scale(Vec3::new(20.0 * SIM_TO_WORLD, 1.0, 12.0 * SIM_TO_WORLD)),
        ));
        commands.spawn((
            DynamicCharFxMarker,
            Mesh3d(mh),
            MeshMaterial3d(cache.mat_vtx_opaque.clone()),
            Transform::from_translation(sim_to_world_xz(mob.x, mob.y, 0.08 + bob.max(0.0))),
        ));

        // Полоса HP
        if mob.hp < mob.max_hp {
            let bw = 42.0 * SIM_TO_WORLD;
            let pct = (mob.hp / mob.max_hp.max(1.0)).clamp(0.0, 1.0) as f32;
            let bar_pos = sim_to_world_xz(mob.x, mob.y, 2.2);
            let bg_mat = cache.get_unlit_mat(&mut materials, THEME.characters.mob_hp_bg, 0.95);
            let fg_mat = cache.get_unlit_mat(&mut materials, THEME.characters.mob_hp_fill, 1.0);
            commands.spawn((
                DynamicCharFxMarker,
                Mesh3d(cache.mesh_unit_box.clone()),
                MeshMaterial3d(bg_mat),
                Transform::from_translation(bar_pos).with_scale(Vec3::new(bw, 0.22, 0.14)),
            ));
            commands.spawn((
                DynamicCharFxMarker,
                Mesh3d(cache.mesh_unit_box.clone()),
                MeshMaterial3d(fg_mat),
                Transform::from_translation(bar_pos + Vec3::new(-bw * 0.5 * (1.0 - pct), 0.02, 0.05))
                    .with_scale(Vec3::new((bw * pct).max(0.06), 0.18, 0.12)),
            ));
        }

        let lvl = mob.level.unwrap_or(1);
        let title = if lvl > 1 {
            format!("{} (Lv.{lvl})", def.name)
        } else {
            def.name.clone()
        };
        labels.items.push((
            sim_to_world_xz(mob.x, mob.y, 2.65),
            title,
            Color::srgb_u8(0xF5, 0xEC, 0xD8),
            11.0,
        ));
        hotspots.frame_hotspots.push(EntityInfoHotspot {
            x: mob.x,
            y: mob.y - 36.0,
            r: 12.0,
            kind_label: format!("{:?}", mob.kind),
            is_boss: false,
            level: lvl,
        });
    }

    // 2) Боссы
    for boss in &ctrl.bosses {
        if !boss.active
            || boss.hp <= 0.0
            || boss.x < view_min_x
            || boss.x > view_max_x
            || boss.y < view_min_y
            || boss.y > view_max_y
        {
            continue;
        }
        let Some(def) = cat.boss_by_id.get(&boss.kind) else {
            continue;
        };
        let bob = (boss.bob_phase.sin() * 3.8) as f32 * SIM_TO_WORLD;
        let ring_col = if boss.ai_state.is_some_and(|st| format!("{st:?}") == "Telegraph") {
            Color::srgb_u8(0xEF, 0x44, 0x44)
        } else if boss.phase == 2 {
            THEME.characters.boss_phase2_ring
        } else {
            parse_theme_color_or(&def.accent_color, THEME.ui.gold)
        };
        let ring_mat = cache.get_unlit_mat(&mut materials, ring_col, 0.9);
        commands.spawn((
            DynamicCharFxMarker,
            Mesh3d(cache.mesh_ring_unit.clone()),
            MeshMaterial3d(ring_mat),
            Transform::from_translation(sim_to_world_xz(boss.x, boss.y, 0.06))
                .with_scale(Vec3::splat(60.0 * SIM_TO_WORLD)),
        ));
        let lair_mat = cache.get_unlit_mat(&mut materials, THEME.characters.boss_lair_bg, 0.45);
        commands.spawn((
            DynamicCharFxMarker,
            Mesh3d(cache.mesh_shadow_disc.clone()),
            MeshMaterial3d(lair_mat),
            Transform::from_translation(sim_to_world_xz(boss.x, boss.y, 0.03))
                .with_scale(Vec3::splat(56.0 * SIM_TO_WORLD)),
        ));

        let hit_flash = boss.hit_flash > 0.0;
        let b_mesh = cache
            .boss_cache
            .entry((boss.kind, boss.phase, hit_flash))
            .or_insert_with(|| meshes.add(build_boss_mesh(cat, boss.kind, boss.phase, hit_flash)))
            .clone();
        commands.spawn((
            DynamicCharFxMarker,
            Mesh3d(b_mesh),
            MeshMaterial3d(cache.mat_vtx_opaque.clone()),
            Transform::from_translation(sim_to_world_xz(boss.x, boss.y, 0.08 + bob.max(0.0))),
        ));

        let label = format!(
            "{} (Lv.{}{})",
            def.name,
            boss.level,
            if boss.phase == 2 { " P2" } else { "" }
        );
        let label_col = if boss.phase == 2 {
            Color::srgb_u8(0xFC, 0xA5, 0xA5)
        } else {
            parse_theme_color_or(&def.accent_color, THEME.ui.gold)
        };
        labels.items.push((sim_to_world_xz(boss.x, boss.y, 4.4), label, label_col, 12.5));
        hotspots.frame_hotspots.push(EntityInfoHotspot {
            x: boss.x,
            y: boss.y - 70.0,
            r: 14.0,
            kind_label: format!("{:?}", boss.kind),
            is_boss: true,
            level: boss.level,
        });
    }

    // 3) Robo Challenge мобы
    let events_ctrl = sim.engine.world_events();
    for rmob in &events_ctrl.robo_mobs {
        if rmob.hp <= 0.0
            || rmob.x < view_min_x
            || rmob.x > view_max_x
            || rmob.y < view_min_y
            || rmob.y > view_max_y
        {
            continue;
        }
        let is_mega = rmob.kind == RoboMobKind::MegaMechsquito;
        let is_gear = matches!(rmob.kind, RoboMobKind::Cogmower | RoboMobKind::GoldenCogmower);
        let bob = if is_gear {
            (rmob.bob_phase.sin() * 1.5) as f32 * SIM_TO_WORLD
        } else {
            ((rmob.bob_phase * 1.3).sin() * 4.5 + 8.0) as f32 * SIM_TO_WORLD
        };
        let rot = if is_gear {
            Quat::from_rotation_y(-(w.elapsed_sec as f32) * if rmob.kind == RoboMobKind::GoldenCogmower { 3.4 } else { 2.3 })
        } else {
            Quat::IDENTITY
        };
        let hit_flash = rmob.hit_flash > 0.0;
        let rm_mesh = cache
            .robo_mob_cache
            .entry((rmob.kind, hit_flash))
            .or_insert_with(|| meshes.add(build_robo_mob_mesh(cat, rmob.kind, hit_flash)))
            .clone();
        commands.spawn((
            DynamicCharFxMarker,
            Mesh3d(rm_mesh),
            MeshMaterial3d(cache.mat_vtx_opaque.clone()),
            Transform::from_translation(sim_to_world_xz(rmob.x, rmob.y, bob.max(0.05)))
                .with_rotation(rot),
        ));
        let bw = (if is_mega { 48.0 } else { 40.0 }) * SIM_TO_WORLD;
        let pct = (rmob.hp / rmob.max_hp.max(1.0)).clamp(0.0, 1.0) as f32;
        let bar_pos = sim_to_world_xz(rmob.x, rmob.y, 2.2);
        let bg_mat = cache.get_unlit_mat(&mut materials, THEME.characters.mob_hp_bg, 0.95);
        let fg_mat = cache.get_unlit_mat(&mut materials, Color::srgb_u8(0x22, 0xD3, 0xEE), 1.0);
        commands.spawn((
            DynamicCharFxMarker,
            Mesh3d(cache.mesh_unit_box.clone()),
            MeshMaterial3d(bg_mat),
            Transform::from_translation(bar_pos).with_scale(Vec3::new(bw, 0.2, 0.14)),
        ));
        commands.spawn((
            DynamicCharFxMarker,
            Mesh3d(cache.mesh_unit_box.clone()),
            MeshMaterial3d(fg_mat),
            Transform::from_translation(bar_pos + Vec3::new(-bw * 0.5 * (1.0 - pct), 0.02, 0.05))
                .with_scale(Vec3::new((bw * pct).max(0.06), 0.16, 0.12)),
        ));
    }

    // 4) Ant Challenge мобы
    for amob in &events_ctrl.ant_mobs {
        if amob.hp <= 0.0
            || amob.x < view_min_x
            || amob.x > view_max_x
            || amob.y < view_min_y
            || amob.y > view_max_y
        {
            continue;
        }
        let bob = if amob.kind == AntMobVariantKind::FlyingAnt {
            ((amob.bob_phase * 1.4).sin() * 5.2 + 8.0) as f32 * SIM_TO_WORLD
        } else {
            (amob.bob_phase.sin() * 2.0) as f32 * SIM_TO_WORLD
        };
        let hit_flash = amob.hit_flash > 0.0;
        let am_mesh = cache
            .ant_mob_cache
            .entry((amob.kind, hit_flash))
            .or_insert_with(|| meshes.add(build_ant_mob_mesh(cat, amob.kind, hit_flash)))
            .clone();
        commands.spawn((
            DynamicCharFxMarker,
            Mesh3d(am_mesh),
            MeshMaterial3d(cache.mat_vtx_opaque.clone()),
            Transform::from_translation(sim_to_world_xz(amob.x, amob.y, bob.max(0.05))),
        ));
        let bw = (if amob.kind == AntMobVariantKind::GiantAnt { 50.0 } else { 38.0 }) * SIM_TO_WORLD;
        let pct = (amob.hp / amob.max_hp.max(1.0)).clamp(0.0, 1.0) as f32;
        let bar_pos = sim_to_world_xz(amob.x, amob.y, 2.2);
        let bg_mat = cache.get_unlit_mat(&mut materials, THEME.characters.mob_hp_bg, 0.95);
        let fg_mat = cache.get_unlit_mat(&mut materials, Color::srgb_u8(0xEF, 0x44, 0x44), 1.0);
        commands.spawn((
            DynamicCharFxMarker,
            Mesh3d(cache.mesh_unit_box.clone()),
            MeshMaterial3d(bg_mat),
            Transform::from_translation(bar_pos).with_scale(Vec3::new(bw, 0.2, 0.14)),
        ));
        commands.spawn((
            DynamicCharFxMarker,
            Mesh3d(cache.mesh_unit_box.clone()),
            MeshMaterial3d(fg_mat),
            Transform::from_translation(bar_pos + Vec3::new(-bw * 0.5 * (1.0 - pct), 0.02, 0.05))
                .with_scale(Vec3::new((bw * pct).max(0.06), 0.16, 0.12)),
        ));
    }
}

fn sync_char_labels_ui_system(
    labels: Res<PendingCharLabels>,
    cam_q: Query<(&Camera, &GlobalTransform), With<Camera3d>>,
    mut ui_q: Query<(&CharLabelUiSlot, &mut Node, &mut Text, &mut TextFont, &mut TextColor, &mut Visibility)>,
) {
    let cam = cam_q.single().ok();
    for (slot, mut node, mut text, mut font, mut color, mut vis) in &mut ui_q {
        let Some((camera, cam_tf)) = cam else {
            if *vis != Visibility::Hidden {
                *vis = Visibility::Hidden;
            }
            continue;
        };
        let Some((world_pos, raw_label, col, px)) = labels.items.get(slot.0) else {
            if *vis != Visibility::Hidden {
                *vis = Visibility::Hidden;
            }
            continue;
        };
        if let Ok(vp) = camera.world_to_viewport(cam_tf, *world_pos) {
            let left = Val::Px(vp.x - 42.0);
            let top = Val::Px(vp.y - 10.0);
            if node.left != left || node.top != top {
                node.left = left;
                node.top = top;
            }
            let safe = ascii_safe_label(raw_label);
            if **text != safe {
                **text = safe;
            }
            let target_font = FontSize::Px(*px);
            if font.font_size != target_font {
                font.font_size = target_font;
            }
            if color.0 != *col {
                color.0 = *col;
            }
            if *vis != Visibility::Inherited {
                *vis = Visibility::Inherited;
            }
        } else if *vis != Visibility::Hidden {
            *vis = Visibility::Hidden;
        }
    }
}

/// Bevy-плагин рендера игрока, пчёл роя, стены улья, мобов, боссов и мини-ивентов (`GAME-RENDER-CHARS`).
pub struct CharactersRenderPlugin;

impl Plugin for CharactersRenderPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<CharactersAssetCache>()
            .init_resource::<EntityHotspotRegistry>()
            .init_resource::<PendingCharLabels>()
            .add_systems(Startup, setup_char_labels_ui)
            .add_systems(
                Update,
                (
                    sync_mobs_bosses_and_challenge_chars_system,
                    sync_player_render_system,
                    sync_bees_render_system,
                    sync_hive_render_system,
                )
                    .chain()
                    .in_set(GameUpdateSet::Render),
            )
            .add_systems(
                PostUpdate,
                sync_char_labels_ui_system.after(bevy::transform::TransformSystems::Propagate),
            );
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use roymed_core::global_catalog;

    #[test]
    fn builds_meshes_for_all_tools_backpacks_bees_mobs_and_bosses() {
        let cat = global_catalog().expect("catalog");
        for tool in &cat.equipment.tools {
            let m = build_equipped_tool_mesh(cat, tool.id);
            assert!(m.count_vertices() > 12, "empty tool {:?}", tool.id);
        }
        for bp in &cat.equipment.backpacks {
            let m = build_backpack_shell_mesh(cat, bp.id);
            assert!(m.count_vertices() > 12, "empty backpack {:?}", bp.id);
        }
        for sp in cat.bee_species.values() {
            let m = build_bee_body_mesh(sp, false);
            assert!(m.count_vertices() > 12, "empty bee {:?}", sp.id);
        }
        for mob_kind in cat.entities.mobs.keys() {
            let m = build_mob_mesh(*mob_kind, THEME.ui.danger);
            assert!(m.count_vertices() > 12, "empty mob {:?}", mob_kind);
        }
        for boss in &cat.entities.bosses {
            let m = build_boss_mesh(cat, boss.kind, 2, false);
            assert!(m.count_vertices() > 12, "empty boss {:?}", boss.kind);
        }
        for rm_kind in cat.robo.robo_mobs.keys() {
            let m = build_robo_mob_mesh(cat, *rm_kind, false);
            assert!(m.count_vertices() > 12, "empty robo mob {:?}", rm_kind);
        }
        for am in &cat.events.ant_mob_variants {
            let m = build_ant_mob_mesh(cat, am.kind, false);
            assert!(m.count_vertices() > 12, "empty ant mob {:?}", am.kind);
        }
    }
}
