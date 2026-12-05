//! Рендер статического 3D-мира, ландшафта, достопримечательностей, ворот полей и
//! интерактивных мировых станций (`src/game/render/world.ts` L1–2836 → Bevy 3D + `bevy_ui`).
//!
//! Включает:
//! - Шахматную траву биомов по ближайшему полю (`get_nearest_field`) и булыжные дороги (`road_segments`).
//! - Внешнюю живую изгородь по периметру мира, центральную площадь улья `HIVE_PLAZA`, мраморный подиум Храма Ветра.
//! - Все 17 полей с бордюрами, двойными оградами, воротами, знаками, паутиной, 7 скульптурными
//!   достопримечательностями (`FieldLandmark`), декором углов и многоуровневым рельефом `MountainTop`.
//! - Детерминированный декор вне полей (`hash2d` + `is_clear_decor_spot`).
//! - Динамические блокировки полей (завеса, скрещённые цепи, якоря, таблички), Храм Ветра, Блендер,
//!   Спринклеры и Плантаторы + проекцию меток в `PostUpdate`.

use std::collections::HashMap;

use bevy::prelude::*;
use roymed_core::catalog::GameCatalog;
use roymed_core::logic::{
    get_nearest_field, get_wind_shrine_cooldown_remaining_sec, is_blender_ready,
    is_field_gate_open, is_wind_shrine_unlocked, parse_planter_id,
};
use roymed_core::random::hash2d;
use roymed_core::types::{
    BossSpawnMode, DominantColor, FieldDef, FieldId, FieldLandmark, GameSaveState, GateSide,
    PlanterId, PollenColor, SprinklerId,
};

use crate::app::SimEngineResource;
use crate::theme::{parse_theme_color_or, CHUNK_SIZE, THEME, TILE_GRID};

use super::mesh_builder::ColorMeshBuilder;
use super::types::{sim_to_world_xz, GameUpdateSet, SIM_TO_WORLD};

const MACRO_CHUNK_SPAN_CHUNKS: i32 = 3;
const MAX_WORLD_LABEL_SLOTS: usize = 64;

#[inline]
fn world_ascii_label(raw: &str) -> String {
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
            '×' => "x",
            '−' | '–' => "-",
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

#[inline]
fn field_lawn_palette(id: FieldId) -> (Color, Color) {
    match id {
        FieldId::Dandelion => (Color::srgb_u8(0x6D, 0xD3, 0x5F), Color::srgb_u8(0x78, 0xDC, 0x6A)),
        FieldId::Sunflower => (Color::srgb_u8(0xA8, 0xD8, 0x4E), Color::srgb_u8(0xB4, 0xE1, 0x5A)),
        FieldId::Mushroom => (Color::srgb_u8(0x7B, 0xC9, 0x54), Color::srgb_u8(0x87, 0xD3, 0x60)),
        FieldId::BlueFlower => (Color::srgb_u8(0x5B, 0xC8, 0x7D), Color::srgb_u8(0x68, 0xD3, 0x89)),
        FieldId::Clover => (Color::srgb_u8(0x52, 0xCC, 0x5C), Color::srgb_u8(0x60, 0xD7, 0x69)),
        FieldId::Spider => (Color::srgb_u8(0x60, 0xA9, 0x76), Color::srgb_u8(0x6B, 0xB5, 0x82)),
        FieldId::Strawberry => (Color::srgb_u8(0x7E, 0xC4, 0x4E), Color::srgb_u8(0x8B, 0xD0, 0x5B)),
        FieldId::Bamboo => (Color::srgb_u8(0x50, 0xBA, 0x7E), Color::srgb_u8(0x5C, 0xC6, 0x8A)),
        FieldId::Pineapple => (Color::srgb_u8(0x9C, 0xD2, 0x4A), Color::srgb_u8(0xA9, 0xDD, 0x57)),
        FieldId::Stump => (Color::srgb_u8(0x4F, 0xAD, 0x77), Color::srgb_u8(0x5B, 0xB9, 0x83)),
        FieldId::Pumpkin => (Color::srgb_u8(0xB5, 0x9B, 0x49), Color::srgb_u8(0xC2, 0xA8, 0x54)),
        FieldId::PineTree => (Color::srgb_u8(0x3F, 0xA1, 0x7B), Color::srgb_u8(0x4B, 0xAE, 0x87)),
        FieldId::Cactus => (Color::srgb_u8(0x85, 0xB3, 0x4A), Color::srgb_u8(0x94, 0xC2, 0x57)),
        FieldId::Rose => (Color::srgb_u8(0x8F, 0x6A, 0x58), Color::srgb_u8(0x9D, 0x77, 0x65)),
        FieldId::Coconut => (Color::srgb_u8(0x84, 0xBD, 0x52), Color::srgb_u8(0x92, 0xCA, 0x5F)),
        FieldId::MountainTop => (Color::srgb_u8(0x7F, 0x9B, 0xB3), Color::srgb_u8(0x8C, 0xA7, 0xBE)),
        FieldId::Pepper => (Color::srgb_u8(0x86, 0x5A, 0x41), Color::srgb_u8(0x97, 0x67, 0x4C)),
    }
}

/// Проверяет, свободна ли точка `(wx, wy)` от полей, дорог, площади улья, боссов и Храма Ветра (`world.ts` L115–159).
pub fn is_clear_decor_spot(catalog: &GameCatalog, wx: f64, wy: f64, wall_inset: f64) -> bool {
    if wx.abs() >= wall_inset - 40.0 || wy.abs() >= wall_inset - 40.0 {
        return false;
    }
    let plaza = &catalog.constants.hive_plaza;
    if wx >= plaza.cx - plaza.half_w - 44.0
        && wx <= plaza.cx + plaza.half_w + 44.0
        && wy >= plaza.cy - plaza.half_h - 56.0
        && wy <= plaza.cy + plaza.half_h + 44.0
    {
        return false;
    }
    let ws = &catalog.wind_shrine.wind_shrine_pos;
    let dx_ws = wx - ws.x;
    let dy_ws = wy - ws.y;
    if dx_ws * dx_ws + dy_ws * dy_ws < 148.0 * 148.0 {
        return false;
    }
    for f in &catalog.world.fields {
        if wx >= f.cx - f.half_w - 82.0
            && wx <= f.cx + f.half_w + 82.0
            && wy >= f.cy - f.half_h - 82.0
            && wy <= f.cy + f.half_h + 82.0
        {
            return false;
        }
    }
    for b in &catalog.entities.bosses {
        if b.spawn_mode.unwrap_or(BossSpawnMode::Fixed) != BossSpawnMode::Fixed {
            continue;
        }
        let dx = wx - b.x;
        let dy = wy - b.y;
        if dx * dx + dy * dy < 105.0 * 105.0 {
            return false;
        }
    }
    for r in &catalog.road_segments {
        if wx >= r.x1 - 26.0 && wx <= r.x2 + 26.0 && wy >= r.y1 - 26.0 && wy <= r.y2 + 26.0 {
            return false;
        }
    }
    true
}

#[inline]
fn lerp_color(a: Color, b: Color, t: f32) -> Color {
    let sa = LinearRgba::from(a);
    let sb = LinearRgba::from(b);
    let u = t.clamp(0.0, 1.0);
    Color::LinearRgba(LinearRgba::new(
        sa.red + (sb.red - sa.red) * u,
        sa.green + (sb.green - sa.green) * u,
        sa.blue + (sb.blue - sa.blue) * u,
        sa.alpha + (sb.alpha - sa.alpha) * u,
    ))
}

#[inline]
fn push_ground_rect(mb: &mut ColorMeshBuilder, x1: f64, y1: f64, x2: f64, y2: f64, y_up: f32, color: Color) {
    let a = sim_to_world_xz(x1, y1, y_up);
    let b = sim_to_world_xz(x2, y1, y_up);
    let c = sim_to_world_xz(x2, y2, y_up);
    let d = sim_to_world_xz(x1, y2, y_up);
    mb.push_quad_oriented(a, b, c, d, Vec3::Y, color);
}

#[inline]
fn push_ellipse_disc(
    mb: &mut ColorMeshBuilder,
    wx: f64,
    wy: f64,
    y_up: f32,
    rx: f64,
    ry: f64,
    segments: usize,
    color: Color,
) {
    let segs = segments.max(6);
    let center = sim_to_world_xz(wx, wy, y_up);
    for i in 0..segs {
        let a0 = (i as f64) * std::f64::consts::TAU / (segs as f64);
        let a1 = ((i + 1) as f64) * std::f64::consts::TAU / (segs as f64);
        let p0 = sim_to_world_xz(wx + a0.cos() * rx, wy + a0.sin() * ry, y_up);
        let p1 = sim_to_world_xz(wx + a1.cos() * rx, wy + a1.sin() * ry, y_up);
        mb.push_tri_oriented(center, p1, p0, Vec3::Y, color);
    }
}

#[inline]
fn push_world_segment_bar(
    mb: &mut ColorMeshBuilder,
    x1: f64,
    y1: f64,
    x2: f64,
    y2: f64,
    y_up: f32,
    width_sim: f64,
    height_sim: f64,
    color: Color,
) {
    let dx = x2 - x1;
    let dy = y2 - y1;
    let len = dx.hypot(dy);
    if len < 0.1 {
        return;
    }
    let nx = (-dy / len) * (width_sim * 0.5);
    let ny = (dx / len) * (width_sim * 0.5);
    let s = SIM_TO_WORLD;
    let h = (height_sim as f32) * s;
    let hy = h * 0.5;

    let p00 = sim_to_world_xz(x1 - nx, y1 - ny, y_up);
    let p10 = sim_to_world_xz(x2 - nx, y2 - ny, y_up);
    let p11 = sim_to_world_xz(x2 + nx, y2 + ny, y_up);
    let p01 = sim_to_world_xz(x1 + nx, y1 + ny, y_up);

    let b00 = p00 - Vec3::Y * hy;
    let b10 = p10 - Vec3::Y * hy;
    let b11 = p11 - Vec3::Y * hy;
    let b01 = p01 - Vec3::Y * hy;
    let t00 = p00 + Vec3::Y * hy;
    let t10 = p10 + Vec3::Y * hy;
    let t11 = p11 + Vec3::Y * hy;
    let t01 = p01 + Vec3::Y * hy;

    mb.push_quad_oriented(t00, t10, t11, t01, Vec3::Y, color);
    if h > 0.002 {
        let side_n = (sim_to_world_xz(x1 + nx, y1 + ny, 0.0) - sim_to_world_xz(x1, y1, 0.0)).normalize_or_zero();
        let fwd = (p10 - p00).normalize_or_zero();
        mb.push_quad_oriented(b01, b11, t11, t01, side_n, color);
        mb.push_quad_oriented(b10, b00, t00, t10, -side_n, color);
        mb.push_quad_oriented(b00, b01, t01, t00, -fwd, color);
        mb.push_quad_oriented(b11, b10, t10, t11, fwd, color);
    }
}

fn append_decor_prop(mb: &mut ColorMeshBuilder, wx: f64, wy: f64, kind_roll: f64, scale: f64) {
    let s = SIM_TO_WORLD;
    let sc = scale as f32;
    let is_alpine = wy < -2190.0;
    let is_south = wy > 1375.0;
    let center_xz = Vec2::new((wx as f32) * s, (wy as f32) * s);

    if kind_roll < 0.24 {
        // Пучок травы
        let col = if is_alpine {
            Color::srgb_u8(0x47, 0x55, 0x69)
        } else {
            Color::srgb_u8(0x15, 0x80, 0x3D)
        };
        for &(ox, lean, h) in &[(-5.0_f32, -0.28_f32, 11.0_f32), (0.0, 0.04, 14.0), (5.0, 0.28, 10.0)] {
            mb.push_oriented_ellipsoid(
                Vec3::new(center_xz.x + ox * s * sc, 4.5 * s * sc, center_xz.y),
                Vec3::new(1.5 * s * sc, h * 0.5 * s * sc, 1.4 * s * sc),
                0.0,
                0.0,
                lean,
                2,
                5,
                col,
            );
        }
    } else if kind_roll < 0.46 {
        // Клевер/дикие цветки
        let base_col = if is_alpine {
            Color::srgb_u8(0x64, 0x74, 0x8B)
        } else {
            Color::srgb_u8(0x22, 0xC5, 0x5E)
        };
        let petal = if is_alpine {
            Color::srgb_u8(0xBA, 0xE6, 0xFD)
        } else if is_south {
            Color::srgb_u8(0xFD, 0xA4, 0xAF)
        } else {
            Color::srgb_u8(0xFE, 0xF0, 0x8A)
        };
        push_ellipse_disc(mb, wx, wy, 0.012, 13.0 * scale, 7.5 * scale, 8, base_col);
        for &(fx, fy) in &[(-5.0_f32, 0.0_f32), (4.0, -2.0), (1.0, 4.0)] {
            let p = Vec3::new(center_xz.x + fx * s * sc, 3.2 * s * sc, center_xz.y + fy * s * sc);
            mb.push_oriented_ellipsoid(p, Vec3::splat(3.0 * s * sc), 0.0, 0.0, 0.0, 2, 6, petal);
            mb.push_oriented_ellipsoid(p + Vec3::Y * (1.2 * s * sc), Vec3::splat(1.3 * s * sc), 0.0, 0.0, 0.0, 2, 5, Color::srgb_u8(0xF5, 0x9E, 0x0B));
        }
    } else if kind_roll < 0.70 {
        // Валуны и камни
        let main_rock = if is_alpine {
            THEME.world.mountain_rock
        } else {
            Color::srgb_u8(0x64, 0x74, 0x8B)
        };
        let accent_rock = if is_alpine {
            Color::srgb_u8(0xCB, 0xD5, 0xE1)
        } else {
            Color::srgb_u8(0x4A, 0xDE, 0x80)
        };
        let top_cap = if is_alpine {
            Color::srgb_u8(0xF8, 0xFA, 0xFC)
        } else {
            Color::srgb_u8(0x94, 0xA3, 0xB8)
        };
        mb.push_oriented_ellipsoid(
            Vec3::new(center_xz.x - 2.0 * s * sc, 4.5 * s * sc, center_xz.y),
            Vec3::new(11.5 * s * sc, 7.5 * s * sc, 8.5 * s * sc),
            -0.15,
            0.0,
            0.0,
            2,
            8,
            main_rock,
        );
        mb.push_oriented_ellipsoid(
            Vec3::new(center_xz.x - 4.0 * s * sc, 9.5 * s * sc, center_xz.y - 1.5 * s * sc),
            Vec3::new(5.5 * s * sc, 2.8 * s * sc, 3.8 * s * sc),
            -0.2,
            0.0,
            0.0,
            2,
            6,
            top_cap,
        );
        mb.push_oriented_ellipsoid(
            Vec3::new(center_xz.x + 8.5 * s * sc, 2.5 * s * sc, center_xz.y + 3.0 * s * sc),
            Vec3::new(5.2 * s * sc, 3.6 * s * sc, 4.0 * s * sc),
            0.2,
            0.0,
            0.0,
            2,
            6,
            accent_rock,
        );
    } else if kind_roll < 0.88 {
        // Куст или альпийская ёлочка
        if is_alpine {
            mb.push_tapered_cylinder(
                center_xz,
                0.0,
                22.0 * s * sc,
                13.0 * s * sc,
                0.8 * s * sc,
                6,
                Color::srgb_u8(0x1E, 0x5B, 0x43),
                true,
            );
            mb.push_tapered_cylinder(
                center_xz,
                12.0 * s * sc,
                23.0 * s * sc,
                6.5 * s * sc,
                0.4 * s * sc,
                6,
                Color::srgb_u8(0xE2, 0xE8, 0xF0),
                true,
            );
        } else {
            let col = if is_south {
                Color::srgb_u8(0x15, 0x80, 0x3D)
            } else {
                Color::srgb_u8(0x16, 0xA3, 0x4A)
            };
            for &(ox, oy, oz, r, c) in &[
                (-6.5_f32, 5.5_f32, 1.5_f32, 8.2_f32, col),
                (6.5, 5.5, 1.5, 8.2, col),
                (0.0, 9.5, -1.5, 9.2, col),
                (-2.0, 12.0, 0.0, 4.8, Color::srgb_u8(0x4A, 0xDE, 0x80)),
            ] {
                mb.push_oriented_ellipsoid(
                    Vec3::new(center_xz.x + ox * s * sc, oy * s * sc, center_xz.y + oz * s * sc),
                    Vec3::splat(r * s * sc),
                    0.0,
                    0.0,
                    0.0,
                    2,
                    7,
                    c,
                );
            }
        }
    } else if is_alpine {
        // Альпийские обломки (камни + сломанные доски + снег)
        mb.push_box(
            Vec3::new(center_xz.x - 5.0 * s * sc, 4.0 * s * sc, center_xz.y),
            Vec3::new(14.0 * s * sc, 8.0 * s * sc, 10.0 * s * sc),
            Color::srgb_u8(0x47, 0x55, 0x69),
        );
        mb.push_box(
            Vec3::new(center_xz.x + 5.0 * s * sc, 3.0 * s * sc, center_xz.y + 2.0 * s * sc),
            Vec3::new(16.0 * s * sc, 4.5 * s * sc, 5.5 * s * sc),
            Color::srgb_u8(0x92, 0x40, 0x0E),
        );
        mb.push_box(
            Vec3::new(center_xz.x - 5.0 * s * sc, 8.2 * s * sc, center_xz.y - 1.0 * s * sc),
            Vec3::new(8.0 * s * sc, 2.2 * s * sc, 5.0 * s * sc),
            Color::srgb_u8(0xCB, 0xD5, 0xE1),
        );
    } else {
        // Замшелое упавшее бревно
        mb.push_oriented_ellipsoid(
            Vec3::new(center_xz.x, 4.5 * s * sc, center_xz.y),
            Vec3::new(15.0 * s * sc, 4.8 * s * sc, 4.8 * s * sc),
            0.0,
            0.0,
            0.0,
            2,
            8,
            THEME.world.stump_bark,
        );
        mb.push_oriented_ellipsoid(
            Vec3::new(center_xz.x + 14.0 * s * sc, 4.5 * s * sc, center_xz.y),
            Vec3::new(2.2 * s * sc, 4.4 * s * sc, 4.4 * s * sc),
            0.0,
            0.0,
            0.0,
            2,
            6,
            THEME.world.stump_top,
        );
        mb.push_oriented_ellipsoid(
            Vec3::new(center_xz.x - 4.0 * s * sc, 9.0 * s * sc, center_xz.y),
            Vec3::new(6.5 * s * sc, 2.2 * s * sc, 3.2 * s * sc),
            0.0,
            0.0,
            0.0,
            2,
            6,
            Color::srgb_u8(0x22, 0xC5, 0x5E),
        );
    }
}

/// Строит статический меш макро-чанка `3×3` (`1080×1080` px) с травяными плитками,
/// дорогами с брусчаткой, внешними зелёными стенами мира и процедурным декором (`world.ts` L161–289, L868–1053).
pub fn build_world_macro_chunk_mesh(catalog: &GameCatalog, macro_x: i32, macro_y: i32) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let base_cx = macro_x * MACRO_CHUNK_SPAN_CHUNKS;
    let base_cy = macro_y * MACRO_CHUNK_SPAN_CHUNKS;
    let macro_min_x = (base_cx as f64) * CHUNK_SIZE;
    let macro_min_y = (base_cy as f64) * CHUNK_SIZE;
    let macro_max_x = ((base_cx + MACRO_CHUNK_SPAN_CHUNKS) as f64) * CHUNK_SIZE;
    let macro_max_y = ((base_cy + MACRO_CHUNK_SPAN_CHUNKS) as f64) * CHUNK_SIZE;
    let tile_sz = CHUNK_SIZE / (TILE_GRID as f64);
    let wall_inset = catalog.constants.world_half_size - 56.0;
    let s = SIM_TO_WORLD;

    for scy in 0..MACRO_CHUNK_SPAN_CHUNKS {
        for scx in 0..MACRO_CHUNK_SPAN_CHUNKS {
            let cx = base_cx + scx;
            let cy = base_cy + scy;
            let chunk_x0 = (cx as f64) * CHUNK_SIZE;
            let chunk_y0 = (cy as f64) * CHUNK_SIZE;

            // 1. Шахматная трава биомов
            for ty in 0..TILE_GRID {
                for tx in 0..TILE_GRID {
                    let wx = chunk_x0 + ((tx as f64) + 0.5) * tile_sz;
                    let wy = chunk_y0 + ((ty as f64) + 0.5) * tile_sz;
                    let col = if let Ok(near) = get_nearest_field(catalog, wx, wy) {
                        let checker = ((cx * TILE_GRID + tx + cy * TILE_GRID + ty) & 1) == 0;
                        let raw = if checker { &near.lawn_color } else { &near.lawn_patch };
                        parse_theme_color_or(raw, THEME.world.backdrop_bg)
                    } else {
                        THEME.world.backdrop_bg
                    };
                    let x1 = chunk_x0 + (tx as f64) * tile_sz;
                    let y1 = chunk_y0 + (ty as f64) * tile_sz;
                    push_ground_rect(&mut mb, x1, y1, x1 + tile_sz, y1 + tile_sz, -0.025, col);
                }
            }

            // 2. Внешние стены-живая изгородь по границам 10800x10800
            let chunk_x1 = chunk_x0 + CHUNK_SIZE;
            let chunk_y1 = chunk_y0 + CHUNK_SIZE;
            if chunk_x0 < -wall_inset {
                let x_end = (-wall_inset).min(chunk_x1);
                let cx_mid = ((chunk_x0 + x_end) * 0.5) as f32 * s;
                let cy_mid = ((chunk_y0 + chunk_y1) * 0.5) as f32 * s;
                let w = ((x_end - chunk_x0) as f32) * s;
                let d = (CHUNK_SIZE as f32) * s;
                mb.push_box(Vec3::new(cx_mid, 0.25, cy_mid), Vec3::new(w, 0.55, d), THEME.world.outer_wall);
                mb.push_box(
                    Vec3::new(((x_end - 6.0).max(chunk_x0 + 4.0) as f32) * s, 0.54, cy_mid),
                    Vec3::new(12.0 * s, 0.12, d),
                    THEME.world.outer_wall_top,
                );
                let mut y = chunk_y0 + 18.0;
                while y < chunk_y1 {
                    mb.push_oriented_ellipsoid(
                        sim_to_world_xz((x_end - 8.0).max(chunk_x0), y, 0.58),
                        Vec3::new(12.0 * s, 6.0 * s, 12.0 * s),
                        0.0,
                        0.0,
                        0.0,
                        2,
                        6,
                        THEME.world.outer_wall_top,
                    );
                    y += 36.0;
                }
            }
            if chunk_x1 > wall_inset {
                let x_start = wall_inset.max(chunk_x0);
                let cx_mid = ((x_start + chunk_x1) * 0.5) as f32 * s;
                let cy_mid = ((chunk_y0 + chunk_y1) * 0.5) as f32 * s;
                let w = ((chunk_x1 - x_start) as f32) * s;
                let d = (CHUNK_SIZE as f32) * s;
                mb.push_box(Vec3::new(cx_mid, 0.25, cy_mid), Vec3::new(w, 0.55, d), THEME.world.outer_wall);
                mb.push_box(
                    Vec3::new(((x_start + 6.0).min(chunk_x1 - 4.0) as f32) * s, 0.54, cy_mid),
                    Vec3::new(12.0 * s, 0.12, d),
                    THEME.world.outer_wall_top,
                );
                let mut y = chunk_y0 + 18.0;
                while y < chunk_y1 {
                    mb.push_oriented_ellipsoid(
                        sim_to_world_xz((x_start + 8.0).min(chunk_x1), y, 0.58),
                        Vec3::new(12.0 * s, 6.0 * s, 12.0 * s),
                        0.0,
                        0.0,
                        0.0,
                        2,
                        6,
                        THEME.world.outer_wall_top,
                    );
                    y += 36.0;
                }
            }
            if chunk_y0 < -wall_inset {
                let y_end = (-wall_inset).min(chunk_y1);
                let cx_mid = ((chunk_x0 + chunk_x1) * 0.5) as f32 * s;
                let cy_mid = ((chunk_y0 + y_end) * 0.5) as f32 * s;
                let w = (CHUNK_SIZE as f32) * s;
                let d = ((y_end - chunk_y0) as f32) * s;
                mb.push_box(Vec3::new(cx_mid, 0.25, cy_mid), Vec3::new(w, 0.55, d), THEME.world.outer_wall);
                mb.push_box(
                    Vec3::new(cx_mid, 0.54, ((y_end - 6.0).max(chunk_y0 + 4.0) as f32) * s),
                    Vec3::new(w, 0.12, 12.0 * s),
                    THEME.world.outer_wall_top,
                );
                let mut x = chunk_x0 + 18.0;
                while x < chunk_x1 {
                    mb.push_oriented_ellipsoid(
                        sim_to_world_xz(x, (y_end - 8.0).max(chunk_y0), 0.58),
                        Vec3::new(12.0 * s, 6.0 * s, 12.0 * s),
                        0.0,
                        0.0,
                        0.0,
                        2,
                        6,
                        THEME.world.outer_wall_top,
                    );
                    x += 36.0;
                }
            }
            if chunk_y1 > wall_inset {
                let y_start = wall_inset.max(chunk_y0);
                let cx_mid = ((chunk_x0 + chunk_x1) * 0.5) as f32 * s;
                let cy_mid = ((y_start + chunk_y1) * 0.5) as f32 * s;
                let w = (CHUNK_SIZE as f32) * s;
                let d = ((chunk_y1 - y_start) as f32) * s;
                mb.push_box(Vec3::new(cx_mid, 0.25, cy_mid), Vec3::new(w, 0.55, d), THEME.world.outer_wall);
                mb.push_box(
                    Vec3::new(cx_mid, 0.54, ((y_start + 6.0).min(chunk_y1 - 4.0) as f32) * s),
                    Vec3::new(w, 0.12, 12.0 * s),
                    THEME.world.outer_wall_top,
                );
                let mut x = chunk_x0 + 18.0;
                while x < chunk_x1 {
                    mb.push_oriented_ellipsoid(
                        sim_to_world_xz(x, (y_start + 8.0).min(chunk_y1), 0.58),
                        Vec3::new(12.0 * s, 6.0 * s, 12.0 * s),
                        0.0,
                        0.0,
                        0.0,
                        2,
                        6,
                        THEME.world.outer_wall_top,
                    );
                    x += 36.0;
                }
            }

            // 3. Детерминированный декор вне полей/дорог/площади (`6×6` в чанке)
            let decor_grid = 60.0;
            let sub_count = (CHUNK_SIZE / decor_grid).floor() as i32;
            for sy in 0..sub_count {
                for sx in 0..sub_count {
                    let gx = cx * sub_count + sx;
                    let gy = cy * sub_count + sy;
                    let roll = hash2d(gx, gy);
                    let near_edge = (chunk_x0 + (sx as f64) * decor_grid + decor_grid * 0.5).abs()
                        > catalog.constants.world_half_size - 680.0
                        || (chunk_y0 + (sy as f64) * decor_grid + decor_grid * 0.5).abs()
                            > catalog.constants.world_half_size - 680.0;
                    if roll > if near_edge { 0.56 } else { 0.42 } {
                        continue;
                    }
                    let lx = (sx as f64) * decor_grid
                        + 12.0
                        + hash2d(gx * 19 + 7, gy * 37 - 11) * (decor_grid - 24.0);
                    let ly = (sy as f64) * decor_grid
                        + 12.0
                        + hash2d(gx * 43 - 5, gy * 29 + 13) * (decor_grid - 24.0);
                    let wx = chunk_x0 + lx;
                    let wy = chunk_y0 + ly;
                    if !is_clear_decor_spot(catalog, wx, wy, wall_inset) {
                        continue;
                    }
                    let kind_roll = hash2d(gx * 53 - 3, gy * 71 + 17);
                    let scale = 0.82 + hash2d(gx * 83 + 11, gy * 61 - 19) * 0.44;
                    append_decor_prop(&mut mb, wx, wy, kind_roll, scale);
                }
            }
        }
    }

    // 4. Булыжные дороги с плитами мощения (отсечённые по макро-чанку)
    let paver_col = lerp_color(THEME.world.road_highlight, Color::srgb_u8(0xD4, 0xC3, 0x9D), 0.42);
    for road in &catalog.road_segments {
        if road.x2 < macro_min_x - 18.0
            || road.x1 > macro_max_x + 18.0
            || road.y2 < macro_min_y - 18.0
            || road.y1 > macro_max_y + 18.0
        {
            continue;
        }
        let rx1 = road.x1.max(macro_min_x);
        let rx2 = road.x2.min(macro_max_x);
        let ry1 = road.y1.max(macro_min_y);
        let ry2 = road.y2.min(macro_max_y);
        if rx2 <= rx1 || ry2 <= ry1 {
            continue;
        }

        push_ground_rect(&mut mb, rx1 - 4.0, ry1 - 2.0, rx2 + 4.0, ry2 + 6.0, -0.020, THEME.world.road_shadow);
        push_ground_rect(&mut mb, rx1, ry1, rx2, ry2, -0.015, THEME.world.road_cobble);
        if (road.x2 - road.x1) > 16.0 && (road.y2 - road.y1) > 16.0 {
            let ix1 = (road.x1 + 8.0).max(macro_min_x);
            let ix2 = (road.x2 - 8.0).min(macro_max_x);
            let iy1 = (road.y1 + 8.0).max(macro_min_y);
            let iy2 = (road.y2 - 8.0).min(macro_max_y);
            if ix2 > ix1 && iy2 > iy1 {
                push_ground_rect(&mut mb, ix1, iy1, ix2, iy2, -0.011, THEME.world.road_highlight);
            }
        }

        // Каменные плиты мощения внутри полотна
        let step = 56.0;
        let gx0 = ((road.x1.max(macro_min_x) / step).floor() as i32) * (step as i32);
        let gy0 = ((road.y1.max(macro_min_y) / step).floor() as i32) * (step as i32);
        let gx1 = road.x2.min(macro_max_x);
        let gy1 = road.y2.min(macro_max_y);
        let mut gy = gy0 as f64;
        while gy <= gy1 {
            let row_idx = (gy / step).round() as i32;
            let stagger = if (row_idx & 1) == 1 { 26.0 } else { 0.0 };
            let mut gx = (gx0 as f64) - step;
            while gx <= gx1 + step {
                let col_idx = (gx / step).round() as i32;
                if ((col_idx + row_idx) & 1) != 0 {
                    let px1 = (gx + stagger + 4.0).max(road.x1 + 6.0).max(macro_min_x);
                    let py1 = (gy + 4.0).max(road.y1 + 6.0).max(macro_min_y);
                    let px2 = (gx + stagger + 46.0).min(road.x2 - 6.0).min(macro_max_x);
                    let py2 = (gy + 40.0).min(road.y2 - 6.0).min(macro_max_y);
                    if px2 > px1 + 4.0 && py2 > py1 + 4.0 {
                        push_ground_rect(&mut mb, px1, py1, px2, py2, -0.007, paver_col);
                    }
                }
                gx += step;
            }
            gy += step;
        }
    }

    mb.build()
}

/// Строит 3D-террасу центральной площади улья `HIVE_PLAZA` (`world.ts` L290–392).
pub fn build_hive_plaza_mesh(catalog: &GameCatalog) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let p = &catalog.constants.hive_plaza;
    let x1 = p.cx - p.half_w;
    let x2 = p.cx + p.half_w;
    let y1 = p.cy - p.half_h;
    let y2 = p.cy + p.half_h;
    let s = SIM_TO_WORLD;

    push_ground_rect(&mut mb, x1 - 6.0, y1 + 14.0, x2 + 6.0, y2 + 22.0, -0.014, THEME.world.plaza_shadow);
    mb.push_box(
        sim_to_world_xz(p.cx, p.cy + 6.0, 0.02),
        Vec3::new((p.half_w * 2.0) as f32 * s, 0.14, (p.half_h * 2.0) as f32 * s),
        THEME.world.plaza_skirt,
    );
    mb.push_box(
        sim_to_world_xz(p.cx, p.cy, 0.06),
        Vec3::new((p.half_w * 2.0) as f32 * s, 0.10, (p.half_h * 2.0) as f32 * s),
        THEME.world.plaza_surface,
    );
    push_ground_rect(&mut mb, x1 + 14.0, y1 + 14.0, x2 - 14.0, y2 - 14.0, 0.116, THEME.world.plaza_trim);

    // Плиточная сетка известняка
    let seam_col = lerp_color(THEME.world.plaza_trim, Color::srgb_u8(0xD4, 0xC3, 0x9D), 0.34);
    let mut px = -p.half_w + 90.0;
    while px < p.half_w {
        push_world_segment_bar(&mut mb, p.cx + px, y1 + 16.0, p.cx + px, y2 - 16.0, 0.120, 2.0, 0.5, seam_col);
        px += 90.0;
    }
    let mut py = -p.half_h + 75.0;
    while py < p.half_h {
        push_world_segment_bar(&mut mb, x1 + 16.0, p.cy + py, x2 - 16.0, p.cy + py, 0.120, 2.0, 0.5, seam_col);
        py += 75.0;
    }

    // Центральная гексагональная мозаика под зоной конвертации
    let hex_col = lerp_color(THEME.world.plaza_trim, Color::srgb_u8(0xF5, 0x9E, 0x0B), 0.14);
    let center = sim_to_world_xz(p.pad_x, p.pad_y, 0.124);
    for i in 0..6usize {
        let a0 = (i as f64) / 6.0 * std::f64::consts::TAU;
        let a1 = ((i + 1) as f64) / 6.0 * std::f64::consts::TAU;
        let v0 = sim_to_world_xz(p.pad_x + a0.cos() * 145.0, p.pad_y + a0.sin() * 84.0, 0.124);
        let v1 = sim_to_world_xz(p.pad_x + a1.cos() * 145.0, p.pad_y + a1.sin() * 84.0, 0.124);
        mb.push_tri_oriented(center, v1, v0, Vec3::Y, hex_col);
    }

    // Угловые каменные тумбы
    for &(bx, by) in &[
        (x1 + 26.0, y1 + 26.0),
        (x2 - 26.0, y1 + 26.0),
        (x1 + 26.0, y2 - 26.0),
        (x2 - 26.0, y2 - 26.0),
    ] {
        let xz = Vec2::new((bx as f32) * s, (by as f32) * s);
        mb.push_tapered_cylinder(xz, 0.11, 0.42, 12.0 * s, 10.5 * s, 10, THEME.world.plaza_skirt, true);
        mb.push_tapered_cylinder(xz, 0.42, 0.62, 10.0 * s, 9.0 * s, 10, THEME.world.plaza_surface, true);
        mb.push_oriented_ellipsoid(
            Vec3::new(xz.x, 0.72, xz.y),
            Vec3::splat(5.5 * s),
            0.0,
            0.0,
            0.0,
            2,
            8,
            THEME.world.plaza_steps_light,
        );
    }

    // Южные и северные ступени
    mb.push_box(
        sim_to_world_xz(0.0, y2 + 1.0, 0.04),
        Vec3::new(128.0 * s, 0.12, 26.0 * s),
        THEME.world.plaza_steps,
    );
    mb.push_box(
        sim_to_world_xz(0.0, y2 - 6.0, 0.09),
        Vec3::new(116.0 * s, 0.10, 12.0 * s),
        THEME.world.plaza_steps_light,
    );
    mb.push_box(
        sim_to_world_xz(0.0, y1 - 1.0, 0.04),
        Vec3::new(128.0 * s, 0.12, 22.0 * s),
        THEME.world.plaza_steps,
    );
    mb.push_box(
        sim_to_world_xz(0.0, y1 + 5.0, 0.09),
        Vec3::new(116.0 * s, 0.10, 10.0 * s),
        THEME.world.plaza_steps_light,
    );

    mb.build()
}

/// Строит мраморный подиум Храма Ветра (`world.ts` L394–412).
pub fn build_wind_shrine_dais_mesh(catalog: &GameCatalog) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let ws = &catalog.wind_shrine.wind_shrine_pos;
    let s = SIM_TO_WORLD;
    let xz = Vec2::new((ws.x as f32) * s, (ws.y as f32) * s);

    push_ellipse_disc(&mut mb, ws.x, ws.y + 18.0, -0.010, 126.0, 78.0, 24, THEME.world.wind_shrine_shadow);
    // Сплющенные эллиптические мраморные ярусы (масштабируем по X/Z через push_ellipse_disc + стенки)
    push_ellipse_disc(&mut mb, ws.x, ws.y + 12.0, 0.04, 116.0, 70.0, 24, THEME.world.wind_shrine_marble_shade);
    push_ellipse_disc(&mut mb, ws.x, ws.y + 4.0, 0.10, 112.0, 66.0, 24, THEME.world.wind_shrine_marble);
    mb.push_tapered_cylinder(xz, 0.0, 0.10, 70.0 * s, 68.0 * s, 20, THEME.world.wind_shrine_marble_shade, true);

    mb.build()
}

/// Строит полный статический 3D-комплекс поля: лужайку (или альпийский рельеф `mountain_top`),
/// бордюры, ограды с воротами, столбики, паутину, 7 `FieldLandmark`, декор углов и деревянную табличку
/// (`world.ts` L414–866, L1060–1960).
pub fn build_field_structure_mesh(catalog: &GameCatalog, field: &FieldDef) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    let rx = field.cx - field.half_w;
    let ry = field.cy - field.half_h;
    let rw = field.half_w * 2.0;
    let rh = field.half_h * 2.0;
    let r_right = field.cx + field.half_w;
    let r_bot = field.cy + field.half_h;

    // 1. Тень и бордюр поля
    push_ground_rect(&mut mb, rx - 18.0, ry - 4.0, r_right + 18.0, r_bot + 24.0, -0.012, THEME.world.field_shadow);
    let (curb_side, curb_top) = if field.id == FieldId::MountainTop {
        (THEME.world.curb_mountain, THEME.world.curb_mountain_top)
    } else {
        (THEME.world.curb_timber, THEME.world.curb_timber_top)
    };
    mb.push_box(
        sim_to_world_xz(field.cx, field.cy + 4.0, 0.04),
        Vec3::new(((rw + 24.0) as f32) * s, 0.16, ((rh + 20.0) as f32) * s),
        curb_side,
    );
    push_ground_rect(&mut mb, rx - 12.0, ry - 9.0, r_right + 12.0, r_bot + 8.0, 0.125, curb_top);

    // 2. Поверхность лужайки (специальный рельеф Mountain Top или полосы поля)
    let (col_a, col_b) = field_lawn_palette(field.id);
    if field.id == FieldId::MountainTop {
        // Градиент высоты: север -> альпийский снег, центр -> скалы, юг -> луг
        let stops: &[(f64, Color)] = &[
            (0.0, Color::srgb_u8(0xE2, 0xEC, 0xF5)),
            (0.24, Color::srgb_u8(0xC8, 0xD8, 0xE6)),
            (0.38, Color::srgb_u8(0x87, 0x9C, 0xB0)),
            (0.64, Color::srgb_u8(0x6E, 0x85, 0x94)),
            (0.76, Color::srgb_u8(0x5D, 0x8A, 0x63)),
            (1.0, Color::srgb_u8(0x4D, 0x8E, 0x52)),
        ];
        let bands = 16usize;
        for bi in 0..bands {
            let t0 = (bi as f64) / (bands as f64);
            let t1 = ((bi + 1) as f64) / (bands as f64);
            let tm = (t0 + t1) * 0.5;
            let mut band_col = stops[stops.len() - 1].1;
            for w_idx in 0..(stops.len() - 1) {
                if tm >= stops[w_idx].0 && tm <= stops[w_idx + 1].0 {
                    let frac = ((tm - stops[w_idx].0) / (stops[w_idx + 1].0 - stops[w_idx].0)) as f32;
                    band_col = lerp_color(stops[w_idx].1, stops[w_idx + 1].1, frac);
                    break;
                }
            }
            push_ground_rect(&mut mb, rx - 4.0, ry + rh * t0, r_right + 4.0, ry + rh * t1, 0.132, band_col);
        }

        // Детерминированные снежные пятна на верхних террасах
        for sy in 0..11 {
            for sx in 0..14 {
                let r = hash2d(sx * 31 + 17, sy * 47 + 91);
                let elev = 1.0 - (sy as f64) / 10.0;
                if r > 0.25 + elev * 0.55 {
                    continue;
                }
                let px = rx + 65.0 + (((sx as f64) + 0.35 * hash2d(sx + 5, sy * 11)) / 14.0) * (rw - 130.0);
                let py = ry + 45.0 + (((sy as f64) + 0.3 * hash2d(sx * 13, sy + 7)) / 11.0) * (rh * 0.78);
                let rad_x = 24.0 + hash2d(sx * 19, sy * 23) * (26.0 + elev * 24.0);
                let rad_y = rad_x * 0.48;
                let snow_c = if elev > 0.55 {
                    Color::srgb_u8(0xF8, 0xFA, 0xFC)
                } else {
                    Color::srgb_u8(0xE8, 0xF0, 0xF7)
                };
                push_ellipse_disc(&mut mb, px, py, 0.140, rad_x, rad_y, 10, snow_c);
            }
        }

        // 3 террасированные подпорные стены с лестничными проходами
        let terraces = [(0.68_f64, 110.0_f64, false), (0.38, -115.0, true), (0.16, 55.0, true)];
        for &(y_frac, gate_off, snow_cap) in &terraces {
            let ty = ry + rh * y_frac;
            let pass_x = field.cx + gate_off;
            let pass_half = 66.0;
            for &(seg_start, seg_end) in &[(rx - 6.0, pass_x - pass_half), (pass_x + pass_half, r_right + 6.0)] {
                if seg_end <= seg_start {
                    continue;
                }
                let seg_cx = (seg_start + seg_end) * 0.5;
                let sw = ((seg_end - seg_start) as f32) * s;
                mb.push_box(
                    sim_to_world_xz(seg_cx, ty + 4.0, 0.32),
                    Vec3::new(sw, 0.38, 20.0 * s),
                    Color::srgb_u8(0x47, 0x55, 0x69),
                );
                mb.push_box(
                    sim_to_world_xz(seg_cx, ty + 2.0, 0.54),
                    Vec3::new(sw, 0.08, 22.0 * s),
                    if snow_cap {
                        Color::srgb_u8(0xE2, 0xE8, 0xF0)
                    } else {
                        Color::srgb_u8(0x94, 0xA3, 0xB8)
                    },
                );
            }
            for step in 0..3 {
                let sy = ty - 6.0 + (step as f64) * 8.0;
                mb.push_box(
                    sim_to_world_xz(pass_x, sy, 0.24 - (step as f32) * 0.05),
                    Vec3::new(84.0 * s, 0.10, 7.0 * s),
                    Color::srgb_u8(0xCB, 0xD5, 0xE1),
                );
            }
        }

        // Извилистая горная тропа от южных ворот к вершине
        let trail_pts = [
            (field.cx, r_bot + 10.0),
            (field.cx + 185.0, ry + rh * 0.84),
            (field.cx + 110.0, ry + rh * 0.68),
            (field.cx - 140.0, ry + rh * 0.53),
            (field.cx - 115.0, ry + rh * 0.38),
            (field.cx + 95.0, ry + rh * 0.27),
            (field.cx + 55.0, ry + rh * 0.16),
            (field.cx, ry + 112.0),
        ];
        for seg in trail_pts.windows(2) {
            push_world_segment_bar(
                &mut mb,
                seg[0].0,
                seg[0].1,
                seg[1].0,
                seg[1].1,
                0.150,
                46.0,
                2.0,
                Color::srgb_u8(0x94, 0xA3, 0xB8),
            );
            push_world_segment_bar(
                &mut mb,
                seg[0].0,
                seg[0].1,
                seg[1].0,
                seg[1].1,
                0.158,
                32.0,
                1.5,
                Color::srgb_u8(0xCB, 0xD5, 0xE1),
            );
        }

        // Периметральные скалы и пик-каирн с флагом на вершине
        let push_crag = |mb: &mut ColorMeshBuilder, cx_l: f64, cy_l: f64, sz: f64, snowy: bool| {
            let xz = Vec2::new((cx_l as f32) * s, (cy_l as f32) * s);
            mb.push_tapered_cylinder(xz, 0.12, (sz as f32) * 1.45 * s, (sz as f32) * s, 1.5 * s, 5, Color::srgb_u8(0x47, 0x55, 0x69), true);
            if snowy {
                mb.push_tapered_cylinder(
                    xz,
                    (sz as f32) * 0.85 * s,
                    (sz as f32) * 1.48 * s,
                    (sz as f32) * 0.44 * s,
                    0.8 * s,
                    5,
                    Color::srgb_u8(0xF8, 0xFA, 0xFC),
                    true,
                );
            }
        };
        for i in 0..12 {
            let y_off = ry + 65.0 + (i as f64) * 108.0;
            let snowy = i < 7;
            push_crag(&mut mb, rx + 20.0, y_off, 22.0 + hash2d(i * 17, 101) * 14.0, snowy);
            push_crag(&mut mb, r_right - 20.0, y_off, 22.0 + hash2d(i * 23, 202) * 14.0, snowy);
        }
        for i in 0..14 {
            let x_off = rx + 85.0 + (i as f64) * 140.0;
            push_crag(&mut mb, x_off, ry + 26.0, 24.0 + hash2d(i * 31, 303) * 14.0, true);
        }

        // Каирн и флаг на вершине
        let fx = field.cx;
        let fy = ry + 88.0;
        let cairn_xz = Vec2::new((fx as f32) * s, (fy as f32) * s);
        mb.push_tapered_cylinder(cairn_xz, 0.13, 0.60, 28.0 * s, 20.0 * s, 10, Color::srgb_u8(0x64, 0x74, 0x8B), true);
        mb.push_tapered_cylinder(cairn_xz, 0.60, 0.92, 20.0 * s, 12.0 * s, 10, Color::srgb_u8(0xCB, 0xD5, 0xE1), true);
        mb.push_tapered_cylinder(cairn_xz, 0.90, 3.20, 2.2 * s, 1.8 * s, 6, Color::srgb_u8(0xF8, 0xFA, 0xFC), true);
        mb.push_box(Vec3::new(cairn_xz.x + 21.0 * s, 2.55, cairn_xz.y), Vec3::new(40.0 * s, 18.0 * s, 2.5 * s), Color::srgb_u8(0xE1, 0x1D, 0x48));
        mb.push_oriented_ellipsoid(Vec3::new(cairn_xz.x, 3.30, cairn_xz.y), Vec3::splat(4.4 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xFA, 0xCC, 0x15));
    } else {
        push_ground_rect(&mut mb, rx - 4.0, ry - 4.0, r_right + 4.0, r_bot + 4.0, 0.132, col_a);
        let stripe_w = 54.0;
        let mut sx_w = (rx / stripe_w).floor() * stripe_w;
        while sx_w < r_right + stripe_w {
            let sx1 = sx_w.max(rx - 4.0);
            let sx2 = (sx_w + stripe_w).min(r_right + 4.0);
            if sx2 > sx1 {
                push_ground_rect(&mut mb, sx1, ry - 4.0, sx2, r_bot + 4.0, 0.136, col_b);
            }
            sx_w += stripe_w * 2.0;
        }
    }

    // 3. Двойная ограда по периметру с воротами и столбиками
    let f_top = ry - 13.0;
    let f_bot = r_bot + 13.0;
    let f_left = rx - 13.0;
    let f_right = r_right + 13.0;
    let gate_half = 56.0;
    let accent = parse_theme_color_or(&field.accent_color, THEME.ui.gold);
    let rail_col = match field.id {
        FieldId::MountainTop => THEME.world.rail_mountain,
        FieldId::PineTree => THEME.world.rail_pine,
        _ => THEME.world.rail_default,
    };

    for &(x1, y1, x2, y2) in &[
        (f_left, f_top, field.cx - gate_half, f_top),
        (field.cx + gate_half, f_top, f_right, f_top),
        (f_left, f_bot, field.cx - gate_half, f_bot),
        (field.cx + gate_half, f_bot, f_right, f_bot),
        (f_left, f_top, f_left, field.cy - gate_half),
        (f_left, field.cy + gate_half, f_left, f_bot),
        (f_right, f_top, f_right, field.cy - gate_half),
        (f_right, field.cy + gate_half, f_right, f_bot),
    ] {
        push_world_segment_bar(&mut mb, x1, y1, x2, y2, 0.34, 4.5, 3.6, rail_col);
        push_world_segment_bar(&mut mb, x1, y1, x2, y2, 0.58, 5.2, 4.2, rail_col);
    }

    let push_post = |mb: &mut ColorMeshBuilder, px: f64, py: f64, corner: bool| {
        let xz = Vec2::new((px as f32) * s, (py as f32) * s);
        let r = if corner { 6.0 * s } else { 5.0 * s };
        let h = if corner { 1.05 } else { 0.90 };
        mb.push_tapered_cylinder(xz, 0.12, h, r, r * 0.92, 8, THEME.world.post_body, true);
        mb.push_tapered_cylinder(xz, h - 0.18, h + 0.08, r * 1.12, r * 1.05, 8, THEME.world.post_top, true);
        mb.push_oriented_ellipsoid(
            Vec3::new(xz.x, h + 0.12, xz.y),
            Vec3::splat(if corner { 3.2 * s } else { 2.4 * s }),
            0.0,
            0.0,
            0.0,
            2,
            6,
            accent,
        );
    };
    push_post(&mut mb, f_left, f_top, true);
    push_post(&mut mb, f_right, f_top, true);
    push_post(&mut mb, f_left, f_bot, true);
    push_post(&mut mb, f_right, f_bot, true);
    let mut px = f_left + 76.0;
    while px <= f_right - 76.0 {
        if (px - field.cx).abs() >= gate_half + 6.0 {
            push_post(&mut mb, px, f_top, false);
            push_post(&mut mb, px, f_bot, false);
        }
        px += 76.0;
    }
    let mut py = f_top + 76.0;
    while py <= f_bot - 76.0 {
        if (py - field.cy).abs() >= gate_half + 6.0 {
            push_post(&mut mb, f_left, py, false);
            push_post(&mut mb, f_right, py, false);
        }
        py += 76.0;
    }
    for &(gx, gy) in &[
        (field.cx - gate_half, f_top),
        (field.cx + gate_half, f_top),
        (field.cx - gate_half, f_bot),
        (field.cx + gate_half, f_bot),
        (f_left, field.cy - gate_half),
        (f_left, field.cy + gate_half),
        (f_right, field.cy - gate_half),
        (f_right, field.cy + gate_half),
    ] {
        push_post(&mut mb, gx, gy, true);
    }

    // Паутины в углах (Spider Field)
    if field.landmark == Some(FieldLandmark::Webs) {
        for &(wx, wy, sxd, syd) in &[
            (f_left + 6.0, f_top + 6.0, 1.0, 1.0),
            (f_right - 6.0, f_top + 6.0, -1.0, 1.0),
            (f_left + 6.0, f_bot - 6.0, 1.0, -1.0),
            (f_right - 6.0, f_bot - 6.0, -1.0, -1.0),
        ] {
            push_world_segment_bar(&mut mb, wx, wy, wx + 56.0 * sxd, wy + 16.0 * syd, 0.56, 2.0, 1.0, THEME.world.spider_web);
            push_world_segment_bar(&mut mb, wx, wy, wx + 42.0 * sxd, wy + 42.0 * syd, 0.56, 2.0, 1.0, THEME.world.spider_web);
            push_world_segment_bar(&mut mb, wx, wy, wx + 16.0 * sxd, wy + 56.0 * syd, 0.56, 2.0, 1.0, THEME.world.spider_web);
            push_world_segment_bar(&mut mb, wx + 24.0 * sxd, wy + 6.0 * syd, wx + 6.0 * sxd, wy + 24.0 * syd, 0.56, 1.8, 1.0, THEME.world.spider_web);
            push_world_segment_bar(&mut mb, wx + 42.0 * sxd, wy + 12.0 * syd, wx + 12.0 * sxd, wy + 42.0 * syd, 0.56, 1.8, 1.0, THEME.world.spider_web);
        }
    }

    // 4. Достопримечательности 7 типов (`FieldLandmark`) + угловой декор остальных полей
    append_field_landmark_props(&mut mb, field, rx, r_right, ry, r_bot);

    // 5. Деревянная табличка у главного входа (`sign_x`, `sign_y`)
    let (sign_x, sign_y) = field_sign_world_pos(field);
    let sxz = Vec2::new((sign_x as f32) * s, (sign_y as f32) * s);
    push_ellipse_disc(&mut mb, sign_x, sign_y + 13.0, 0.01, 17.0, 6.0, 12, THEME.world.sign_shadow);
    mb.push_tapered_cylinder(sxz, 0.0, 1.25, 4.5 * s, 4.0 * s, 8, THEME.world.sign_post, true);
    mb.push_box(Vec3::new(sxz.x, 1.80, sxz.y), Vec3::new(168.0 * s, 30.0 * s, 5.5 * s), THEME.world.sign_plaque_border);
    mb.push_box(Vec3::new(sxz.x, 1.80, sxz.y + 1.8 * s), Vec3::new(161.0 * s, 24.0 * s, 3.0 * s), THEME.world.sign_plaque_bg);
    let gem_col = match field.dominant_color {
        DominantColor::Mixed => THEME.world.mixed_pollen_dot,
        DominantColor::White => catalog
            .constants
            .pollen_color_meta
            .get(&PollenColor::White)
            .map_or(THEME.ui.cream_text, |m| parse_theme_color_or(&m.soft_hex, THEME.ui.cream_text)),
        DominantColor::Blue => catalog
            .constants
            .pollen_color_meta
            .get(&PollenColor::Blue)
            .map_or(THEME.ui.sky, |m| parse_theme_color_or(&m.soft_hex, THEME.ui.sky)),
        DominantColor::Red => catalog
            .constants
            .pollen_color_meta
            .get(&PollenColor::Red)
            .map_or(THEME.ui.rose, |m| parse_theme_color_or(&m.soft_hex, THEME.ui.rose)),
    };
    mb.push_oriented_ellipsoid(
        Vec3::new(sxz.x - 67.0 * s, 1.80, sxz.y + 4.2 * s),
        Vec3::splat(5.5 * s),
        0.0,
        0.0,
        0.0,
        2,
        8,
        gem_col,
    );

    mb.build()
}

fn append_field_landmark_props(
    mb: &mut ColorMeshBuilder,
    field: &FieldDef,
    f_left: f64,
    f_right: f64,
    f_top: f64,
    f_bot: f64,
) {
    let s = SIM_TO_WORLD;
    match field.landmark {
        Some(FieldLandmark::Stump) => {
            let sx = field.cx;
            let sy = f_top - 54.0;
            let xz = Vec2::new((sx as f32) * s, (sy as f32) * s);
            push_ellipse_disc(mb, sx, sy + 24.0, 0.01, 82.0, 26.0, 18, THEME.world.stump_shadow);
            for ang in [-2.4_f32, -0.7, 0.7, 2.4] {
                mb.push_oriented_ellipsoid(
                    Vec3::new(xz.x + ang.cos() * 46.0 * s, 0.25, xz.y + ang.sin() * 16.0 * s),
                    Vec3::new(22.0 * s, 8.0 * s, 10.0 * s),
                    ang * 0.35,
                    0.0,
                    0.0,
                    2,
                    8,
                    Color::srgb_u8(0x7C, 0x4A, 0x22),
                );
            }
            mb.push_tapered_cylinder(xz, 0.0, 2.25, 56.0 * s, 46.0 * s, 16, THEME.world.stump_bark, true);
            mb.push_tapered_cylinder(xz, 2.22, 2.34, 48.0 * s, 48.0 * s, 16, THEME.world.stump_top, true);
            mb.push_ring_band(Vec3::new(xz.x, 2.36, xz.y), 31.0 * s, 35.0 * s, 0.04, 16, THEME.world.stump_ring);
            mb.push_ring_band(Vec3::new(xz.x, 2.36, xz.y), 16.0 * s, 19.5 * s, 0.04, 12, THEME.world.stump_ring);
            mb.push_oriented_ellipsoid(Vec3::new(xz.x - 28.0 * s, 0.85, xz.y + 20.0 * s), Vec3::new(14.0 * s, 6.0 * s, 8.0 * s), -0.2, 0.0, 0.0, 2, 7, Color::srgb_u8(0x4A, 0xDE, 0x80));
            mb.push_oriented_ellipsoid(Vec3::new(xz.x + 38.0 * s, 1.45, xz.y + 8.0 * s), Vec3::new(10.0 * s, 4.5 * s, 6.0 * s), 0.1, 0.0, 0.0, 2, 7, Color::srgb_u8(0xFA, 0xCC, 0x15));
        }
        Some(FieldLandmark::Pine) => {
            for &(px, py) in &[
                (f_left - 52.0, f_top - 28.0),
                (f_right + 52.0, f_top - 28.0),
                (f_left - 52.0, f_bot + 28.0),
                (f_right + 52.0, f_bot + 28.0),
            ] {
                let xz = Vec2::new((px as f32) * s, (py as f32) * s);
                push_ellipse_disc(mb, px, py + 18.0, 0.01, 34.0, 12.0, 12, THEME.world.pine_shadow);
                mb.push_tapered_cylinder(xz, 0.0, 1.25, 8.0 * s, 7.0 * s, 8, THEME.world.pine_trunk, true);
                mb.push_tapered_cylinder(xz, 0.90, 2.60, 34.0 * s, 2.0 * s, 8, Color::srgb_u8(0x23, 0x6B, 0x43), true);
                mb.push_tapered_cylinder(xz, 1.90, 3.55, 28.0 * s, 1.8 * s, 8, THEME.world.pine_foliage, true);
                mb.push_tapered_cylinder(xz, 2.85, 4.35, 20.0 * s, 1.0 * s, 8, THEME.world.pine_foliage_light, true);
            }
        }
        Some(FieldLandmark::Mountain) => {
            for &(mx, my, sc) in &[
                (f_left - 56.0, f_top - 24.0, 1.0_f32),
                (f_right + 56.0, f_top - 24.0, 1.0),
                (field.cx, f_top - 54.0, 1.25),
            ] {
                let xz = Vec2::new((mx as f32) * s, (my as f32) * s);
                push_ellipse_disc(mb, mx, my + 14.0, 0.01, 48.0 * (sc as f64), 14.0 * (sc as f64), 12, THEME.world.mountain_shadow);
                mb.push_tapered_cylinder(xz + Vec2::new(22.0 * s * sc, 0.0), 0.0, 2.35 * sc, 24.0 * s * sc, 1.2 * s, 6, Color::srgb_u8(0x64, 0x74, 0x8B), true);
                mb.push_tapered_cylinder(xz, 0.0, 3.60 * sc, 44.0 * s * sc, 2.0 * s, 6, THEME.world.mountain_rock, true);
                mb.push_tapered_cylinder(xz, 2.20 * sc, 3.64 * sc, 19.0 * s * sc, 1.2 * s, 6, THEME.world.mountain_snow, true);
            }
            for &(sx_p, sy_p) in &[
                (f_left - 52.0, field.cy),
                (f_right + 52.0, field.cy),
                (f_left - 50.0, f_bot + 24.0),
                (f_right + 50.0, f_bot + 24.0),
            ] {
                let xz = Vec2::new((sx_p as f32) * s, (sy_p as f32) * s);
                push_ellipse_disc(mb, sx_p, sy_p + 16.0, 0.01, 26.0, 9.0, 10, THEME.world.mountain_shadow);
                mb.push_tapered_cylinder(xz, 0.0, 2.40, 20.0 * s, 1.2 * s, 6, Color::srgb_u8(0x1E, 0x5B, 0x43), true);
                mb.push_tapered_cylinder(xz, 1.30, 2.42, 10.0 * s, 0.8 * s, 6, THEME.world.mountain_snow, true);
            }
            for &(rx_p, ry_p) in &[(f_left - 48.0, field.cy - 280.0), (f_right + 48.0, field.cy + 280.0)] {
                let xz = Vec2::new((rx_p as f32) * s, (ry_p as f32) * s);
                mb.push_oriented_ellipsoid(Vec3::new(xz.x, 0.45, xz.y), Vec3::new(16.0 * s, 10.0 * s, 11.0 * s), -0.2, 0.0, 0.0, 2, 8, THEME.world.mountain_rock);
                mb.push_box(Vec3::new(xz.x + 8.0 * s, 0.25, xz.y + 4.0 * s), Vec3::new(14.0 * s, 5.0 * s, 5.0 * s), Color::srgb_u8(0x78, 0x35, 0x0F));
            }
        }
        Some(FieldLandmark::Cactus) => {
            for &(cx_p, cy_p) in &[
                (f_left - 46.0, f_top - 20.0),
                (f_right + 46.0, f_top - 20.0),
                (f_left - 46.0, f_bot + 20.0),
                (f_right + 46.0, f_bot + 20.0),
            ] {
                let xz = Vec2::new((cx_p as f32) * s, (cy_p as f32) * s);
                push_ellipse_disc(mb, cx_p, cy_p + 15.0, 0.01, 26.0, 9.0, 10, THEME.world.pine_shadow);
                mb.push_tapered_cylinder(xz, 0.0, 2.95, 9.5 * s, 8.8 * s, 10, THEME.world.cactus_body, true);
                mb.push_box(Vec3::new(xz.x - 13.0 * s, 1.45, xz.y), Vec3::new(14.0 * s, 8.0 * s, 7.5 * s), Color::srgb_u8(0x15, 0x80, 0x3D));
                mb.push_box(Vec3::new(xz.x - 17.5 * s, 2.05, xz.y), Vec3::new(9.0 * s, 18.0 * s, 8.0 * s), Color::srgb_u8(0x15, 0x80, 0x3D));
                mb.push_box(Vec3::new(xz.x + 13.0 * s, 1.25, xz.y), Vec3::new(14.0 * s, 8.0 * s, 7.5 * s), Color::srgb_u8(0x15, 0x80, 0x3D));
                mb.push_box(Vec3::new(xz.x + 17.5 * s, 1.85, xz.y), Vec3::new(9.0 * s, 19.0 * s, 8.0 * s), Color::srgb_u8(0x15, 0x80, 0x3D));
                for &(ox, oz) in &[(-3.0_f32, 0.0_f32), (3.0, 0.0), (0.0, -3.0)] {
                    mb.push_oriented_ellipsoid(Vec3::new(xz.x + ox * s, 3.10, xz.y + oz * s), Vec3::splat(4.2 * s), 0.0, 0.0, 0.0, 2, 6, THEME.world.cactus_bloom);
                }
                mb.push_oriented_ellipsoid(Vec3::new(xz.x, 3.25, xz.y), Vec3::splat(2.8 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xFD, 0xE0, 0x47));
            }
        }
        Some(FieldLandmark::Coconut) => {
            for &(px, py) in &[
                (f_left - 50.0, f_top - 18.0),
                (f_right + 50.0, f_top - 18.0),
                (f_left - 50.0, f_bot + 24.0),
                (f_right + 50.0, f_bot + 24.0),
            ] {
                let xz = Vec2::new((px as f32) * s, (py as f32) * s);
                push_ellipse_disc(mb, px, py + 17.0, 0.01, 30.0, 10.0, 10, THEME.world.pine_shadow);
                mb.push_tapered_cylinder(xz, 0.0, 1.45, 7.0 * s, 5.5 * s, 8, THEME.world.coconut_trunk, true);
                mb.push_tapered_cylinder(xz + Vec2::new(2.0 * s, 0.0), 1.40, 2.85, 5.5 * s, 4.2 * s, 8, THEME.world.coconut_trunk, true);
                let top = Vec3::new(xz.x + 2.0 * s, 2.90, xz.y);
                for f_idx in 0..6usize {
                    let ang = (f_idx as f32) / 6.0 * std::f32::consts::TAU - 0.25;
                    let col = if f_idx % 2 == 0 { THEME.world.coconut_frond } else { Color::srgb_u8(0x16, 0xA3, 0x4A) };
                    mb.push_oriented_ellipsoid(
                        top + Vec3::new(ang.cos() * 20.0 * s, -0.05, ang.sin() * 14.0 * s),
                        Vec3::new(22.0 * s, 3.5 * s, 8.0 * s),
                        -ang,
                        0.22,
                        0.0,
                        2,
                        8,
                        col,
                    );
                }
                for &(ox, oz, r) in &[(-3.0_f32, 3.0_f32, 5.0_f32), (6.0, 2.0, 5.0), (2.0, -3.0, 4.8)] {
                    mb.push_oriented_ellipsoid(top + Vec3::new(ox * s, -0.35, oz * s), Vec3::splat(r * s), 0.0, 0.0, 0.0, 2, 7, THEME.world.coconut_fruit);
                }
            }
        }
        Some(FieldLandmark::Pepper) => {
            for &(px, py) in &[
                (f_left - 46.0, f_top - 22.0),
                (f_right + 46.0, f_top - 22.0),
                (f_left - 46.0, f_bot + 22.0),
                (f_right + 46.0, f_bot + 22.0),
            ] {
                let xz = Vec2::new((px as f32) * s, (py as f32) * s);
                push_ellipse_disc(mb, px, py + 14.0, 0.01, 28.0, 9.5, 10, THEME.world.pine_shadow);
                for &(ox, oy, oz, r, col) in &[
                    (-10.0_f32, 0.55_f32, 0.0_f32, 13.0_f32, Color::srgb_u8(0x14, 0x53, 0x2D)),
                    (10.0, 0.55, 0.0, 13.0, Color::srgb_u8(0x14, 0x53, 0x2D)),
                    (-7.0, 0.90, 2.0, 12.5, THEME.world.pepper_bush),
                    (7.0, 0.90, 2.0, 12.5, THEME.world.pepper_bush),
                    (0.0, 1.35, 0.0, 14.0, THEME.world.pepper_bush),
                ] {
                    mb.push_oriented_ellipsoid(Vec3::new(xz.x + ox * s, oy, xz.y + oz * s), Vec3::splat(r * s), 0.0, 0.0, 0.0, 2, 8, col);
                }
                for &(ox, oy, oz, pcol) in &[
                    (-9.0_f32, 0.85_f32, 10.0_f32, THEME.world.pepper_pod),
                    (8.0, 0.95, 10.0, THEME.world.pepper_pod),
                    (0.0, 1.45, 11.0, THEME.world.pepper_pod_hot),
                ] {
                    mb.push_oriented_ellipsoid(Vec3::new(xz.x + ox * s, oy, xz.y + oz * s), Vec3::new(4.8 * s, 9.0 * s, 4.8 * s), 0.0, 0.0, 0.25, 2, 7, pcol);
                }
            }
        }
        _ => append_non_landmark_field_corners(mb, field.id, f_left, f_right, f_top, f_bot),
    }
}

fn append_non_landmark_field_corners(
    mb: &mut ColorMeshBuilder,
    field_id: FieldId,
    f_left: f64,
    f_right: f64,
    f_top: f64,
    f_bot: f64,
) {
    let s = SIM_TO_WORLD;
    let corners = [
        (f_left - 42.0, f_top - 18.0),
        (f_right + 42.0, f_top - 18.0),
        (f_left - 42.0, f_bot + 20.0),
        (f_right + 42.0, f_bot + 20.0),
    ];

    match field_id {
        FieldId::Dandelion => {
            for &(dx, dy) in &corners {
                let xz = Vec2::new((dx as f32) * s, (dy as f32) * s);
                mb.push_tapered_cylinder(xz, 0.0, 1.45, 2.2 * s, 1.8 * s, 6, Color::srgb_u8(0x15, 0x80, 0x3D), true);
                for dir in [-1.0_f32, 1.0] {
                    mb.push_oriented_ellipsoid(
                        Vec3::new(xz.x + dir * 8.0 * s, 0.28, xz.y + 3.0 * s),
                        Vec3::new(8.5 * s, 2.5 * s, 4.0 * s),
                        0.0,
                        0.0,
                        dir * 0.35,
                        2,
                        6,
                        Color::srgb_u8(0x22, 0xC5, 0x5E),
                    );
                }
                mb.push_oriented_ellipsoid(Vec3::new(xz.x, 1.75, xz.y), Vec3::splat(13.0 * s), 0.0, 0.0, 0.0, 3, 10, Color::srgb_u8(0xFF, 0xFC, 0xF0));
            }
        }
        FieldId::Sunflower => {
            for &(sx, sy) in &corners {
                let xz = Vec2::new((sx as f32) * s, (sy as f32) * s);
                mb.push_tapered_cylinder(xz, 0.0, 1.75, 2.6 * s, 2.2 * s, 6, Color::srgb_u8(0x16, 0x65, 0x34), true);
                for p in 0..10usize {
                    let ang = (p as f32) / 10.0 * std::f32::consts::TAU;
                    mb.push_oriented_ellipsoid(
                        Vec3::new(xz.x + ang.cos() * 12.0 * s, 1.80, xz.y + ang.sin() * 12.0 * s),
                        Vec3::new(6.5 * s, 2.2 * s, 3.6 * s),
                        -ang,
                        0.0,
                        0.0,
                        2,
                        6,
                        if p % 2 == 0 { Color::srgb_u8(0xFA, 0xCC, 0x15) } else { Color::srgb_u8(0xFD, 0xE0, 0x47) },
                    );
                }
                mb.push_oriented_ellipsoid(Vec3::new(xz.x, 1.88, xz.y), Vec3::new(8.5 * s, 3.5 * s, 8.5 * s), 0.0, 0.0, 0.0, 2, 8, Color::srgb_u8(0x78, 0x35, 0x0F));
            }
        }
        FieldId::Mushroom => {
            for &(mx, my, sc) in &[
                (f_left - 44.0, f_top - 18.0, 1.05_f32),
                (f_right + 44.0, f_top - 18.0, 0.95),
                (f_left - 44.0, f_bot + 22.0, 0.95),
                (f_right + 44.0, f_bot + 22.0, 1.1),
            ] {
                let xz = Vec2::new((mx as f32) * s, (my as f32) * s);
                mb.push_tapered_cylinder(xz, 0.0, 1.15 * sc, 7.5 * s * sc, 6.5 * s * sc, 8, Color::srgb_u8(0xF5, 0xEC, 0xD8), true);
                mb.push_oriented_ellipsoid(Vec3::new(xz.x, 1.35 * sc, xz.y), Vec3::new(22.0 * s * sc, 10.5 * s * sc, 22.0 * s * sc), 0.0, 0.0, 0.0, 3, 10, Color::srgb_u8(0xEF, 0x44, 0x44));
                for &(ox, oz) in &[(-9.0_f32, 6.0_f32), (8.0, -7.0), (0.0, 10.0)] {
                    mb.push_oriented_ellipsoid(Vec3::new(xz.x + ox * s * sc, 1.85 * sc, xz.y + oz * s * sc), Vec3::splat(3.5 * s * sc), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xF5, 0xEC, 0xD8));
                }
            }
        }
        FieldId::BlueFlower => {
            let pool_col = lerp_color(field_lawn_palette(field_id).0, Color::srgb_u8(0x38, 0xBD, 0xF8), 0.45);
            for &(bx, by) in &corners {
                push_ellipse_disc(mb, bx, by + 10.0, 0.02, 24.0, 12.0, 12, pool_col);
                let xz = Vec2::new((bx as f32) * s, (by as f32) * s);
                for &(ox, oy, oz) in &[(-8.0_f32, 0.45_f32, 3.0_f32), (8.0, 0.55, -2.0), (0.0, 0.85, 0.0)] {
                    mb.push_tapered_cylinder(xz + Vec2::new(ox * s, oz * s), 0.05, oy, 8.0 * s, 2.0 * s, 7, Color::srgb_u8(0x60, 0xA5, 0xFA), true);
                }
            }
        }
        FieldId::Clover => {
            for &(cx_p, cy_p) in &corners {
                let xz = Vec2::new((cx_p as f32) * s, (cy_p as f32) * s);
                for &(lx, lz) in &[(-8.0_f32, -8.0_f32), (8.0, -8.0), (-8.0, 8.0), (8.0, 8.0)] {
                    mb.push_oriented_ellipsoid(Vec3::new(xz.x + lx * s, 0.35, xz.y + lz * s), Vec3::new(8.2 * s, 2.8 * s, 8.2 * s), 0.0, 0.0, 0.0, 2, 8, Color::srgb_u8(0x22, 0xC5, 0x5E));
                }
                mb.push_oriented_ellipsoid(Vec3::new(xz.x, 0.48, xz.y), Vec3::splat(3.8 * s), 0.0, 0.0, 0.0, 2, 6, Color::srgb_u8(0xBB, 0xF7, 0xD0));
            }
        }
        FieldId::Strawberry => {
            for &(sx, sy) in &corners {
                let xz = Vec2::new((sx as f32) * s, (sy as f32) * s);
                mb.push_box(Vec3::new(xz.x, 0.45, xz.y), Vec3::new(40.0 * s, 0.90, 22.0 * s), Color::srgb_u8(0x92, 0x40, 0x0E));
                for &(bx, bz) in &[(-10.0_f32, 0.0_f32), (0.0, -3.0), (10.0, 0.0), (-5.0, 5.0), (6.0, 5.0)] {
                    mb.push_oriented_ellipsoid(Vec3::new(xz.x + bx * s, 1.05, xz.y + bz * s), Vec3::splat(5.5 * s), 0.0, 0.0, 0.0, 2, 7, Color::srgb_u8(0xF4, 0x3F, 0x5E));
                    mb.push_oriented_ellipsoid(Vec3::new(xz.x + bx * s, 1.32, xz.y + bz * s), Vec3::new(4.0 * s, 1.5 * s, 4.0 * s), 0.0, 0.0, 0.0, 2, 5, Color::srgb_u8(0x22, 0xC5, 0x5E));
                }
            }
        }
        FieldId::Bamboo => {
            for &(bx, by) in &corners {
                let xz = Vec2::new((bx as f32) * s, (by as f32) * s);
                for &(ox, h) in &[(-10.0_f32, 44.0_f32), (0.0, 52.0), (10.0, 40.0)] {
                    mb.push_tapered_cylinder(xz + Vec2::new(ox * s, 0.0), 0.0, h * s, 3.6 * s, 3.4 * s, 8, Color::srgb_u8(0x16, 0xA3, 0x4A), true);
                    mb.push_tapered_cylinder(xz + Vec2::new(ox * s, 0.0), h * 0.45 * s, (h * 0.45 + 2.0) * s, 4.0 * s, 4.0 * s, 8, Color::srgb_u8(0xBB, 0xF7, 0xD0), false);
                }
            }
        }
        FieldId::Pineapple => {
            for &(px, py) in &corners {
                let xz = Vec2::new((px as f32) * s, (py as f32) * s);
                mb.push_oriented_ellipsoid(Vec3::new(xz.x, 0.85, xz.y), Vec3::new(13.0 * s, 17.0 * s, 13.0 * s), 0.0, 0.0, 0.0, 3, 10, Color::srgb_u8(0xFA, 0xCC, 0x15));
                mb.push_tapered_cylinder(xz, 1.55, 2.60, 10.0 * s, 1.5 * s, 6, Color::srgb_u8(0x22, 0xC5, 0x5E), true);
            }
        }
        FieldId::Pumpkin => {
            for &(px, py) in &corners {
                let xz = Vec2::new((px as f32) * s, (py as f32) * s);
                mb.push_oriented_ellipsoid(Vec3::new(xz.x - 6.0 * s, 0.72, xz.y), Vec3::new(11.0 * s, 14.0 * s, 12.0 * s), 0.0, 0.0, 0.0, 2, 8, Color::srgb_u8(0xEA, 0x58, 0x0C));
                mb.push_oriented_ellipsoid(Vec3::new(xz.x + 6.0 * s, 0.72, xz.y), Vec3::new(11.0 * s, 14.0 * s, 12.0 * s), 0.0, 0.0, 0.0, 2, 8, Color::srgb_u8(0xEA, 0x58, 0x0C));
                mb.push_oriented_ellipsoid(Vec3::new(xz.x, 0.78, xz.y), Vec3::new(10.0 * s, 15.0 * s, 14.0 * s), 0.0, 0.0, 0.0, 2, 8, Color::srgb_u8(0xF9, 0x73, 0x16));
                for ex in [-5.0_f32, 5.0] {
                    mb.push_oriented_ellipsoid(Vec3::new(xz.x + ex * s, 0.96, xz.y + 12.5 * s), Vec3::splat(2.2 * s), 0.0, 0.0, 0.0, 2, 5, Color::srgb_u8(0xFE, 0xF0, 0x8A));
                }
                mb.push_tapered_cylinder(xz, 1.45, 1.90, 3.0 * s, 2.2 * s, 6, Color::srgb_u8(0x15, 0x80, 0x3D), true);
            }
        }
        FieldId::Rose => {
            for &(rx, ry) in &corners {
                let xz = Vec2::new((rx as f32) * s, (ry as f32) * s);
                for &(ox, oy, r) in &[(-10.0_f32, 0.65_f32, 13.0_f32), (10.0, 0.65, 13.0), (0.0, 1.05, 14.0)] {
                    mb.push_oriented_ellipsoid(Vec3::new(xz.x + ox * s, oy, xz.y), Vec3::splat(r * s), 0.0, 0.0, 0.0, 2, 8, Color::srgb_u8(0x14, 0x53, 0x2D));
                }
                for &(ox, oy, oz) in &[(-9.0_f32, 0.95_f32, 10.0_f32), (8.0, 1.00, 10.0), (0.0, 1.55, 8.0)] {
                    mb.push_oriented_ellipsoid(Vec3::new(xz.x + ox * s, oy, xz.y + oz * s), Vec3::splat(6.5 * s), 0.0, 0.0, 0.0, 2, 7, Color::srgb_u8(0xE1, 0x1D, 0x48));
                }
            }
        }
        FieldId::Spider => {
            for &(sx, sy) in &corners {
                let xz = Vec2::new((sx as f32) * s, (sy as f32) * s);
                mb.push_oriented_ellipsoid(Vec3::new(xz.x, 0.45, xz.y), Vec3::new(16.0 * s, 10.5 * s, 12.0 * s), 0.0, 0.0, 0.0, 2, 8, Color::srgb_u8(0x47, 0x55, 0x69));
                mb.push_oriented_ellipsoid(Vec3::new(xz.x - 3.0 * s, 0.90, xz.y), Vec3::new(8.0 * s, 4.0 * s, 5.5 * s), -0.2, 0.0, 0.0, 2, 6, Color::srgb_u8(0x64, 0x74, 0x8B));
            }
        }
        _ => {}
    }
}

#[inline]
fn field_gate_center_and_orient(field: &FieldDef) -> (f64, f64, bool) {
    let f_left = field.cx - field.half_w;
    let f_right = field.cx + field.half_w;
    let f_top = field.cy - field.half_h;
    let f_bot = field.cy + field.half_h;
    match field.gate_side {
        GateSide::North => (field.cx, f_top - 14.0, true),
        GateSide::South => (field.cx, f_bot + 14.0, true),
        GateSide::West => (f_left - 14.0, field.cy, false),
        GateSide::East => (f_right + 14.0, field.cy, false),
    }
}

#[inline]
fn field_sign_world_pos(field: &FieldDef) -> (f64, f64) {
    let (gx, gy, is_horiz) = field_gate_center_and_orient(field);
    let sign_x = if is_horiz {
        gx - 134.0
    } else {
        gx + if field.gate_side == GateSide::West { -68.0 } else { 68.0 }
    };
    let sign_y = if is_horiz {
        gy + if field.gate_side == GateSide::North { -18.0 } else { 18.0 }
    } else {
        gy - 72.0
    };
    (sign_x, sign_y)
}

/// Строит 3D-меш горшка плантатора (с индивидуальными узорами всех 6 `PlanterId`, `world.ts` L2668–2756).
pub fn build_planter_pot_mesh(catalog: &GameCatalog, planter_id: PlanterId) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    let def = catalog.planter_by_id.get(&planter_id);
    let body_col = def
        .map(|d| parse_theme_color_or(&d.color, THEME.ui.amber_warm))
        .unwrap_or(THEME.ui.amber_warm);
    let accent_col = def
        .map(|d| parse_theme_color_or(&d.accent_color, THEME.ui.gold))
        .unwrap_or(THEME.ui.gold);

    let is_clay = matches!(planter_id, PlanterId::BlueClay | PlanterId::RedClay);
    if is_clay {
        mb.push_tapered_cylinder(Vec2::ZERO, 0.0, 0.55, 11.5 * s, 19.5 * s, 12, body_col, true);
        mb.push_tapered_cylinder(Vec2::ZERO, 0.55, 1.05, 19.5 * s, 18.0 * s, 12, body_col, true);
        mb.push_tapered_cylinder(Vec2::ZERO, 0.50, 0.68, 20.2 * s, 20.2 * s, 12, accent_col, false);
        mb.push_box(Vec3::new(0.0, 0.58, 19.5 * s), Vec3::new(6.0 * s, 6.0 * s, 3.0 * s), Color::srgb_u8(0xFE, 0xF0, 0x8A));
    } else {
        mb.push_tapered_cylinder(Vec2::ZERO, 0.0, 1.05, 13.0 * s, 18.0 * s, 12, body_col, true);
        match planter_id {
            PlanterId::Candy => {
                let stripe_col = lerp_color(body_col, Color::WHITE, 0.85);
                for &ox in &[-10.0_f32, 0.0, 10.0] {
                    mb.push_box(Vec3::new(ox * s, 0.52, 16.0 * s), Vec3::new(3.2 * s, 0.78, 2.0 * s), stripe_col);
                }
            }
            PlanterId::Ticket => {
                mb.push_box(Vec3::new(0.0, 0.55, 16.5 * s), Vec3::new(16.0 * s, 9.0 * s, 2.4 * s), Color::srgb_u8(0xFF, 0xFB, 0xEB));
                mb.push_oriented_ellipsoid(Vec3::new(0.0, 0.55, 18.0 * s), Vec3::splat(2.4 * s), 0.0, 0.0, 0.0, 2, 6, accent_col);
            }
            PlanterId::Plastic => {
                mb.push_tapered_cylinder(Vec2::ZERO, 0.35, 0.48, 16.2 * s, 16.6 * s, 12, Color::srgb_u8(0xBA, 0xE6, 0xFD), false);
                mb.push_tapered_cylinder(Vec2::ZERO, 0.72, 0.84, 17.5 * s, 17.9 * s, 12, Color::srgb_u8(0xBA, 0xE6, 0xFD), false);
            }
            _ => {
                let sheen_col = lerp_color(body_col, Color::WHITE, 0.28);
                mb.push_box(Vec3::new(-9.0 * s, 0.52, 16.0 * s), Vec3::new(5.5 * s, 0.68, 1.6 * s), sheen_col);
            }
        }
    }

    // Верхний ободок и почва
    mb.push_tapered_cylinder(Vec2::ZERO, 1.00, 1.28, 20.5 * s, 21.0 * s, 12, accent_col, true);
    mb.push_tapered_cylinder(Vec2::ZERO, 1.24, 1.32, 15.0 * s, 15.0 * s, 12, THEME.world.planter_soil, true);

    mb.build()
}

/// Строит 3D-меш неподвижной части спринклера (подставка + окрашенный корпус, `world.ts` L2567–2589).
pub fn build_sprinkler_body_mesh(catalog: &GameCatalog, id: SprinklerId) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    let body_col = catalog
        .sprinkler_by_id
        .get(&id)
        .map_or(THEME.ui.sky, |d| parse_theme_color_or(&d.color, THEME.ui.sky));

    mb.push_tapered_cylinder(Vec2::ZERO, 0.02, 0.25, 16.0 * s, 15.0 * s, 12, Color::srgb_u8(0x33, 0x41, 0x55), true);
    mb.push_tapered_cylinder(Vec2::ZERO, 0.24, 0.52, 14.0 * s, 12.0 * s, 12, body_col, true);
    mb.build()
}

fn build_sprinkler_arm_mesh(accent_col: Color) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    mb.push_box(Vec3::new(0.0, 0.60, 0.0), Vec3::new(34.0 * s, 0.16, 7.0 * s), accent_col);
    mb.push_box(Vec3::new(0.0, 0.60, 0.0), Vec3::new(7.0 * s, 0.16, 34.0 * s), accent_col);
    mb.push_oriented_ellipsoid(Vec3::new(0.0, 0.72, 0.0), Vec3::splat(4.5 * s), 0.0, 0.0, 0.0, 2, 8, Color::WHITE);
    mb.build()
}

fn build_wind_shrine_temple_mesh() -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    for side in [-1.0_f32, 1.0] {
        let px = side * 46.0 * s;
        mb.push_box(Vec3::new(px, 1.35, 0.0), Vec3::new(20.0 * s, 2.70, 18.0 * s), THEME.world.wind_shrine_marble_shade);
        mb.push_box(Vec3::new(px, 1.35, 2.0 * s), Vec3::new(16.0 * s, 2.50, 16.0 * s), THEME.world.wind_shrine_marble);
        mb.push_box(Vec3::new(px, 2.75, 0.0), Vec3::new(24.0 * s, 0.40, 22.0 * s), THEME.world.wind_shrine_gold);
    }
    mb.push_box(Vec3::new(0.0, 0.65, 0.0), Vec3::new(68.0 * s, 1.30, 32.0 * s), THEME.world.wind_shrine_marble_shade);
    mb.push_box(Vec3::new(0.0, 1.25, 0.0), Vec3::new(60.0 * s, 0.85, 28.0 * s), THEME.world.wind_shrine_marble);
    mb.push_box(Vec3::new(0.0, 1.72, 0.0), Vec3::new(52.0 * s, 0.35, 24.0 * s), THEME.world.wind_shrine_gold);
    mb.build()
}

fn build_wind_crystal_mesh(color: Color, light: Color) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    let top = Vec3::new(0.0, 21.0 * s, 0.0);
    let bot = Vec3::new(0.0, -19.0 * s, 0.0);
    let ring = [
        Vec3::new(15.0 * s, 0.0, 0.0),
        Vec3::new(0.0, 0.0, 15.0 * s),
        Vec3::new(-15.0 * s, 0.0, 0.0),
        Vec3::new(0.0, 0.0, -15.0 * s),
    ];
    for i in 0..4usize {
        let j = (i + 1) % 4;
        let tc = if i % 2 == 0 { light } else { color };
        mb.push_tri_oriented(top, ring[j], ring[i], ring[i] + Vec3::Y, tc);
        mb.push_tri_oriented(bot, ring[i], ring[j], ring[i] - Vec3::Y, color);
    }
    mb.build()
}

fn build_blender_chassis_mesh() -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    // Пьедестал
    mb.push_box(Vec3::new(0.0, 0.45, 0.0), Vec3::new(60.0 * s, 0.90, 34.0 * s), Color::srgb_u8(0x33, 0x41, 0x55));
    mb.push_box(Vec3::new(0.0, 0.95, 0.0), Vec3::new(52.0 * s, 0.65, 30.0 * s), Color::srgb_u8(0xD9, 0x77, 0x06));
    mb.push_box(Vec3::new(0.0, 1.35, 0.0), Vec3::new(42.0 * s, 0.30, 26.0 * s), Color::srgb_u8(0xCB, 0xD5, 0xE1));
    // Крышка и ручка
    mb.push_box(Vec3::new(0.0, 3.65, 0.0), Vec3::new(46.0 * s, 0.45, 32.0 * s), Color::srgb_u8(0x78, 0x35, 0x0F));
    mb.push_box(Vec3::new(0.0, 4.00, 0.0), Vec3::new(16.0 * s, 0.36, 14.0 * s), Color::srgb_u8(0xF5, 0x9E, 0x0B));
    mb.build()
}

fn build_gate_barrier_mesh(is_horiz: bool) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    let span = 120.0;
    let segs = 6usize;
    let step = span / (segs as f64);
    for i in 0..segs {
        let t0 = -span * 0.5 + (i as f64) * step;
        let t1 = t0 + step;
        let col = if i % 2 == 0 {
            THEME.world.gate_pole_red
        } else {
            THEME.world.gate_pole_white
        };
        let (x1, y1, x2, y2) = if is_horiz {
            (t0, 0.0, t1, 0.0)
        } else {
            (0.0, t0, 0.0, t1)
        };
        push_world_segment_bar(&mut mb, x1, y1, x2, y2, 0.52, 8.5, 7.0, col);
    }
    mb.push_box(Vec3::new(0.0, 1.35, 0.0), Vec3::new(144.0 * s, 30.0 * s, 6.0 * s), THEME.world.gate_plaque_border);
    mb.push_box(Vec3::new(0.0, 1.35, 2.0 * s), Vec3::new(138.0 * s, 24.0 * s, 3.0 * s), THEME.world.gate_plaque_bg);
    mb.build()
}

fn build_lock_plaque_mesh() -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    let s = SIM_TO_WORLD;
    mb.push_box(Vec3::ZERO, Vec3::new(216.0 * s, 68.0 * s, 6.0 * s), Color::srgb_u8(0xF5, 0x9E, 0x0B));
    mb.push_box(Vec3::new(0.0, 0.0, 2.0 * s), Vec3::new(212.0 * s, 66.0 * s, 4.0 * s), Color::srgb_u8(0x1E, 0x29, 0x3B));
    mb.push_box(Vec3::new(-78.0 * s, 2.0 * s, 6.0 * s), Vec3::new(22.0 * s, 18.0 * s, 5.0 * s), Color::srgb_u8(0xFA, 0xCC, 0x15));
    mb.push_box(Vec3::new(-78.0 * s, 14.0 * s, 6.0 * s), Vec3::new(14.0 * s, 10.0 * s, 4.0 * s), Color::srgb_u8(0xE2, 0xE8, 0xF0));
    mb.build()
}

fn build_world_disc_mesh(radius: f32, height: f32, segments: usize, color: Color) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    mb.push_tapered_cylinder(Vec2::ZERO, 0.0, height, radius, radius, segments, color, true);
    mb.build()
}

fn build_world_ring_mesh(inner_r: f32, outer_r: f32, thickness: f32, segments: usize, color: Color) -> Mesh {
    let mut mb = ColorMeshBuilder::new();
    mb.push_ring_band(Vec3::ZERO, inner_r, outer_r, thickness, segments, color);
    mb.build()
}

#[derive(Resource, Default)]
struct WorldAssetCache {
    initialized: bool,
    static_spawned: bool,
    mat_vtx_opaque: Handle<StandardMaterial>,
    mat_glass: Handle<StandardMaterial>,
    unlit_mat_cache: HashMap<(u32, u8), Handle<StandardMaterial>>,
    planter_pots: HashMap<PlanterId, Handle<Mesh>>,
    sprinkler_bodies: HashMap<SprinklerId, Handle<Mesh>>,
    sprinkler_arms: HashMap<SprinklerId, Handle<Mesh>>,
    mesh_unit_box: Handle<Mesh>,
    mesh_disc: Handle<Mesh>,
    mesh_ring: Handle<Mesh>,
    mesh_sphere: Handle<Mesh>,
    mesh_shrine_temple: Handle<Mesh>,
    mesh_crystal_unlocked: Handle<Mesh>,
    mesh_crystal_locked: Handle<Mesh>,
    mesh_blender_chassis: Handle<Mesh>,
    mesh_gate_horiz: Handle<Mesh>,
    mesh_gate_vert: Handle<Mesh>,
    mesh_lock_plaque: Handle<Mesh>,
}

impl WorldAssetCache {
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
            perceptual_roughness: 0.85,
            ..default()
        });
        self.mat_glass = materials.add(StandardMaterial {
            base_color: Color::srgba(224.0 / 255.0, 242.0 / 255.0, 254.0 / 255.0, 0.42),
            alpha_mode: AlphaMode::Blend,
            perceptual_roughness: 0.15,
            ..default()
        });
        self.mesh_unit_box = meshes.add(Cuboid::new(1.0, 1.0, 1.0));
        self.mesh_disc = meshes.add(build_world_disc_mesh(1.0, 0.02, 24, Color::WHITE));
        self.mesh_ring = meshes.add(build_world_ring_mesh(0.88, 1.0, 0.03, 28, Color::WHITE));
        self.mesh_sphere = meshes.add(Sphere::new(1.0));
        self.mesh_shrine_temple = meshes.add(build_wind_shrine_temple_mesh());
        self.mesh_crystal_unlocked = meshes.add(build_wind_crystal_mesh(
            THEME.world.wind_shrine_crystal,
            THEME.world.wind_shrine_crystal_light,
        ));
        self.mesh_crystal_locked = meshes.add(build_wind_crystal_mesh(
            THEME.world.wind_shrine_locked,
            Color::srgb_u8(0xE2, 0xE8, 0xF0),
        ));
        self.mesh_blender_chassis = meshes.add(build_blender_chassis_mesh());
        self.mesh_gate_horiz = meshes.add(build_gate_barrier_mesh(true));
        self.mesh_gate_vert = meshes.add(build_gate_barrier_mesh(false));
        self.mesh_lock_plaque = meshes.add(build_lock_plaque_mesh());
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

#[derive(Component)]
struct StaticWorldMarker;

#[derive(Component)]
struct DynamicWorldFxMarker;

#[derive(Component)]
struct WorldLabelUiSlot(usize);

#[derive(Resource, Default)]
struct PendingWorldLabels {
    items: Vec<(Vec3, String, Color, f32)>,
}

fn setup_world_labels_ui(mut commands: Commands) {
    for idx in 0..MAX_WORLD_LABEL_SLOTS {
        commands.spawn((
            WorldLabelUiSlot(idx),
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

fn setup_static_world_once(
    commands: &mut Commands,
    sim: &SimEngineResource,
    cache: &mut WorldAssetCache,
    meshes: &mut Assets<Mesh>,
    _materials: &mut Assets<StandardMaterial>,
) {
    if cache.static_spawned {
        return;
    }
    cache.static_spawned = true;
    let cat = sim.engine.catalog();

    // Макро-чанки мира (`-5..5` по обеим осям покрывают 10800x10800 px = 30x30 чанков по 360px)
    let min_world_chunk = (-cat.constants.world_half_size / CHUNK_SIZE).floor() as i32;
    let max_world_chunk = (cat.constants.world_half_size / CHUNK_SIZE).ceil() as i32 - 1;
    let min_macro = min_world_chunk.div_euclid(MACRO_CHUNK_SPAN_CHUNKS);
    let max_macro = max_world_chunk.div_euclid(MACRO_CHUNK_SPAN_CHUNKS);

    for my in min_macro..=max_macro {
        for mx in min_macro..=max_macro {
            let chunk_mesh = meshes.add(build_world_macro_chunk_mesh(cat, mx, my));
            commands.spawn((
                StaticWorldMarker,
                Mesh3d(chunk_mesh),
                MeshMaterial3d(cache.mat_vtx_opaque.clone()),
                Transform::IDENTITY,
            ));
        }
    }

    // Площадь улья + мраморный подиум Храма Ветра
    commands.spawn((
        StaticWorldMarker,
        Mesh3d(meshes.add(build_hive_plaza_mesh(cat))),
        MeshMaterial3d(cache.mat_vtx_opaque.clone()),
        Transform::IDENTITY,
    ));
    commands.spawn((
        StaticWorldMarker,
        Mesh3d(meshes.add(build_wind_shrine_dais_mesh(cat))),
        MeshMaterial3d(cache.mat_vtx_opaque.clone()),
        Transform::IDENTITY,
    ));

    // Все 17 полей (лужайка/MountainTop, бордюры, ограды, достопримечательности и таблички)
    for field in &cat.world.fields {
        commands.spawn((
            StaticWorldMarker,
            Mesh3d(meshes.add(build_field_structure_mesh(cat, field))),
            MeshMaterial3d(cache.mat_vtx_opaque.clone()),
            Transform::IDENTITY,
        ));
    }
}

fn sync_world_dynamic_system(
    mut commands: Commands,
    sim: Res<SimEngineResource>,
    mut cache: ResMut<WorldAssetCache>,
    mut labels: ResMut<PendingWorldLabels>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    existing_fx: Query<Entity, With<DynamicWorldFxMarker>>,
) {
    cache.ensure_shared(&mut meshes, &mut materials);
    setup_static_world_once(&mut commands, &sim, &mut cache, &mut meshes, &mut materials);

    for ent in &existing_fx {
        commands.entity(ent).despawn();
    }
    labels.items.clear();

    let w = sim.engine.world();
    let save = sim.engine.save();
    let cat = sim.engine.catalog();
    let zoom = w.camera_zoom.max(0.35);
    let view_min_x = w.camera_x - 240.0;
    let view_max_x = w.camera_x + w.width / zoom + 240.0;
    let view_min_y = w.camera_y - 240.0;
    let view_max_y = w.camera_y + w.height / zoom + 240.0;
    let s = SIM_TO_WORLD;

    // 1) Таблички полей, ворота и оверлеи заблокированных полей
    sync_fields_gates_and_locks(
        &mut commands,
        cat,
        save,
        w.elapsed_sec,
        view_min_x,
        view_max_x,
        view_min_y,
        view_max_y,
        &mut cache,
        &mut labels,
        &mut materials,
    );

    // 2) Храм Ветра
    sync_wind_shrine(
        &mut commands,
        cat,
        save,
        w.near_wind_shrine,
        w.elapsed_sec,
        w.now_ms,
        view_min_x,
        view_max_x,
        view_min_y,
        view_max_y,
        &mut cache,
        &mut labels,
        &mut materials,
    );

    // 3) Станция Блендера
    sync_blender_station(
        &mut commands,
        cat,
        save,
        w.near_blender,
        w.elapsed_sec,
        view_min_x,
        view_max_x,
        view_min_y,
        view_max_y,
        &mut cache,
        &mut labels,
        &mut materials,
    );

    // 4) Спринклеры на полях
    let spr_ctrl = sim.engine.sprinklers();
    for sp in &spr_ctrl.placed_sprinklers {
        let Some(def) = cat.sprinkler_by_id.get(&sp.sprinkler_id) else {
            continue;
        };
        if sp.x + def.radius < view_min_x
            || sp.x - def.radius > view_max_x
            || sp.y + def.radius < view_min_y
            || sp.y - def.radius > view_max_y
        {
            continue;
        }
        let body_col = parse_theme_color_or(&def.color, THEME.ui.sky);
        let accent_col = parse_theme_color_or(&def.accent_color, THEME.ui.gold);
        let ring_mat = cache.get_unlit_mat(&mut materials, accent_col, 0.42);
        let fill_mat = cache.get_unlit_mat(&mut materials, body_col, 0.10);
        let radius_world = (def.radius as f32) * s;

        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(cache.mesh_disc.clone()),
            MeshMaterial3d(fill_mat),
            Transform::from_translation(sim_to_world_xz(sp.x, sp.y, 0.15))
                .with_scale(Vec3::new(radius_world, 1.0, radius_world)),
        ));
        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(cache.mesh_ring.clone()),
            MeshMaterial3d(ring_mat),
            Transform::from_translation(sim_to_world_xz(sp.x, sp.y, 0.16))
                .with_scale(Vec3::new(radius_world, 1.0, radius_world)),
        ));

        // 4 вращающихся потока водных капель
        let drop_mat = cache.get_unlit_mat(&mut materials, accent_col, 0.72);
        for k in 0..4usize {
            let ang = spr_ctrl.anim_phase + (k as f64) * std::f64::consts::FRAC_PI_2;
            for d in 0..2usize {
                let r = 20.0 + ((w.elapsed_sec * 65.0 + (k as f64) * 24.0 + (d as f64) * 42.0) % (def.radius * 0.72));
                commands.spawn((
                    DynamicWorldFxMarker,
                    Mesh3d(cache.mesh_sphere.clone()),
                    MeshMaterial3d(drop_mat.clone()),
                    Transform::from_translation(sim_to_world_xz(
                        sp.x + ang.cos() * r,
                        sp.y + ang.sin() * r,
                        0.45,
                    ))
                    .with_scale(Vec3::splat(3.5 * s)),
                ));
            }
        }

        let body_mesh = cache
            .sprinkler_bodies
            .entry(sp.sprinkler_id)
            .or_insert_with(|| meshes.add(build_sprinkler_body_mesh(cat, sp.sprinkler_id)))
            .clone();
        let arm_mesh = cache
            .sprinkler_arms
            .entry(sp.sprinkler_id)
            .or_insert_with(|| meshes.add(build_sprinkler_arm_mesh(accent_col)))
            .clone();

        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(body_mesh),
            MeshMaterial3d(cache.mat_vtx_opaque.clone()),
            Transform::from_translation(sim_to_world_xz(sp.x, sp.y, 0.14)),
        ));
        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(arm_mesh),
            MeshMaterial3d(cache.mat_vtx_opaque.clone()),
            Transform::from_translation(sim_to_world_xz(sp.x, sp.y, 0.14))
                .with_rotation(Quat::from_rotation_y(-(spr_ctrl.anim_phase as f32))),
        ));
    }

    // 5) Плантаторы на полях
    if let Some(planters) = save.planters.as_deref() {
        for entry in planters {
            let Some(planter_id) = parse_planter_id(&entry.planter_id) else {
                continue;
            };
            let Some(def) = cat.planter_by_id.get(&planter_id) else {
                continue;
            };
            let Some(field) = cat.field_by_id.get(&entry.field_id) else {
                continue;
            };
            let px = entry.x.unwrap_or(field.cx);
            let py = entry.y.unwrap_or(field.cy);
            if px < view_min_x || px > view_max_x || py < view_min_y || py > view_max_y {
                continue;
            }

            let dur = entry.duration_sec.max(1.0);
            let ratio = (entry.progress_sec / dur).clamp(0.0, 1.0);
            let ready = ratio >= 1.0;
            let nectar = cat
                .planters
                .field_nectar_map
                .get(&entry.field_id)
                .and_then(|nid| cat.nectar_by_id.get(nid));
            let nectar_col = nectar
                .map(|n| parse_theme_color_or(&n.color, THEME.ui.emerald_light))
                .unwrap_or_else(|| parse_theme_color_or(&def.accent_color, THEME.ui.gold));

            if ready {
                let pulse_r = ((30.0 + (w.elapsed_sec * 5.0).sin() * 4.5) as f32) * s;
                let glow_mat = cache.get_unlit_mat(&mut materials, THEME.world.planter_ready_glow, 0.40);
                commands.spawn((
                    DynamicWorldFxMarker,
                    Mesh3d(cache.mesh_disc.clone()),
                    MeshMaterial3d(glow_mat),
                    Transform::from_translation(sim_to_world_xz(px, py, 0.16))
                        .with_scale(Vec3::new(pulse_r, 1.0, pulse_r)),
                ));
            } else {
                let ring_mat = cache.get_unlit_mat(&mut materials, nectar_col, 0.45);
                commands.spawn((
                    DynamicWorldFxMarker,
                    Mesh3d(cache.mesh_ring.clone()),
                    MeshMaterial3d(ring_mat),
                    Transform::from_translation(sim_to_world_xz(px, py + 4.0, 0.16))
                        .with_scale(Vec3::new(28.0 * s, 1.0, 18.0 * s)),
                ));
            }

            let pot_mesh = cache
                .planter_pots
                .entry(planter_id)
                .or_insert_with(|| meshes.add(build_planter_pot_mesh(cat, planter_id)))
                .clone();
            commands.spawn((
                DynamicWorldFxMarker,
                Mesh3d(pot_mesh),
                MeshMaterial3d(cache.mat_vtx_opaque.clone()),
                Transform::from_translation(sim_to_world_xz(px, py, 0.14)),
            ));

            // Росток + листья + бутон цветка при ratio >= 0.45
            let stem_h = ((12.0 + ratio * 22.0) as f32) * s;
            let sway = ((w.elapsed_sec * 2.0 + px).sin() * 2.5) as f32 * s;
            let stem_mat = cache.get_unlit_mat(&mut materials, THEME.world.planter_sprout, 1.0);
            let leaf_mat = cache.get_unlit_mat(&mut materials, THEME.world.planter_sprout_leaf, 1.0);
            let stem_base = sim_to_world_xz(px, py, 1.42);
            commands.spawn((
                DynamicWorldFxMarker,
                Mesh3d(cache.mesh_unit_box.clone()),
                MeshMaterial3d(stem_mat),
                Transform::from_translation(stem_base + Vec3::new(sway * 0.5, stem_h * 0.5, 0.0))
                    .with_scale(Vec3::new(3.8 * s, stem_h, 3.8 * s)),
            ));
            let leaf_scale = ((0.6 + ratio * 0.6) as f32) * s;
            for dir in [-1.0_f32, 1.0] {
                commands.spawn((
                    DynamicWorldFxMarker,
                    Mesh3d(cache.mesh_sphere.clone()),
                    MeshMaterial3d(leaf_mat.clone()),
                    Transform::from_translation(stem_base + Vec3::new(dir * 9.0 * leaf_scale, stem_h * 0.42, 0.0))
                        .with_scale(Vec3::new(8.5 * leaf_scale, 3.0 * leaf_scale, 4.5 * leaf_scale)),
                ));
            }

            if ratio >= 0.45 {
                let bloom_r = ((5.5 + ratio * 5.0) as f32) * s;
                let b_sway = if ready { ((w.elapsed_sec * 4.5).sin() * 1.8) as f32 * s } else { 0.0 };
                let petal_mat = cache.get_unlit_mat(&mut materials, nectar_col, 1.0);
                let core_mat = cache.get_unlit_mat(&mut materials, Color::srgb_u8(0xFE, 0xF0, 0x8A), 1.0);
                let flower_c = stem_base + Vec3::new(b_sway, stem_h + 0.12, 0.0);
                for p in 0..5usize {
                    let a = (p as f64) / 5.0 * std::f64::consts::TAU
                        + w.elapsed_sec * if ready { 0.8 } else { 0.0 };
                    commands.spawn((
                        DynamicWorldFxMarker,
                        Mesh3d(cache.mesh_sphere.clone()),
                        MeshMaterial3d(petal_mat.clone()),
                        Transform::from_translation(
                            flower_c + Vec3::new((a.cos() as f32) * bloom_r * 0.55, 0.0, (a.sin() as f32) * bloom_r * 0.55),
                        )
                        .with_scale(Vec3::splat(bloom_r * 0.52)),
                    ));
                }
                commands.spawn((
                    DynamicWorldFxMarker,
                    Mesh3d(cache.mesh_sphere.clone()),
                    MeshMaterial3d(core_mat),
                    Transform::from_translation(flower_c + Vec3::Y * 0.05)
                        .with_scale(Vec3::splat(bloom_r * 0.44)),
                ));
            }

            // Шкала прогресса роста у основания
            let bar_pos = sim_to_world_xz(px, py + 22.0, 0.20);
            let bg_mat = cache.get_unlit_mat(&mut materials, THEME.world.planter_bar_bg, 0.90);
            let fill_col = if ready { THEME.world.planter_bar_ready } else { THEME.world.planter_bar_fill };
            let fg_mat = cache.get_unlit_mat(&mut materials, fill_col, 1.0);
            let bar_full = 48.0 * s;
            let bar_w = (44.0 * s * (ratio as f32)).max(4.0 * s);
            commands.spawn((
                DynamicWorldFxMarker,
                Mesh3d(cache.mesh_unit_box.clone()),
                MeshMaterial3d(bg_mat),
                Transform::from_translation(bar_pos).with_scale(Vec3::new(bar_full, 0.14, 7.0 * s)),
            ));
            commands.spawn((
                DynamicWorldFxMarker,
                Mesh3d(cache.mesh_unit_box.clone()),
                MeshMaterial3d(fg_mat),
                Transform::from_translation(bar_pos + Vec3::new(-(44.0 * s - bar_w) * 0.5, 0.04, 0.0))
                    .with_scale(Vec3::new(bar_w, 0.12, 4.5 * s)),
            ));

            let label = if ready {
                "READY! [E]".to_string()
            } else {
                format!("{}%", (ratio * 100.0).floor() as u32)
            };
            labels.items.push((
                stem_base + Vec3::new(0.0, stem_h + 0.65, 0.0),
                label,
                if ready { THEME.ui.pale_yellow } else { Color::WHITE },
                11.0,
            ));
        }
    }
}

#[allow(clippy::too_many_arguments)]
fn sync_fields_gates_and_locks(
    commands: &mut Commands,
    cat: &GameCatalog,
    save: &GameSaveState,
    elapsed_sec: f64,
    view_min_x: f64,
    view_max_x: f64,
    view_min_y: f64,
    view_max_y: f64,
    cache: &mut WorldAssetCache,
    labels: &mut PendingWorldLabels,
    materials: &mut Assets<StandardMaterial>,
) {
    let s = SIM_TO_WORLD;
    let bee_count = save.bees.len() as u32;

    for (idx, field) in cat.world.fields.iter().enumerate() {
        let f_left = field.cx - field.half_w;
        let f_right = field.cx + field.half_w;
        let f_top = field.cy - field.half_h;
        let f_bot = field.cy + field.half_h;
        if f_right < view_min_x || f_left > view_max_x || f_bot < view_min_y || f_top > view_max_y {
            continue;
        }

        // Текст деревянной таблички поля
        let (sign_x, sign_y) = field_sign_world_pos(field);
        labels.items.push((
            sim_to_world_xz(sign_x + 5.0, sign_y, 2.05),
            format!("{} - x{:.1}", field.short_name, field.pollen_mult),
            THEME.world.sign_text,
            10.5,
        ));

        if is_field_gate_open(save, field.required_bees) {
            continue;
        }

        // 1) Ворота-шлагбаум со знаком требования пчёл
        let (gx, gy, is_horiz) = field_gate_center_and_orient(field);
        let gate_mesh = if is_horiz {
            cache.mesh_gate_horiz.clone()
        } else {
            cache.mesh_gate_vert.clone()
        };
        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(gate_mesh),
            MeshMaterial3d(cache.mat_vtx_opaque.clone()),
            Transform::from_translation(sim_to_world_xz(gx, gy, 0.16)),
        ));
        labels.items.push((
            sim_to_world_xz(gx + 6.0, gy, 1.55),
            format!("Need {} bees", field.required_bees),
            THEME.world.gate_plaque_text,
            11.0,
        ));

        // 2) Заблокированное поле: тёмная вуаль, дрейфующий туман, скрещённые цепи, плашка замка
        let w = (field.half_w * 2.0 + 8.0) as f32 * s;
        let h = (field.half_h * 2.0 + 8.0) as f32 * s;
        let veil_mat = cache.get_unlit_mat(materials, Color::srgb_u8(0x0F, 0x17, 0x2A), 0.44);
        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(cache.mesh_unit_box.clone()),
            MeshMaterial3d(veil_mat),
            Transform::from_translation(sim_to_world_xz(field.cx, field.cy, 0.19))
                .with_scale(Vec3::new(w, 0.04, h)),
        ));

        let mist_mat = cache.get_unlit_mat(materials, Color::srgb_u8(0xF1, 0xF5, 0xF9), 0.16);
        let drift_a = (elapsed_sec * 0.42 + (idx as f64) * 1.3).sin() * 14.0;
        let drift_b = (elapsed_sec * 0.35 + (idx as f64) * 0.9).cos() * 12.0;
        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(cache.mesh_disc.clone()),
            MeshMaterial3d(mist_mat.clone()),
            Transform::from_translation(sim_to_world_xz(
                field.cx - field.half_w * 0.44 + drift_a,
                field.cy - field.half_h * 0.36,
                0.22,
            ))
            .with_scale(Vec3::new(w * 0.26, 1.0, h * 0.16)),
        ));
        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(cache.mesh_disc.clone()),
            MeshMaterial3d(mist_mat),
            Transform::from_translation(sim_to_world_xz(
                field.cx + field.half_w * 0.40 + drift_b,
                field.cy + field.half_h * 0.40,
                0.22,
            ))
            .with_scale(Vec3::new(w * 0.28, 1.0, h * 0.17)),
        ));

        // Скрещённые металлические цепи
        let diag_len = ((w - s * 20.0).hypot(h - s * 20.0)).max(1.0);
        let diag_ang = (h - s * 20.0).atan2(w - s * 20.0);
        let chain_mat = cache.get_unlit_mat(materials, Color::srgb_u8(0x94, 0xA3, 0xB8), 0.92);
        for ang in [diag_ang, -diag_ang] {
            commands.spawn((
                DynamicWorldFxMarker,
                Mesh3d(cache.mesh_unit_box.clone()),
                MeshMaterial3d(chain_mat.clone()),
                Transform::from_translation(sim_to_world_xz(field.cx, field.cy, 0.26))
                    .with_rotation(Quat::from_rotation_y(ang))
                    .with_scale(Vec3::new(diag_len, 0.12, 6.0 * s)),
            ));
        }

        // Якорные кольца в 4 углах поля
        let shackle_mat = cache.get_unlit_mat(materials, Color::srgb_u8(0x47, 0x55, 0x69), 1.0);
        for &ax in &[f_left + 10.0, f_right - 10.0] {
            for &ay in &[f_top + 10.0, f_bot - 10.0] {
                commands.spawn((
                    DynamicWorldFxMarker,
                    Mesh3d(cache.mesh_disc.clone()),
                    MeshMaterial3d(shackle_mat.clone()),
                    Transform::from_translation(sim_to_world_xz(ax, ay, 0.28))
                        .with_scale(Vec3::new(6.5 * s, 3.0, 6.5 * s)),
                ));
            }
        }

        // Центральная плашка замка
        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(cache.mesh_lock_plaque.clone()),
            MeshMaterial3d(cache.mat_vtx_opaque.clone()),
            Transform::from_translation(sim_to_world_xz(field.cx, field.cy, 1.35)),
        ));
        let missing = field.required_bees.saturating_sub(bee_count).max(1);
        labels.items.push((
            sim_to_world_xz(field.cx, field.cy, 1.85),
            format!("{}: Need {} (-{})", field.short_name, field.required_bees, missing),
            THEME.ui.pale_yellow,
            11.5,
        ));
    }
}

#[allow(clippy::too_many_arguments)]
fn sync_wind_shrine(
    commands: &mut Commands,
    cat: &GameCatalog,
    save: &GameSaveState,
    near_wind_shrine: bool,
    elapsed_sec: f64,
    now_ms: u64,
    view_min_x: f64,
    view_max_x: f64,
    view_min_y: f64,
    view_max_y: f64,
    cache: &mut WorldAssetCache,
    labels: &mut PendingWorldLabels,
    materials: &mut Assets<StandardMaterial>,
) {
    let ws = &cat.wind_shrine.wind_shrine_pos;
    if ws.x < view_min_x || ws.x > view_max_x || ws.y < view_min_y || ws.y > view_max_y {
        return;
    }
    let s = SIM_TO_WORLD;
    let unlocked = is_wind_shrine_unlocked(cat, save);
    let cooldown_rem = get_wind_shrine_cooldown_remaining_sec(cat, save, now_ms);
    let ready = unlocked && cooldown_rem <= 0.0;
    let pulse = (1.0 + (elapsed_sec * 3.2).sin() * 0.05) as f32;

    let aura_col = if unlocked {
        THEME.world.wind_shrine_cyan_glow
    } else {
        Color::srgba(148.0 / 255.0, 163.0 / 255.0, 184.0 / 255.0, 0.25)
    };
    let ring_col = if near_wind_shrine {
        Color::srgb_u8(0xFD, 0xE0, 0x47)
    } else if ready {
        THEME.world.wind_shrine_crystal
    } else {
        THEME.world.wind_shrine_locked
    };
    let aura_mat = cache.get_unlit_mat(materials, aura_col, 0.35);
    let ring_mat = cache.get_unlit_mat(materials, ring_col, 0.92);

    commands.spawn((
        DynamicWorldFxMarker,
        Mesh3d(cache.mesh_disc.clone()),
        MeshMaterial3d(aura_mat),
        Transform::from_translation(sim_to_world_xz(ws.x, ws.y + 6.0, 0.14))
            .with_scale(Vec3::new(86.0 * s * pulse, 1.0, 50.0 * s * pulse)),
    ));
    commands.spawn((
        DynamicWorldFxMarker,
        Mesh3d(cache.mesh_ring.clone()),
        MeshMaterial3d(ring_mat),
        Transform::from_translation(sim_to_world_xz(ws.x, ws.y + 6.0, 0.16))
            .with_scale(Vec3::new(86.0 * s * pulse, 1.0, 50.0 * s * pulse)),
    ));

    if unlocked {
        for w_idx in 0..3usize {
            let ang = elapsed_sec * 1.9 + (w_idx as f64) * std::f64::consts::TAU / 3.0;
            let wcol = if w_idx % 2 == 0 {
                Color::srgb_u8(0xE0, 0xF2, 0xFE)
            } else {
                Color::srgb_u8(0x7D, 0xD3, 0xFC)
            };
            let wmat = cache.get_unlit_mat(materials, wcol, 0.80);
            commands.spawn((
                DynamicWorldFxMarker,
                Mesh3d(cache.mesh_sphere.clone()),
                MeshMaterial3d(wmat),
                Transform::from_translation(sim_to_world_xz(
                    ws.x + ang.cos() * 58.0,
                    ws.y + ang.sin() * 28.0,
                    1.20,
                ))
                .with_rotation(Quat::from_rotation_y(-(ang as f32) - 0.5))
                .with_scale(Vec3::new(14.0 * s, 4.0 * s, 5.0 * s)),
            ));
        }
    }

    // Мраморный алтарь и колонны
    commands.spawn((
        DynamicWorldFxMarker,
        Mesh3d(cache.mesh_shrine_temple.clone()),
        MeshMaterial3d(cache.mat_vtx_opaque.clone()),
        Transform::from_translation(sim_to_world_xz(ws.x, ws.y, 0.12)),
    ));

    // Покачивающиеся золотые колокольчики на колоннах
    let chime_mat = cache.get_unlit_mat(materials, THEME.ui.amber_warm, 1.0);
    for side in [-1.0_f64, 1.0] {
        let sway = (elapsed_sec * 4.0 + side).sin() * 2.0;
        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(cache.mesh_unit_box.clone()),
            MeshMaterial3d(chime_mat.clone()),
            Transform::from_translation(sim_to_world_xz(ws.x + side * 46.0 - 2.0 + sway, ws.y + 8.0, 2.05))
                .with_scale(Vec3::new(3.0 * s, 18.0 * s, 3.0 * s)),
        ));
        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(cache.mesh_unit_box.clone()),
            MeshMaterial3d(chime_mat.clone()),
            Transform::from_translation(sim_to_world_xz(ws.x + side * 46.0 + 3.0 + sway, ws.y + 8.0, 2.15))
                .with_scale(Vec3::new(3.0 * s, 14.0 * s, 3.0 * s)),
        ));
    }

    // Парящий кристалл ветра
    let crystal_y = (58.0 - (elapsed_sec * 2.8).sin() * 5.0) as f32 * s;
    let crystal_mesh = if unlocked {
        cache.mesh_crystal_unlocked.clone()
    } else {
        cache.mesh_crystal_locked.clone()
    };
    commands.spawn((
        DynamicWorldFxMarker,
        Mesh3d(crystal_mesh),
        MeshMaterial3d(cache.mat_vtx_opaque.clone()),
        Transform::from_translation(sim_to_world_xz(ws.x, ws.y, crystal_y))
            .with_rotation(Quat::from_rotation_y((elapsed_sec as f32) * 0.9)),
    ));

    let label = if !unlocked {
        format!("Wind Shrine - {} bees", ws.required_bees)
    } else if near_wind_shrine {
        if ready {
            "Wind Shrine - GIFT [E]".to_string()
        } else {
            format!("Wind Shrine - [E] ({}m)", (cooldown_rem / 60.0).ceil() as u64)
        }
    } else if ready {
        "Wind Shrine - READY".to_string()
    } else {
        format!("Wind Shrine ({}m)", (cooldown_rem / 60.0).ceil() as u64)
    };
    let text_col = if !unlocked {
        Color::srgb_u8(0xFE, 0xCD, 0xD3)
    } else if near_wind_shrine {
        Color::srgb_u8(0xFD, 0xE0, 0x47)
    } else if ready {
        Color::srgb_u8(0xE0, 0xF2, 0xFE)
    } else {
        THEME.ui.cream_text
    };
    labels.items.push((sim_to_world_xz(ws.x, ws.y, 4.70), label, text_col, 11.5));
}

#[allow(clippy::too_many_arguments)]
fn sync_blender_station(
    commands: &mut Commands,
    cat: &GameCatalog,
    save: &GameSaveState,
    near_blender: bool,
    elapsed_sec: f64,
    view_min_x: f64,
    view_max_x: f64,
    view_min_y: f64,
    view_max_y: f64,
    cache: &mut WorldAssetCache,
    labels: &mut PendingWorldLabels,
    materials: &mut Assets<StandardMaterial>,
) {
    let bpos = &cat.constants.blender_station_pos;
    if bpos.x < view_min_x || bpos.x > view_max_x || bpos.y < view_min_y || bpos.y > view_max_y {
        return;
    }
    let s = SIM_TO_WORLD;
    let job = save.blender_queue.as_ref();
    let ready = is_blender_ready(job);
    let recipe = job.and_then(|j| cat.blender_recipe_by_id.get(&j.recipe_id));
    let out_def = recipe.and_then(|r| cat.equipment.unified_item_defs.get(&r.output_item_id));
    let liquid_col = out_def
        .map(|d| parse_theme_color_or(&d.color, THEME.ui.sky))
        .unwrap_or(THEME.ui.sky);
    let pct = job
        .filter(|j| j.duration_sec > 0.0)
        .map_or(0, |j| ((j.progress_sec / j.duration_sec) * 100.0).round().clamp(0.0, 100.0) as u32);

    // Кольцо взаимодействия на полу
    let ring_fill = if ready {
        Color::srgb_u8(0x22, 0xC5, 0x5E)
    } else if job.is_some() {
        Color::srgb_u8(0x38, 0xBD, 0xF8)
    } else {
        Color::srgb_u8(0xF5, 0x9E, 0x0B)
    };
    let ring_stroke = if near_blender {
        Color::srgb_u8(0xFD, 0xE0, 0x47)
    } else if ready {
        Color::srgb_u8(0x4A, 0xDE, 0x80)
    } else if job.is_some() {
        Color::srgb_u8(0x38, 0xBD, 0xF8)
    } else {
        Color::srgb_u8(0xB4, 0x8A, 0x5A)
    };
    let fill_mat = cache.get_unlit_mat(materials, ring_fill, 0.20);
    let stroke_mat = cache.get_unlit_mat(materials, ring_stroke, 0.90);

    commands.spawn((
        DynamicWorldFxMarker,
        Mesh3d(cache.mesh_disc.clone()),
        MeshMaterial3d(fill_mat),
        Transform::from_translation(sim_to_world_xz(bpos.x, bpos.y + 8.0, 0.14))
            .with_scale(Vec3::new(52.0 * s, 1.0, 30.0 * s)),
    ));
    commands.spawn((
        DynamicWorldFxMarker,
        Mesh3d(cache.mesh_ring.clone()),
        MeshMaterial3d(stroke_mat),
        Transform::from_translation(sim_to_world_xz(bpos.x, bpos.y + 8.0, 0.16))
            .with_scale(Vec3::new(52.0 * s, 1.0, 30.0 * s)),
    ));

    // Пьедестал, крышка и ручка
    commands.spawn((
        DynamicWorldFxMarker,
        Mesh3d(cache.mesh_blender_chassis.clone()),
        MeshMaterial3d(cache.mat_vtx_opaque.clone()),
        Transform::from_translation(sim_to_world_xz(bpos.x, bpos.y, 0.12)),
    ));

    // Прозрачная стеклянная колба
    commands.spawn((
        DynamicWorldFxMarker,
        Mesh3d(cache.mesh_unit_box.clone()),
        MeshMaterial3d(cache.mat_glass.clone()),
        Transform::from_translation(sim_to_world_xz(bpos.x, bpos.y, 2.45))
            .with_scale(Vec3::new(40.0 * s, 44.0 * s, 26.0 * s)),
    ));

    // Жидкость внутри колбы
    let fill_px = if job.is_some() {
        if ready {
            34.0
        } else {
            (32.0 * (pct as f64) / 100.0).max(12.0)
        }
    } else {
        15.0
    };
    let wobble = if job.is_some() && !ready {
        (elapsed_sec * 9.0).sin() * 2.5
    } else {
        0.0
    };
    let liq_h = ((fill_px - wobble * 0.35).max(8.0) as f32) * s;
    let liq_mat = cache.get_unlit_mat(materials, liquid_col, 0.88);
    commands.spawn((
        DynamicWorldFxMarker,
        Mesh3d(cache.mesh_unit_box.clone()),
        MeshMaterial3d(liq_mat),
        Transform::from_translation(sim_to_world_xz(bpos.x, bpos.y, 1.48 + liq_h * 0.5))
            .with_scale(Vec3::new(33.0 * s, liq_h, 20.0 * s)),
    ));

    // Вращающееся лезвие блендера и ингредиенты
    let spin = if job.is_some() && !ready { elapsed_sec * 14.0 } else { 0.4 } as f32;
    let blade_mat = cache.get_unlit_mat(materials, Color::srgb_u8(0xE2, 0xE8, 0xF0), 1.0);
    commands.spawn((
        DynamicWorldFxMarker,
        Mesh3d(cache.mesh_unit_box.clone()),
        MeshMaterial3d(blade_mat),
        Transform::from_translation(sim_to_world_xz(bpos.x, bpos.y, 1.65))
            .with_rotation(Quat::from_rotation_y(spin))
            .with_scale(Vec3::new(19.0 * s, 4.0 * s, 4.0 * s)),
    ));
    if job.is_some() && !ready {
        let bob_a = (elapsed_sec * 7.5).sin() * 4.5;
        let bob_b = (elapsed_sec * 6.8).cos() * 4.0;
        let white_mat = cache.get_unlit_mat(materials, Color::WHITE, 1.0);
        let accent_mat = cache.get_unlit_mat(materials, liquid_col, 1.0);
        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(cache.mesh_sphere.clone()),
            MeshMaterial3d(white_mat.clone()),
            Transform::from_translation(sim_to_world_xz(bpos.x - 7.0, bpos.y, 2.05 + (bob_a as f32) * s))
                .with_scale(Vec3::splat(2.8 * s)),
        ));
        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(cache.mesh_sphere.clone()),
            MeshMaterial3d(white_mat),
            Transform::from_translation(sim_to_world_xz(bpos.x + 8.0, bpos.y, 2.45 - (bob_a as f32) * s))
                .with_scale(Vec3::splat(2.2 * s)),
        ));
        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(cache.mesh_sphere.clone()),
            MeshMaterial3d(accent_mat),
            Transform::from_translation(sim_to_world_xz(bpos.x + bob_b, bpos.y, 2.25 + (bob_a as f32) * 0.6 * s))
                .with_scale(Vec3::splat(3.2 * s)),
        ));
    }

    // Индикатор и шкала прогресса на пьедестале
    let dial_col = if ready {
        Color::srgb_u8(0x4A, 0xDE, 0x80)
    } else if job.is_some() {
        Color::srgb_u8(0x38, 0xBD, 0xF8)
    } else {
        Color::srgb_u8(0xFD, 0xE0, 0x47)
    };
    let dial_mat = cache.get_unlit_mat(materials, dial_col, 1.0);
    commands.spawn((
        DynamicWorldFxMarker,
        Mesh3d(cache.mesh_sphere.clone()),
        MeshMaterial3d(dial_mat.clone()),
        Transform::from_translation(sim_to_world_xz(bpos.x - 14.0, bpos.y + 16.0, 0.85))
            .with_scale(Vec3::splat(3.8 * s)),
    ));
    let bar_bg = cache.get_unlit_mat(materials, Color::srgb_u8(0x1E, 0x29, 0x3B), 1.0);
    commands.spawn((
        DynamicWorldFxMarker,
        Mesh3d(cache.mesh_unit_box.clone()),
        MeshMaterial3d(bar_bg),
        Transform::from_translation(sim_to_world_xz(bpos.x + 7.0, bpos.y + 16.0, 0.85))
            .with_scale(Vec3::new(26.0 * s, 6.0 * s, 2.0 * s)),
    ));
    if job.is_some() {
        let p_fill = (24.0 * (if ready { 100.0 } else { pct as f64 }) / 100.0).max(4.0) as f32 * s;
        commands.spawn((
            DynamicWorldFxMarker,
            Mesh3d(cache.mesh_unit_box.clone()),
            MeshMaterial3d(dial_mat),
            Transform::from_translation(
                sim_to_world_xz(bpos.x + 7.0, bpos.y + 16.5, 0.85) - Vec3::new((24.0 * s - p_fill) * 0.5, 0.0, 0.0),
            )
            .with_scale(Vec3::new(p_fill, 4.0 * s, 2.0 * s)),
        ));
    }

    let label = if ready {
        "Blender - READY! [E]".to_string()
    } else if job.is_some() {
        if near_blender {
            format!("Blender - {}% [E]", pct)
        } else {
            format!("Blender - {}%", pct)
        }
    } else if near_blender {
        "Blender - [E]".to_string()
    } else {
        "Blender".to_string()
    };
    let text_col = if ready {
        THEME.ui.emerald_light
    } else if near_blender {
        Color::srgb_u8(0xFD, 0xE0, 0x47)
    } else {
        THEME.ui.cream_text
    };
    labels.items.push((sim_to_world_xz(bpos.x, bpos.y, 4.45), label, text_col, 11.5));
}

fn sync_world_labels_ui_system(
    labels: Res<PendingWorldLabels>,
    cam_q: Query<(&Camera, &GlobalTransform), With<Camera3d>>,
    mut ui_q: Query<(&WorldLabelUiSlot, &mut Node, &mut Text, &mut TextFont, &mut TextColor, &mut Visibility)>,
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
            let left = Val::Px(vp.x - 46.0);
            let top = Val::Px(vp.y - 9.0);
            if node.left != left || node.top != top {
                node.left = left;
                node.top = top;
            }
            let safe = world_ascii_label(raw_label);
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

/// Bevy-плагин рендера статического и динамического 3D-мира (`GAME-RENDER-WORLD`).
pub struct WorldRenderPlugin;

impl Plugin for WorldRenderPlugin {
    fn build(&self, app: &mut App) {
        app.init_resource::<WorldAssetCache>()
            .init_resource::<PendingWorldLabels>()
            .add_systems(Startup, setup_world_labels_ui)
            .add_systems(
                Update,
                sync_world_dynamic_system.in_set(GameUpdateSet::Render),
            )
            .add_systems(
                PostUpdate,
                sync_world_labels_ui_system.after(bevy::transform::TransformSystems::Propagate),
            );
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use roymed_core::global_catalog;

    #[test]
    fn builds_world_meshes_for_all_fields_planters_sprinklers_and_plaza() {
        let cat = global_catalog().expect("catalog");
        assert!(build_hive_plaza_mesh(cat).count_vertices() > 24);
        assert!(build_wind_shrine_dais_mesh(cat).count_vertices() > 16);
        assert!(build_world_macro_chunk_mesh(cat, 0, 0).count_vertices() > 100);
        assert!(build_world_macro_chunk_mesh(cat, -5, -5).count_vertices() > 100);

        for field in &cat.world.fields {
            let m = build_field_structure_mesh(cat, field);
            assert!(m.count_vertices() > 40, "empty field mesh {:?}", field.id);
        }
        for planter in &cat.planters.planters {
            let m = build_planter_pot_mesh(cat, planter.id);
            assert!(m.count_vertices() > 12, "empty planter {:?}", planter.id);
        }
        for sp in &cat.equipment.sprinklers {
            let m = build_sprinkler_body_mesh(cat, sp.id);
            assert!(m.count_vertices() > 12, "empty sprinkler {:?}", sp.id);
        }
    }

    #[test]
    fn e1_expanded_world_keeps_hive_plaza_centered_unstretched_road_widths_and_valid_field_boss_road_bounds() {
        let cat = global_catalog().expect("catalog");
        let half = cat.constants.world_half_size;
        assert_eq!(half, 5400.0);
        assert_eq!(cat.constants.hive_plaza.cx, 0.0);
        assert_eq!(cat.constants.hive_plaza.cy, -120.0);
        assert!(cat.wind_shrine.wind_shrine_pos.x.abs() <= half - 100.0);
        assert!(cat.wind_shrine.wind_shrine_pos.y.abs() <= half - 100.0);

        for boss in &cat.entities.bosses {
            assert!(
                boss.x.abs() <= half - 100.0,
                "boss {:?} x out of bounds",
                boss.kind
            );
            assert!(
                boss.y.abs() <= half - 100.0,
                "boss {:?} y out of bounds",
                boss.kind
            );
        }

        for (idx, r) in cat.road_segments.iter().enumerate() {
            let w = r.x2 - r.x1;
            let h = r.y2 - r.y1;
            assert!(w > 0.0 && h > 0.0, "road {idx} has non-positive dimensions");
            assert!(
                w.min(h) <= 112.0,
                "road {idx} minor width {} exceeds unstretched 112px",
                w.min(h)
            );
            assert!(
                r.x1 >= -half + 80.0 && r.x2 <= half - 80.0,
                "road {idx} X out of bounds"
            );
            assert!(
                r.y1 >= -half + 80.0 && r.y2 <= half - 80.0,
                "road {idx} Y out of bounds"
            );

            for f in &cat.world.fields {
                let ix = r.x2.min(f.cx + f.half_w) - r.x1.max(f.cx - f.half_w);
                let iy = r.y2.min(f.cy + f.half_h) - r.y1.max(f.cy - f.half_h);
                if ix > 0.0 && iy > 0.0 {
                    assert!(
                        ix.min(iy) <= 20.0,
                        "road {idx} overlaps field {:?} interior by {}px",
                        f.id,
                        ix.min(iy)
                    );
                }
            }
        }

        // Центр улья занят и не является чистым местом для декора
        assert!(!is_clear_decor_spot(cat, 0.0, 0.0, half - 56.0));
    }
}
